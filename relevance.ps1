$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$file=Join-Path $PSScriptRoot ('.test-'+[guid]::NewGuid().ToString()+'.wav')
try {
 $s.SetOutputToWaveFile($file)
 $s.Speak('list files')
 $s.SetOutputToNull()
 node relevance.js $file
 if($LASTEXITCODE){throw 'Browser relevance or audio test failed'}
} finally {
 $s.Dispose()
 if(Test-Path -LiteralPath $file){Remove-Item -LiteralPath $file}
}
