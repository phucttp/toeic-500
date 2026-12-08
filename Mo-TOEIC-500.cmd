@echo off
setlocal
set "TOEIC_FILE=file:///%~dp0index.html"
set "TOEIC_FILE=%TOEIC_FILE:\=/%"
set "TOEIC_EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
set "TOEIC_CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if exist "%TOEIC_EDGE%" (
    start "" "%TOEIC_EDGE%" "--app=%TOEIC_FILE%"
    exit /b
)
if exist "%TOEIC_CHROME%" (
    start "" "%TOEIC_CHROME%" "--app=%TOEIC_FILE%"
    exit /b
)
start "" "%~dp0index.html"
