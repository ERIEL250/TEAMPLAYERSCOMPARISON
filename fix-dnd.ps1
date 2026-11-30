$file = "d:\PROJECTS\apiplayer\TEAMPLAYERSCOMPARISON\client\src\components\BestXISelector.js"
$content = Get-Content $file -Raw
$content = $content -replace "'application/json'", "'text/plain'"
Set-Content -Path $file -Value $content -NoNewline
Write-Host "Fixed drag and drop!"
