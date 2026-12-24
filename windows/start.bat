@echo off
title Civbuilder
cd /d "%~dp0"
rem By default only this PC can connect, so the Windows firewall doesn't ask.
rem For drafts with other players, set CIVBUILDER_HOSTNAME to an address they can reach.
if not defined CIVBUILDER_HOSTNAME (
	set CIVBUILDER_HOSTNAME=http://localhost:4000/civbuilder
	if not defined CIVBUILDER_LISTEN set CIVBUILDER_LISTEN=127.0.0.1
)
rem Keep the created mods, only the owner of this PC uses them
if not defined MOD_RETENTION_HOURS set MOD_RETENTION_HOURS=0
rem Open the browser once the server had a few seconds to start
if not defined CIVBUILDER_NO_BROWSER start "" /min cmd /c "ping -n 4 127.0.0.1 >nul & start http://localhost:4000/v2/"
"%~dp0node.exe" server.js
if errorlevel 1 pause
