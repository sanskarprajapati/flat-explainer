#!/bin/bash
# make.sh voice <dir> | stills <dir> t,t,.. | film <dir> | sheet <dir>
# film = picture + score + mix -> <dir>/film.mp4 and a loudness check. sheet = the whole film at 2 fps -> <dir>/sheet_1.jpg, sheet_2.jpg ...
set -euo pipefail
S="$(cd "$(dirname "$0")" && pwd)"; PY="${FLAT_PY:-$S/.venv/bin/python}"; MODELS="${FLAT_MODELS:-$S/models}"; D="${2:-}"
[ -n "$D" ] && [ -f "$D/film.json" ] || { sed -n '2,3p' "$0"; exit 1; }
case "$1" in
  voice)  "$PY" "$S/engine/voice.py" "$D" --models "$MODELS" ;;
  stills) rm -f "$D"/stills/t*.jpg; node "$S/engine/render.mjs" "$D" --still "$3" ;;
  film)   node "$S/engine/render.mjs" "$D" --out picture.mp4 --workers "${WORKERS:-5}"; "$PY" "$S/engine/score.py" "$D" --picture picture.mp4 --out film.mp4; rm -f "$D/picture.mp4"
          ffmpeg -hide_banner -i "$D/film.mp4" -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E 'I:|Peak:' ;;
  sheet)  rm -f "$D"/sheet_*.jpg; ffmpeg -v error -y -i "$D/film.mp4" -vf "fps=2,scale=400:-2,tile=5x10:padding=3" -q:v 3 "$D/sheet_%d.jpg"; ls "$D"/sheet_*.jpg ;;
  *) sed -n '2,3p' "$0"; exit 1 ;;
esac
