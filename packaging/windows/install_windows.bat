@echo off
rem Instala My MD Hub como copia del repositorio, para poder actualizarlo desde la app.
setlocal

for %%I in ("%~dp0..\..") do set "SOURCE_DIR=%%~fI"
set "INSTALL_DIR=%LOCALAPPDATA%\MyMDHub"
set "APP_DIR=%INSTALL_DIR%\app"
set "VENV_DIR=%INSTALL_DIR%\venv"
set "PYTHONW=%VENV_DIR%\Scripts\pythonw.exe"
set "ICON=%APP_DIR%\assets\icon.ico"

where git >nul 2>&1 || (echo [ERROR] Falta git: https://git-scm.com/download/win & goto :fail)
where python >nul 2>&1 || (echo [ERROR] Falta Python 3.10 o superior & goto :fail)

if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"
if exist "%APP_DIR%\.git" (
    git -C "%APP_DIR%" pull --ff-only "%SOURCE_DIR%" main || goto :fail
) else (
    git clone --branch main "%SOURCE_DIR%" "%APP_DIR%" || goto :fail
    rem Las actualizaciones vienen de GitHub, no de la carpeta de desarrollo
    for /f "delims=" %%U in ('git -C "%SOURCE_DIR%" remote get-url origin') do git -C "%APP_DIR%" remote set-url origin "%%U"
)

python -m venv --clear "%VENV_DIR%" || goto :fail
"%VENV_DIR%\Scripts\python.exe" -m pip install -r "%APP_DIR%\requirements.txt" || goto :fail

rem --- Registro de asociacion con archivos .md ---
for %%K in ("HKCU\Software\Classes\Applications\MyMDHub.exe" "HKCU\Software\Classes\MyMDHub") do (
    reg add "%%~K\shell\open\command" /ve /d "\"%PYTHONW%\" \"%APP_DIR%\main.py\" \"%%1\"" /f >nul
    reg add "%%~K\DefaultIcon" /ve /d "%ICON%" /f >nul
)
reg add "HKCU\Software\Classes\.md\OpenWithProgids" /v "MyMDHub" /d "" /f >nul
reg add "HKCU\Software\Classes\MyMDHub" /ve /d "My MD Hub" /f >nul

rem --- Acceso directo en el Escritorio ---
powershell -NoProfile -Command "$s = (New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop') + '\My MD Hub.lnk'); $s.TargetPath = $env:PYTHONW; $s.Arguments = [char]34 + $env:APP_DIR + '\main.py' + [char]34; $s.IconLocation = $env:ICON; $s.Save()"

rem --- Refresca el cache de iconos del Explorador ---
ie4uinit.exe -show >nul 2>&1

echo.
echo Instalado correctamente en %INSTALL_DIR%
echo Clic derecho en un archivo .md -^> "Abrir con" -^> "My MD Hub"
echo.
pause
exit /b 0

:fail
echo.
echo [ERROR] La instalacion no se completo.
pause
exit /b 1
