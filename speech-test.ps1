$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$format=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
try {
foreach($phrase in 'list files','show memory usage','create folder reports'){
 $stream=[IO.MemoryStream]::new()
 $s.SetOutputToAudioStream($stream,$format)
 $s.Speak($phrase)
 $s.SetOutputToNull()
 $timer=[Diagnostics.Stopwatch]::StartNew()
 $result=Invoke-RestMethod -Uri http://127.0.0.1:4173/speech -Method Post -Headers @{Origin='http://127.0.0.1:4173'} -ContentType application/octet-stream -Body $stream.ToArray()
 [pscustomobject]@{Reference=$phrase;Transcript=$result;Milliseconds=$timer.ElapsedMilliseconds;Voice=$s.Voice.Name}
 $stream.Dispose()
}
} finally {$s.Dispose()}
