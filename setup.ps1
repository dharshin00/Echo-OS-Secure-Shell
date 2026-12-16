param([switch]$Speech)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$PSNativeCommandUseErrorActionPreference=$true
npm.cmd ci
npm.cmd run build
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if ($Speech -and !(Test-Path vosk-model-small-en-us-0.15)) {
 curl.exe -fL --retry 3 https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip -o model.zip
 if ($LASTEXITCODE) {throw 'Model download failed'}
 if ((Get-FileHash model.zip).Hash -ne '30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498') {throw 'Unexpected model checksum'}
 tar.exe -xf model.zip
}
