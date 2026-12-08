@echo off
title Servidor Local - Sistema Escolar
echo ========================================================
echo   Iniciando Servidor Web Local do Sistema Escolar...
echo ========================================================
powershell -ExecutionPolicy Bypass -File "%~dp0server.ps1"
pause

