@echo off
setlocal
set "PY="
if exist "D:\Python312\python.exe" set "PY=D:\Python312\python.exe"
if not defined PY if exist "C:\Python312\python.exe" set "PY=C:\Python312\python.exe"
if not defined PY if exist "C:\Python313\python.exe" set "PY=C:\Python313\python.exe"
if not defined PY for /f "delims=" %%I in ('where python.exe 2^>nul') do if not defined PY set "PY=%%I"
if not defined PY (
    echo Python 3.11+ was not found.
    pause
    exit /b 1
)
"%PY%" "%~dp0serve_for_iphone.py"
