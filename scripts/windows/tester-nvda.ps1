# Lance le banc de test RGAA en conditions réelles sous Windows (Firefox + NVDA FR).
# Usage :
#   .\scripts\windows\tester-nvda.ps1              # sans appel LLM (vérifie NVDA + captures + prompts)
#   .\scripts\windows\tester-nvda.ps1 -Ia claude   # audit complet avec agents Claude
param(
  [string]$Ia = "aucune"
)

$ErrorActionPreference = "Stop"
$Racine = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $Racine

Write-Host "=== 1. Tests unitaires ===" -ForegroundColor Cyan
npm run test:unit

Write-Host "`n=== 2. Vérification de l'add-on NVDA sur 127.0.0.1:9234 ===" -ForegroundColor Cyan
$ping = node -e "import('./moteur/lib/lecteur-ecran/pilote-nvda-windows.mjs').then(async m => { const s = await m.verifierSanteNvda(); console.log(JSON.stringify(s)); process.exit(s.ok ? 0 : 1); })"
if ($LASTEXITCODE -ne 0) {
  Write-Host "NVDA ou l'add-on rgaaAtDriver ne répond pas sur 127.0.0.1:9234." -ForegroundColor Yellow
  Write-Host "Démarre NVDA (après avoir lancé .\scripts\windows\installer-windows.ps1), puis relance ce script." -ForegroundColor Yellow
  exit 1
}
Write-Host "NVDA prêt : $ping" -ForegroundColor Green

Write-Host "`n=== 3. Banc de test RGAA 4.1.2 (base de référence NVDA + Firefox) ===" -ForegroundColor Cyan
node banc-test/lancer-test.mjs --pilote nvda-windows --base-reference rgaa-defaut --ia $Ia
