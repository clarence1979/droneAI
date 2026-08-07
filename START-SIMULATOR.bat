@echo off
setlocal
cd /d "%~dp0"

REM ---------------------------------------------------------------
REM  Tello AI Drone Simulator - local launcher
REM
REM  Chrome blocks microphone access on file:// pages, so the sim
REM  must be served over http://localhost. This starts a tiny local
REM  web server in this folder and opens the sim in your browser.
REM
REM  Nothing leaves this machine. No internet needed to serve it.
REM ---------------------------------------------------------------

set "PORT=8000"
set "PAGE=index.html"

REM --- locate Python -----------------------------------------------
set "PY="
where py >nul 2>&1
if %errorlevel%==0 set "PY=py"
where python >nul 2>&1
if %errorlevel%==0 if not defined PY set "PY=python"

if not defined PY (
  echo.
  echo   Python was not found on this machine.
  echo.
  echo   Either install Python from https://python.org
  echo   or, if you have Node.js, run this instead:
  echo       npx serve -l %PORT%
  echo.
  pause
  exit /b 1
)

REM --- check the page is actually here -----------------------------
if not exist "%PAGE%" (
  echo.
  echo   Could not find "%PAGE%" in this folder:
  echo       %CD%
  echo.
  echo   Put START-SIMULATOR.bat in the same folder as the .html file,
  echo   or edit the PAGE= line at the top of this file to match your
  echo   filename exactly ^(no spaces or brackets is safest^).
  echo.
  pause
  exit /b 1
)

REM --- serve and launch --------------------------------------------
echo.
echo   Serving %CD%
echo   on http://localhost:%PORT%
echo.

start "Drone Sim Server" /min %PY% -m http.server %PORT%
timeout /t 2 /nobreak >nul
start "" "http://localhost:%PORT%/%PAGE%"

echo   The simulator should now be open in your browser.
echo.
echo   Allow the microphone when Chrome prompts.
echo   Check the dot under the Start Listening button:
echo      green  = on-device recognition, works fully offline
echo      grey   = cloud recognition, needs internet
echo.
echo   To stop the server, close the minimised
echo   "Drone Sim Server" window ^(or just press a key here^).
echo.
pause

REM --- clean up ----------------------------------------------------
taskkill /fi "WINDOWTITLE eq Drone Sim Server*" /f >nul 2>&1
endlocal
