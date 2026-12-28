#!/usr/bin/env bash
# /home/user/app-saude/tools/build_sandbox.sh
# Monta a prévia do app (mesmo código do APK + imitação das funções do celular) em build/sandbox.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/build/sandbox"
rm -rf "$OUT"; mkdir -p "$OUT"
cp -r "$ROOT/assets/www/." "$OUT/"
cp "$ROOT/sandbox/sandbox.js" "$ROOT/sandbox/sandbox.css" "$OUT/"
rm -f "$OUT"/fonts/LICENSE-*.txt
python3 - "$OUT/index.html" <<'PY'
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
s = s.replace('<title>Jabu Saúde</title>', '<title>Jabu Saúde</title>\n<meta name="claude:search" content="Prévia interativa do app Android Jabu Saúde, com o mesmo código do APK. Registra remédios e a próxima dose, menstruação e sintomas, peso e meta de calorias, e um diário de alimentos com a tabela TACO, nomes populares, categorias com ícones, favoritos e refeições salvas, e objetivo de emagrecer, manter ou ganhar massa com meta de proteína. Visual pastel com três paletas de cores para escolher e gráficos de peso e de calorias.">')
s = s.replace('<link rel="stylesheet" href="styles.css">', '<link rel="stylesheet" href="styles.css">\n<link rel="stylesheet" href="sandbox.css">')
s = s.replace('<script src="config.js"></script>', '<script src="sandbox.js"></script>\n<script src="config.js"></script>')
open(p, 'w', encoding='utf-8').write(s)
PY
ls "$OUT"
