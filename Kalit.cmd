@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Wonders uchun Google kaliti
where node >nul 2>nul || (echo Node.js topilmadi. https://nodejs.org dan o'rnating. & pause & exit /b 1)
start "" https://aistudio.google.com/apikey
node --no-warnings scripts\key.ts
pause
