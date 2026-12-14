#!/usr/bin/env python3
"""Offline checks; prints finding locations, never matched secret values."""
import math
import re
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


files = sorted(set(git("ls-files", "-z", "--cached", "--others",
                       "--exclude-standard").decode().strip("\0").split("\0")))
problems = []
patterns = {
    "GitHub token": r"(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})",
    "Telegram token": r"\b\d{7,12}:[A-Za-z0-9_-]{30,}\b",
    "private key": r"-----BEGIN (?:OPENSSH |RSA |EC |DSA )?PRIVATE KEY-----",
    "cloud key": r"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    "provider key": r"\b(?:sk-[A-Za-z0-9_-]{24,}|AIza[A-Za-z0-9_-]{30,})",
    "credential assignment": r"""(?im)^\s*['"]?(?:password|api[_-]?key|secret|access[_-]?token|_authToken)['"]?\s*[:=]\s*['"]?[A-Za-z0-9_/-]{12,}""",
    "personal path": r"(?:/home/[\w.-]+/|/Users/[\w.-]+/|[A-Z]:\\Users\\)",
    "private IP": r"\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|127\.0\.0\.1)\b",
    "private IPv6": r"(?i)\b(?:fc|fd)[0-9a-f]{2}:[0-9a-f:]+",
}
for name in files:
    path = ROOT / name
    if path.name.startswith(".env") or path.suffix in {".pem", ".key"}:
        problems.append(f"{name}: sensitive filename")
    data = path.read_bytes()
    if path.suffix in {".webp", ".png"}:
        if any(tag in data for tag in [b"EXIF", b"XMP ", b"eXIf"]):
            problems.append(f"{name}: image metadata requires review")
        continue
    try:
        text = data.decode("utf8")
    except UnicodeDecodeError:
        problems.append(f"{name}: unreviewed binary")
        continue
    for kind, pattern in patterns.items():
        for match in re.finditer(pattern, text):
            line = text[:match.start()].count("\n") + 1
            problems.append(f"{name}:{line}: {kind}")
    for line, value in enumerate(text.splitlines(), 1):
        if value.rstrip() != value or re.match(r"^(<{7}|={7}|>{7})(?: |$)", value):
            problems.append(f"{name}:{line}: whitespace or conflict marker")

for path in sorted((ROOT / "assets").rglob("*.svg")):
    text = path.read_text()
    name = str(path.relative_to(ROOT))
    if re.search(r"<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|@import|url\s*\(", text, re.I):
        problems.append(f"{name}: unsafe XML/CSS construct")
    tree = ET.fromstring(text)
    box = [float(v) for v in tree.attrib["viewBox"].split()]
    assert len(box) == 4 and all(math.isfinite(v) for v in box) and min(box[2:]) > 0
    allowed = {"svg", "title", "desc", "style", "g", "path", "text", "tspan", "rect"}
    for node in tree.iter():
        tag = node.tag.split("}")[-1]
        if tag not in allowed:
            problems.append(f"{name}: unexpected SVG element {tag}")
        for attr, value in node.attrib.items():
            local = attr.split("}")[-1].lower()
            if local.startswith("on") or local in {"href", "src"} or "data:" in value:
                problems.append(f"{name}: resource or active attribute")
    print(f"SVG OK {name}")

readme = (ROOT / "README.md").read_text()
refs = set(re.findall(r'(?:src="|\]\()(assets/[^")]+)', readme))
for ref in sorted(refs):
    assert (ROOT / ref).is_file(), f"Missing README resource: {ref}"
    assert ref in files, f"README resource excluded from production: {ref}"
assert not re.search(r"JavaScript|Go\b|streak|visitor|shields\.io|stats", readme)
assert abs(2 * 4.18 * (80 - 65) - 125.4) < 1e-10
static = ET.parse(ROOT / "assets/animations/heat-static.svg").getroot()
animated = ET.parse(ROOT / "assets/animations/heat.svg").getroot()
ns = {"s": "http://www.w3.org/2000/svg"}
assert [ET.tostring(n) for n in static.findall("s:g", ns)] == [
    ET.tostring(n) for n in animated.findall("s:g", ns)]
print(f"Publication candidate: {len(files)} files, {sum((ROOT / f).stat().st_size for f in files)} bytes")
print(f"README local references: {len(refs)} OK; thermal example and SVG parity OK")
if problems:
    print("\n".join(problems))
    raise SystemExit(1)
print("Security/whitespace scan: no findings (heuristic, not a guarantee)")
