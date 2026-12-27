@echo off
setlocal
title TourismTec Workspace Installer
cd /d "%~dp0"

if exist "Installers\TourismTec-Workspace-Setup.exe" (
  start "" "Installers\TourismTec-Workspace-Setup.exe"
  exit /b 0
)

echo TourismTec Windows installer was not found.
pause
