@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Wonders
where node >nul 2>nul || (echo Node.js topilmadi. https://nodejs.org dan o'rnating. & pause & exit /b 1)
if not exist node_modules\next (echo Paketlar o'rnatilmoqda... & call npm ci || (pause & exit /b 1))
if not exist .next\site\BUILD_ID (echo Sayt yig'ilmoqda, bir necha daqiqa kuting... & call npm run build || (pause & exit /b 1))
if not exist data\ear\place.txt if not exist data\ear\ear.onnx echo Diktofon modeli hali yo'q. Bir marta "npm run ear" ni ishga tushiring: 790 MB yuklanadi.
start "" /b cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:3000"
call npm start
pause
