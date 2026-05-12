$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot\..
Write-Host "Training TF-IDF + Logistic Regression model..."
python -m model.train
