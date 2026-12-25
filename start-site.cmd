@echo off
cd /d "%~dp0"
start "Saad Bouferra server" /D "%~dp0" node server.cjs
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:4173/admin
