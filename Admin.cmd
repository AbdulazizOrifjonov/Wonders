@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Wonders admin panel
where node >nul 2>nul || (echo Node.js topilmadi. https://nodejs.org dan o'rnating. & pause & exit /b 1)
node --no-warnings scripts\admin.ts %*
timeout /t 8
