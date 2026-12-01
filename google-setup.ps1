$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$settingsDirectory = Join-Path $env:LOCALAPPDATA 'MotorcheckGallery'
$settingsFile = Join-Path $settingsDirectory 'google-login.xml'
Write-Host 'Motorcheck Google sign-in'
Write-Host 'Authorized redirect URI: http://127.0.0.1:4211/api/google/callback'
if (Test-Path -LiteralPath $settingsFile) {
    $credential = Import-Clixml -LiteralPath $settingsFile
    Write-Host 'Using your saved Google client.'
} else {
    $clientId = (Read-Host 'Paste your Google Web application Client ID and press Enter').Trim()
    if ($clientId -notmatch '^[\w.-]+\.apps\.googleusercontent\.com$') { throw 'Enter the full Google Web application Client ID.' }
    $secret = Read-Host 'Paste the Client secret and press Enter (hidden)' -AsSecureString
    if ($secret.Length -eq 0) { throw 'A Client secret is required.' }
    $credential = New-Object System.Management.Automation.PSCredential($clientId,$secret)
    New-Item -ItemType Directory -Force -Path $settingsDirectory | Out-Null
    $credential | Export-Clixml -LiteralPath $settingsFile
}
$env:GOOGLE_CLIENT_ID = $credential.UserName
$env:GOOGLE_CLIENT_SECRET = $credential.GetNetworkCredential().Password.Trim()
$env:PORT = '4211'
$env:MOTORCHECK_GOOGLE_LAUNCH = '1'
try { & node server.cjs } finally { Remove-Item Env:GOOGLE_CLIENT_SECRET }
