param([switch]$Demo)
Set-Location $PSScriptRoot
if ($Demo) {node --env-file-if-exists=.env server.js --demo} else {node --env-file-if-exists=.env server.js}
