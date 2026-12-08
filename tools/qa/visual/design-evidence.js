"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { readZip, entryData, structure } = require("../package-acceptance");

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const hashFile = file => sha256(fs.readFileSync(file));
const git = (root, args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });

function verifiedPackage(root, output) {
  if (git(root, ["status", "--porcelain", "--untracked-files=no"]).trim()) {
    throw Error("Use a clean checkout for revision-bound design evidence");
  }
  const archive = fs.readFileSync(path.join(root, "dist", "Republic.zip"));
  const entries = readZip(archive);
  const problems = structure(entries);
  if (problems.length) throw Error(problems.join("\n"));
  const files = new Map();
  for (const entry of entries.filter(entry => !entry.name.endsWith("/"))) {
    const name = entry.name.slice("Republic/".length);
    if (!entry.name.startsWith("Republic/") || files.has(name)) throw Error("Invalid or duplicate package entry " + entry.name);
    files.set(name, entryData(archive, entry));
  }
  const expected = git(root, ["ls-files", "-z", "--", "index.html", "src", "assets"]).split("\0")
    .filter(name => name && !name.startsWith("assets/portraits_wip/")).sort();
  const actual = [...files.keys()].filter(name => name !== "HOW_TO_PLAY.txt").sort();
  if (JSON.stringify(expected) !== JSON.stringify(actual)) throw Error("Packaged runtime inventory differs from checkout");
  for (const name of actual) {
    if (!files.get(name).equals(fs.readFileSync(path.join(root, name)))) throw Error("Packaged file differs from checkout: " + name);
  }
  for (const [name, bytes] of files) {
    const destination = path.join(output, name);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, bytes);
  }
  return { sha256: sha256(archive), files: files.size, runtimeSha256: sha256(JSON.stringify(actual.map(name => [name, sha256(files.get(name))]))) };
}

const SCREENS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];

function scenarios() {
  const { BOOT, SCENARIOS } = require("./scenarios");
  const { MORE } = require("./scenarios-career");
  const atlas = SCREENS.map(screen => ({
    id: "atlas-" + screen.toLowerCase(), source: "engine-seeded", screen, boot: BOOT, arg: screen,
    async action(page, screen) {
      await page.locator('.rail [onclick*="tab=\'' + screen + '\'"]').click();
      await page.locator('main[data-screen="' + screen + '"]').waitFor();
    },
  }));
  const title = page => page.locator(".mn-title").waitFor();
  const menu = (page, name) => page.locator(".menu").getByRole("button", { name }).click();
  const natural = [
    { id: "title", action: title },
    { id: "archive-empty", action: async page => { await title(page); await menu(page, /^Load career/); await page.getByRole("heading", { name: "Load career" }).waitFor(); } },
    { id: "settings", action: async page => { await title(page); await menu(page, /^Settings/); await page.locator(".settings-pane").waitFor(); } },
    { id: "setup", action: async page => { await title(page); await menu(page, /^New career/); await page.locator(".wz").waitFor(); } },
    { id: "guide-dialog", boot: BOOT, source: "engine-seeded", action: async page => {
      await page.getByRole("button", { name: "Guide to this screen" }).press("Enter");
      await page.getByRole("dialog", { name: "How to Play" }).waitFor();
    } },
  ].map(s => ({ source: "browser-reachable", ...s }));
  const selected = ["citizen-stories", "citizen-elections", "decision", "gov-office", "gov-executive", "house-chamber",
    "pres-executive", "pres-courts", "defeat-result", "long-name", "long-bill", "long-career", "conversation", "menu-load", "menu-settings-scrolled"];
  const existing = selected.map(id => {
    const s = [...SCENARIOS, ...MORE].find(x => x.id === id);
    return { ...s, source: ["citizen-stories", "citizen-elections", "menu-load", "menu-settings-scrolled"].includes(id) ? "engine-seeded" : "controlled-fixture" };
  });
  return [...atlas, ...natural, ...existing];
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const visible = [...document.images].filter(e => {
      const r = e.getBoundingClientRect();
      return r.width && r.height && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
    });
    for (const image of visible) image.loading = "eager";
    await Promise.allSettled(visible.map(image => image.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function capture(page, facts, s, dir, name, trace, screenshot) {
  const snapshot = await page.evaluate(() => {
    const scope = document.querySelector('[role=dialog], .wz, .mn, main.view') || document.body;
    const visible = e => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.left < innerWidth && r.top < innerHeight &&
        e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    };
    const rect = e => {
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    const elements = Array.from(scope.querySelectorAll("h1,h2,h3,button,a[href],input,select,summary,[role=tab],[role=button],img"))
      .filter(visible).map(e => {
        const c = getComputedStyle(e);
        return { tag: e.localName, id: e.id || null, role: e.getAttribute("role"), name: e.getAttribute("aria-label") || e.alt || e.innerText,
          rect: rect(e), style: { color: c.color, background: c.backgroundColor, border: c.borderColor, font: c.fontFamily,
            fontSize: c.fontSize, objectFit: c.objectFit, objectPosition: c.objectPosition },
          asset: e instanceof HTMLImageElement ? { src: e.getAttribute("src"), decoded: e.complete && e.naturalWidth > 0, scene: e.dataset.scene || null } : null };
      });
    const game = typeof G === "object" && G ? { quarter: G.n?.q, office: G.off, slots: G.cap, bills: G.bills?.length } : null;
    return { screen: document.querySelector("main[data-screen]")?.dataset.screen || null, game,
      registered: typeof TABS !== "undefined" ? TABS.map(t => t[0]) : [], elements, scroll: [scrollX, scrollY] };
  });
  if (s.screen && snapshot.screen !== s.screen) throw Error("Desktop screen did not match the atlas entry");
  if (s.screen && JSON.stringify([...snapshot.registered].sort()) !== JSON.stringify([...SCREENS].sort())) throw Error("Atlas registry changed; reconcile screen coverage");
  const assets = new Map();
  for (const row of snapshot.elements.filter(e => e.asset?.src?.startsWith("assets/"))) {
    const src = row.asset.src;
    if (/^assets\/[a-zA-Z0-9_./-]+$/.test(src) && !src.split("/").includes("..") && fs.existsSync(path.join(dir, "package", src))) {
      if (!assets.has(src)) assets.set(src, hashFile(path.join(dir, "package", src)));
      row.asset.sha256 = assets.get(src);
    }
  }
  const aria = await page.locator("body").ariaSnapshot();
  const evidence = { scenario: s.id, source: s.source, screenshot, trace, snapshot, aria, facts };
  const relative = "evidence/" + name + ".json";
  fs.mkdirSync(path.join(dir, "evidence"), { recursive: true });
  const file = path.join(dir, relative);
  fs.writeFileSync(file, JSON.stringify(evidence));
  return { file: relative, sha256: hashFile(file), screenshotSha256: hashFile(path.join(dir, screenshot)), source: s.source,
    assets: assets.size, undecoded: snapshot.elements.filter(row => row.asset && !row.asset.decoded).length };
}

module.exports = { sha256, hashFile, verifiedPackage, scenarios, settle, capture };
