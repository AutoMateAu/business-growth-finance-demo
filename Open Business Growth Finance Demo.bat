@echo off
title Business Growth Finance demo
cd /d "%~dp0"
echo Starting the Business Growth Finance demo...
start "BGF demo server" /min node serve.js
timeout /t 1 >nul
start "" http://127.0.0.1:5182/
exit
