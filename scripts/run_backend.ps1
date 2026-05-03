$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot\..
Write-Host "Activating virtual environment and running backend..."
if (-Not (Test-Path .venv)) {
    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    pip install -r backend\requirements.txt
} else {
    .\.venv\Scripts\Activate.ps1
}
python backend\app.py
