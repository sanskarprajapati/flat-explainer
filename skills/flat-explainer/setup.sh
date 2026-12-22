#!/bin/bash
# One-time setup. Needs Node 20+, Python 3.10-3.13, ffmpeg and Google Chrome. Downloads a free local voice (~350 MB).
set -euo pipefail
cd "$(dirname "$0")"

# the voice package does not support Python 3.14 or newer yet, so look for a version that works
ok() { command -v "$1" >/dev/null && "$1" -c 'import sys; sys.exit(not (3, 10) <= sys.version_info[:2] <= (3, 13))' 2>/dev/null; }
PY=""
for p in ${PYTHON:-} python3.13 python3.12 python3.11 python3.10 python3; do ok "$p" && { PY="$p"; break; }; done
[ -n "$PY" ] || { echo "Missing: Python 3.10 to 3.13 (on a Mac: brew install python@3.12)"; exit 1; }
for t in node npm ffmpeg curl; do command -v "$t" >/dev/null || { echo "Missing: $t"; exit 1; }; done
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || { echo "Node 20 or newer is needed, found $(node -v)"; exit 1; }

npm install --no-fund --no-audit
[ -x .venv/bin/pip ] && ok .venv/bin/python || "$PY" -m venv --clear .venv
.venv/bin/pip install -q numpy kokoro-onnx
mkdir -p models
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "models/$f" ] || { curl -fL --retry 3 --connect-timeout 20 --progress-bar -o "models/$f.part" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f" && mv "models/$f.part" "models/$f"; }
done
echo "Ready."
