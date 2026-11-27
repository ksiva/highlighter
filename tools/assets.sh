#!/usr/bin/env bash
# Builds every media file the showcase uses from the source clips (Pexels, see footage/SOURCES.md).
#   bash tools/assets.sh <footage_dir> [step...]
# Steps: film (scroll film frames), atrani (scroll film for Casa Ombrella), key (keyed lemon frames),
#        scrub (cursor-scrub frames), reel (looping hero videos + posters). No step = all.
# Recipes worth reusing:
#   frames  : fps=N,scale=W:-2 → libwebp q~70 → 15-60 KB a frame; a 9:16 crop for phones.
#   key     : black background → colorkey (or chromakey=0xFF00FF for magenta AI clips) → webp with alpha.
#   loops   : -an, yuv420p, faststart, crf ~23, short (6-8 s), and a poster from the first frame.
set -euo pipefail
SRC=${1:?footage dir}; shift || true
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/media"
STEPS=${*:-"film atrani key scrub reel"}
mkdir -p "$OUT"
q() { ffmpeg -v error -y -threads 4 "$@"; }

frames() { # name src start dur fps width quality [phone-crop-x]
  local n=$1 s=$2 ss=$3 t=$4 fps=$5 w=$6 qq=$7 cx=${8:-0.5}
  rm -rf "$OUT/$n"; mkdir -p "$OUT/$n/d" "$OUT/$n/m"
  q -ss "$ss" -t "$t" -i "$SRC/$s.mp4" -vf "fps=$fps,scale=$w:-2:flags=lanczos" -c:v libwebp -quality "$qq" -compression_level 6 "$OUT/$n/d/f%03d.webp"
  q -ss "$ss" -t "$t" -i "$SRC/$s.mp4" -vf "fps=$fps,crop=ih*9/16:ih:(iw-ih*9/16)*$cx:0,scale=1080:-2:flags=lanczos" -c:v libwebp -quality "$((qq-4))" -compression_level 6 "$OUT/$n/m/f%03d.webp"
  echo "$n: $(ls "$OUT/$n/d" | wc -l) frames, d $(du -sh "$OUT/$n/d" | cut -f1), m $(du -sh "$OUT/$n/m" | cut -f1)"
}

for step in $STEPS; do case $step in
  film)   frames ink ink7794284 0 8.6 25 1920 80 0.5 ;;   # 4K source scaled down: crisp at any width          # ink blooms as you scroll
  atrani) frames atrani atrani3 0 15.6 12 1440 60 0.55 ;;       # fly into Atrani
  scrub)  frames mist mist 0.6 5.4 24 1920 76 0.5 ;;            # perfume spray scrubbed by the pointer
  key)
    # Lemon plunging on black: key the black out so the lemon (and its bubbles, half-transparent) can pass in
    # front of type. Same recipe as an AI clip on magenta, only the key colour differs.
    rm -rf "$OUT/lemon"; mkdir -p "$OUT/lemon"
    q -ss 0 -t 3.7 -i "$SRC/lemon2.mp4" -vf "fps=24,crop=1080:1080:420:0,scale=900:900:flags=lanczos,colorkey=0x000000:0.16:0.14,format=yuva420p" \
      -c:v libwebp -quality 72 -compression_level 6 "$OUT/lemon/f%03d.webp"
    echo "lemon: $(ls "$OUT/lemon" | wc -l) frames, $(du -sh "$OUT/lemon" | cut -f1)" ;;
  reel)
    mkdir -p "$OUT/reel"
    for spec in horses:0:7 cliffs:4:7 desert:6:8 inkred:2:7; do
      IFS=: read -r n ss t <<<"$spec"
      q -ss "$ss" -t "$t" -i "$SRC/$n.mp4" -an -vf "fps=30,scale=1920:-2:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -crf 23 -movflags +faststart "$OUT/reel/$n.mp4"
      q -ss "$ss" -i "$SRC/$n.mp4" -frames:v 1 -vf "scale=1920:-2" -q:v 3 "$OUT/reel/$n.jpg"
      echo "reel/$n: $(du -h "$OUT/reel/$n.mp4" | cut -f1)"
    done ;;
esac; done
du -sh "$OUT"
