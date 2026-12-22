# Graba un microtráiler completo y cada parte suelta, en horizontal y vertical: bash tools/trailer_partes.sh micro_calloso 3 es
cd "$(dirname "$0")/.."; for t in "1920 1080" "1080 1920"; do for p in $(seq 1 $2); do P=$p node tools/trailer.js video $1 $t 60 $3; done; done
