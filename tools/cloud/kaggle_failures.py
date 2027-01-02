"""Fixed-label Kaggle failure classification for Federalis cloud reports.

The hosted collector publishes diagnostics about private Kaggle workloads.
This module turns a kernel log into a small, fixed vocabulary: a stage, one
class name, and a bounded excerpt with paths, addresses, hashes and
credentials removed. It never copies arbitrary remote text into a report.

Workloads that use the shared contract print one line:

    FEDERALIS_FAILURE {"stage": "...", "errorClass": "...", "errorType": "...", "detail": "..."}

That marker is preferred over text matching, so a worker exception that the
kernel log only summarizes is still classified exactly as the workload saw it.
"""
import json
import re

MARKER = "FEDERALIS_FAILURE"
STAGES = ("preflight", "download", "load", "generate", "save", "package", "unknown")

# Order matters: specific causes before generic exception families.
PATTERNS = (
    ("no-internet", r"Enable Internet|Internet (?:is )?(?:off|disabled)|Network is unreachable"),
    ("gpu-unavailable", r"Enable Kaggle GPU accelerator|no CUDA|cuda is not available|Expected one or two CUDA devices"),
    ("gpu-memory", r"CUDA out of memory|OutOfMemoryError"),
    ("disk-space", r"No space left on device|Disk quota exceeded|Only [\d.]+ GB free"),
    ("checkpoint-mismatch", r"Checkpoint hash mismatch"),
    ("worker-initialization", r"GPU \d+ initialization failed|worker initialization"),
    ("image-invalid", r"Nearly flat image|Unexpected image dimensions"),
    ("webp-encoder", r"WEBP encoder|cannot write mode|KeyError: 'WEBP'|No WEBP"),
    ("download-access", r"401 Client Error|403 Client Error|GatedRepoError|gated model|access to model"),
    ("network", r"ConnectionError|ConnectError|Name or service not known|Temporary failure in name resolution|Max retries exceeded|Connection reset"),
    ("timeout", r"TimeoutExpired|TimeoutError|timed out"),
    ("python-syntax", r"IndentationError|SyntaxError"),
    ("dependency-import", r"ModuleNotFoundError|ImportError|No module named"),
    ("assertion", r"AssertionError"),
    ("missing-file", r"FileNotFoundError|No such file"),
    ("permission", r"PermissionError|Permission denied"),
    ("runtime-error", r"RuntimeError|OSError|EnvironmentError"),
    ("value-error", r"ValueError|KeyError|IndexError"),
    ("type-error", r"TypeError|AttributeError"),
)
CLASSES = frozenset(label for label, _ in PATTERNS) | {"unclassified"}


def redact(text, limit=240):
    """Keep a diagnostic readable without paths, addresses, hashes or secrets."""
    text = " ".join(str(text).split())
    text = re.sub(r"[A-Za-z]:\\[^\s\"']+", "[path]", text)
    text = re.sub(r"/(?:kaggle|home|root|tmp|Users|workspace|mnt)/[^\s\"']*", "[path]", text)
    text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "[email]", text)
    text = re.sub(r"\b[0-9a-f]{32,}\b", "[hash]", text, flags=re.I)
    text = re.sub(r"(?i)\b(token|api[_-]?key|secret|password)\b\s*[=:]\s*\S+", r"\1=[hidden]", text)
    if len(text) > limit:
        text = text[:limit - 1] + "…"
    return text


def label_for_text(text):
    for label, pattern in PATTERNS:
        if re.search(pattern, text, re.I):
            return label
    return "unclassified"


def parse_marker(log):
    """Read the workload's own structured failure, if it printed one."""
    for line in reversed(log.splitlines()):
        stripped = line.strip()
        if not stripped.startswith(MARKER):
            continue
        try:
            data = json.loads(stripped[len(MARKER):].strip())
        except ValueError:
            continue
        if not isinstance(data, dict) or data.get("errorClass") not in CLASSES:
            continue
        stage = data.get("stage") if data.get("stage") in STAGES else "unknown"
        return {
            "stage": stage,
            "errorClass": data["errorClass"],
            "detail": redact(data.get("detail", "")),
        }
    return None


def classify_failure(log):
    """Return only fixed fields: stage, errorClass and a sanitized excerpt."""
    parsed = parse_marker(log)
    if parsed:
        return parsed
    label = label_for_text(log)
    lines = [line.strip() for line in log.splitlines() if line.strip()]
    excerpt = ""
    if label != "unclassified":
        for line in lines:
            if label_for_text(line) == label:
                excerpt = line
                break
    if not excerpt and lines:
        excerpt = lines[-1]
    return {"stage": "unknown", "errorClass": label, "detail": redact(excerpt)}


def classify_error(log):
    """Back-compatible label-only entry point used by the collector."""
    return classify_failure(log)["errorClass"]


def self_test():
    assert classify_error("ModuleNotFoundError: unknown") == "dependency-import"
    assert classify_error("CUDA out of memory") == "gpu-memory"
    assert classify_error("RuntimeError: Enable Kaggle GPU accelerator") == "gpu-unavailable"
    assert classify_error("No space left on device") == "disk-space"
    assert classify_error("TimeoutExpired: 2400") == "timeout"
    assert classify_error("some unforeseen output") == "unclassified"
    assert classify_error("RuntimeError: unexpected") == "runtime-error"
    marked = MARKER + ' {"stage": "save", "errorClass": "image-invalid", "errorType": "Fail", "detail": "Nearly flat image (std 1.2) at /kaggle/working/x.webp"}'
    got = classify_failure("loading\n" + marked)
    assert got == {"stage": "save", "errorClass": "image-invalid", "detail": "Nearly flat image (std 1.2) at [path]"}
    bad = MARKER + ' {"stage": "save", "errorClass": "secret-class", "detail": "x"}'
    assert classify_failure(bad)["errorClass"] == "unclassified", "an invented class is never published"
    assert "[path]" in redact(r"open C:\Users\owner\secret.txt failed")
    assert "[email]" in redact("contact someone@example.com")
    assert "[hash]" in redact("a" * 64)
    assert "hidden" in redact("token=abc123")
    assert len(redact("x" * 500)) <= 240
    assert classify_failure("") == {"stage": "unknown", "errorClass": "unclassified", "detail": ""}
    print("Kaggle failure classifier self-test passed")


if __name__ == "__main__":
    self_test()
