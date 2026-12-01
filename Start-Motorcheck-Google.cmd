@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -Command "& { $ErrorActionPreference='Stop'; try { & './google-setup.ps1' } catch { Write-Host $_.Exception.Message; exit 1 } }"
pause


