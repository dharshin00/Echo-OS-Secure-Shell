#!/bin/sh
set -eu
cd "$(dirname "$0")"
npm ci
npm run build
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
if [ "${1:-}" = --speech ] && [ ! -d vosk-model-small-en-us-0.15 ]; then
 curl -fL --retry 3 https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip -o model.zip
 echo '30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498  model.zip' | sha256sum -c -
 .venv/bin/python -m zipfile -e model.zip .
fi
