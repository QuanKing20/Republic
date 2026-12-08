"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");

const JOBS = ["combined-full", "combined-gui",
  ...Array.from({ length: 8 }, (_, index) => "combined-cases (" + (index + 1) + ")")];

function command(file, args) {
  return execFileSync(file, args, { encoding: "utf8", env: { ...process.env, LC_ALL: "C" } }).trimEnd();
}

function identity() {
  const { GITHUB_ACTIONS, RUNNER_ENVIRONMENT, SOURCE_SHA, GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT } = process.env;
  const commit = command("git", ["rev-parse", "HEAD"]);
  if (GITHUB_ACTIONS !== "true" || RUNNER_ENVIRONMENT !== "github-hosted" || commit !== SOURCE_SHA ||
      !/^[a-f0-9]{40}$/.test(commit) || ![GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT].every(value => /^[1-9]\d*$/.test(value))) {
    throw Error("Expected an exact GitHub-hosted Actions checkout");
  }
  return { commit, tree: command("git", ["rev-parse", "HEAD^{tree}"]), run: GITHUB_RUN_ID, attempt: GITHUB_RUN_ATTEMPT };
}

function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function treeFiles(root, dir = root) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return treeFiles(root, file);
    if (entry.isSymbolicLink()) return [[path.relative(root, file), "link", fs.readlinkSync(file)]];
    if (!entry.isFile()) throw Error("Unsupported dependency entry: " + file);
    return [[path.relative(root, file), "file", digest(fs.readFileSync(file))]];
  });
}

function nativeLibraries(executables) {
  const libraries = new Set();
  for (const executable of executables) {
    for (const line of command("ldd", [executable]).split("\n")) {
      if (line.includes("=> not found")) throw Error("Unresolved dependency: " + line.trim());
      const match = line.match(/(?:=>\s+|^\s*)(\/\S+)\s+\(0x[\da-f]+\)/);
      if (match) libraries.add(match[1]);
    }
  }
  return [...libraries].sort().map(file => [file, fs.realpathSync(file), digest(fs.readFileSync(file))]);
}

function browserFiles() {
  const resolve = name => require.resolve(name, { paths: [process.cwd()] });
  const playwright = path.dirname(resolve("playwright/package.json"));
  const core = path.dirname(resolve("playwright-core/package.json"));
  const { registry } = require(resolve("playwright-core/lib/coreBundle")).registry;
  const executables = ["chromium", "chromium-headless-shell", "ffmpeg"].map(name => {
    const artifact = registry.findExecutable(name);
    const executable = artifact?.executablePath();
    if (!artifact?.directory || !executable || !fs.existsSync(executable)) throw Error("Missing browser dependency: " + name);
    return { name, executable, directory: artifact.directory };
  });
  return {
    executables: executables.filter(item => item.name !== "ffmpeg").map(item => item.executable),
    browserDigest: digest(JSON.stringify(executables.map(item => [item.name, treeFiles(item.directory).sort()]))),
    playwrightDigest: digest(JSON.stringify([treeFiles(playwright).sort(), treeFiles(core).sort()])),
  };
}

function capture(job, file) {
  if (!JOBS.includes(job)) throw Error("Unknown acceptance job");
  const source = identity();
  const { RUNNER_OS: os, RUNNER_ARCH: arch, ImageOS: imageOS, ImageVersion: imageVersion } = process.env;
  if (os !== "Linux" || arch !== "X64" || !/^ubuntu(?:22|24|26)$/.test(imageOS ?? "") ||
      !/^\d{8}\.\d+\.\d+$/.test(imageVersion ?? "")) throw Error("Unknown hosted runner image");
  const browser = job === "combined-gui" ? browserFiles() : null;
  const executables = [process.execPath, command("which", ["git"]), command("which", ["bash"]), ...(browser?.executables ?? [])];
  const packages = command("dpkg-query", ["-W", "-f=\${binary:Package}\t\${Version}\t\${db:Status-Status}\\n"])
    .split("\n").filter(line => line.endsWith("\tinstalled")).sort();
  if (packages.length < 1) throw Error("Missing system package inventory");
  const libraries = nativeLibraries(executables);
  if (browser) {
    for (const file of command("fc-list", ["-f", "%{file}\n"]).split("\n").filter(Boolean).sort()) {
      if (libraries.some(record => record[0] === file)) continue;
      libraries.push([file, fs.realpathSync(file), digest(fs.readFileSync(file))]);
    }
  }
  const system = { packages, libraries };
  if (!libraries.length) throw Error("Missing resolved native libraries");
  const environment = {
    os, arch, imageOS, imageVersion, kernel: command("uname", ["-r"]),
    nodeDigest: digest(fs.readFileSync(process.execPath)),
    systemDigest: digest(JSON.stringify(system)),
  };
  if (browser) Object.assign(environment, { browserDigest: browser.browserDigest, playwrightDigest: browser.playwrightDigest });
  fs.writeFileSync(file, JSON.stringify({ schema: 1, ...source, job, environment, system }), { flag: "wx" });
}

function assemble(outFile, candidateFiles) {
  const source = identity();
  const jobs = {};
  for (const file of candidateFiles) {
    const record = JSON.parse(fs.readFileSync(file, "utf8"));
    if (record.schema !== 1 || !Object.entries(source).every(([key, value]) => record[key] === value) ||
        !JOBS.includes(record.job) || Object.hasOwn(jobs, record.job) ||
        digest(JSON.stringify(record.system)) !== record.environment?.systemDigest) throw Error("Invalid per-job environment: " + file);
    jobs[record.job] = record.environment;
  }
  if (!JOBS.every(job => Object.hasOwn(jobs, job))) throw Error("Missing per-job environment");
  fs.writeFileSync(outFile, JSON.stringify({ schema: 2, ...source, jobs }), { flag: "wx" });
}

if (require.main === module) {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === "capture" && args.length === 2) capture(...args);
  else if (mode === "assemble" && args.length > 1) assemble(args[0], args.slice(1));
  else throw Error("Expected capture JOB FILE or assemble FILE JOB_FILES...");
}
module.exports = { JOBS };
