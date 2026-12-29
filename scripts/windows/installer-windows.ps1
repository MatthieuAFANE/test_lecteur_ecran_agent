# Script d'installation 1-clic pour Windows (PC local ou serveur Worker NVDA).
# Exécution : PowerShell -> .\scripts\windows\installer-windows.ps1
$ErrorActionPreference = "Stop"

$Racine = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $Racine

Write-Host "=== 1. Vérification Node.js (>= 22) ===" -ForegroundColor Cyan
$nodeVer = node -v
Write-Host "Node détecté : $nodeVer"

Write-Host "`n=== 2. Installation des dépendances npm & navigateurs Playwright ===" -ForegroundColor Cyan
npm install
npx playwright install chromium firefox

Write-Host "`n=== 3. Installation de l'add-on NVDA (rgaaAtDriver) ===" -ForegroundColor Cyan
$nvdaAddons = Join-Path $env:APPDATA "nvda\addons"
$dstAddon = Join-Path $nvdaAddons "rgaaAtDriver"
New-Item -ItemType Directory -Force -Path $nvdaAddons | Out-Null
if (Test-Path $dstAddon) { Remove-Item -Recurse -Force $dstAddon }
Copy-Item -Recurse -Force (Join-Path $Racine "pilotes\nvda-addon") $dstAddon
Write-Host "Add-on copié dans : $dstAddon" -ForegroundColor Green

Write-Host "`n=== 4. Vérification de NVDA ===" -ForegroundColor Cyan
$nvdaExe = @(
  "C:\Program Files (x86)\NVDA\nvda.exe",
  "C:\Program Files\NVDA\nvda.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $nvdaExe) {
  Write-Host "NVDA n'est pas encore installé." -ForegroundColor Yellow
  Write-Host "Installe-le en 1 commande : winget install NVAccess.NVDA" -ForegroundColor Yellow
} else {
  Write-Host "NVDA trouvé : $nvdaExe" -ForegroundColor Green
  Write-Host "Conseil : dans NVDA -> Préférences -> Paramètres -> Parole, choisis le synthétiseur 'Aucune parole' (Silence) si tu ne veux pas de son pendant les tests."
}

Write-Host "`n=== Installation terminée ===" -ForegroundColor Green
Write-Host "Prochaine étape :"
Write-Host "  1) Redémarre NVDA (pour charger l'add-on rgaaAtDriver)"
Write-Host "  2) Lance .\scripts\windows\tester-nvda.ps1"
Write-Host "  3) Ou lance le serveur worker pour ton serveur Linux : npm run worker:windows"
