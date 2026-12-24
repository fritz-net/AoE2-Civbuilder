@echo off
title Civbuilder
cd /d "%~dp0"
if not defined CIVBUILDER_HOSTNAME set CIVBUILDER_HOSTNAME=http://localhost:4000/civbuilder
rem Open the browser once the server had a few seconds to start
if not defined CIVBUILDER_NO_BROWSER start "" /min cmd /c "ping -n 4 127.0.0.1 >nul & start http://localhost:4000/v2/"
node.exe server.js
if errorlevel 1 pause
