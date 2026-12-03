@echo off
title RETRO FUTSAL LAN server
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0lan-server.ps1"
if errorlevel 1 pause
