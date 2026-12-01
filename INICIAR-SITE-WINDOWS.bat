@echo off
title GTA News Brasil
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao foi encontrado.
  echo Instale a versao LTS em https://nodejs.org/ e execute este arquivo novamente.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Instalando dependencias pela primeira vez...
  call npm install
  if errorlevel 1 (
    echo Nao foi possivel instalar as dependencias.
    pause
    exit /b 1
  )
)

echo.
echo Iniciando GTA News Brasil...
echo Quando o servidor estiver pronto, acesse http://localhost:3000
echo Para desligar o site, feche esta janela ou pressione Ctrl+C.
echo.
start "" http://localhost:3000
call npm start
pause
