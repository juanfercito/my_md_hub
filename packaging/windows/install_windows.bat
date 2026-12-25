@echo off
rem Instala My MD Hub como copia del repositorio, para poder actualizarlo desde la app.
setlocal

for %%I in ("%~dp0..\..") do set "SOURCE_DIR=%%~fI"
set "INSTALL_DIR=%LOCALAPPDATA%\MyMDHub"
set "APP_DIR=%INSTALL_DIR%\app"
set "VENV_DIR=%INSTALL_DIR%\venv"
set "LAUNCHER=%INSTALL_DIR%\MyMDHub.exe"
set "BUILD_DIR=%TEMP%\mymdhub-build"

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

rem --- Ejecutable propio (Windows no ofrece pythonw.exe en "Abrir con") ---
"%VENV_DIR%\Scripts\python.exe" -m PyInstaller --noconfirm --onefile --windowed --name MyMDHub ^
    --icon "%APP_DIR%\assets\icon.ico" --distpath "%INSTALL_DIR%" ^
    --workpath "%BUILD_DIR%" --specpath "%BUILD_DIR%" "%APP_DIR%\packaging\windows\launcher.py" || goto :fail
if not exist "%LAUNCHER%" goto :fail
rmdir /s /q "%BUILD_DIR%" 2>nul
rem Restos de la instalacion antigua compilada
if exist "%INSTALL_DIR%\_internal" rmdir /s /q "%INSTALL_DIR%\_internal"

rem --- Registro de asociacion con archivos Markdown ---
for %%K in ("HKCU\Software\Classes\Applications\MyMDHub.exe" "HKCU\Software\Classes\MyMDHub") do (
    reg add "%%~K\shell\open\command" /ve /d "\"%LAUNCHER%\" \"%%1\"" /f >nul
    reg add "%%~K\DefaultIcon" /ve /d "%LAUNCHER%,0" /f >nul
)
reg add "HKCU\Software\Classes\Applications\MyMDHub.exe" /v "FriendlyAppName" /d "My MD Hub" /f >nul
reg add "HKCU\Software\Classes\MyMDHub" /ve /d "Documento Markdown" /f >nul
reg add "HKCU\Software\MyMDHub\Capabilities" /v "ApplicationName" /d "My MD Hub" /f >nul
reg add "HKCU\Software\MyMDHub\Capabilities" /v "ApplicationDescription" /d "Visor y editor de archivos Markdown" /f >nul
for %%E in (.md .markdown .mdown .mkd) do (
    reg add "HKCU\Software\Classes\%%E\OpenWithProgids" /v "MyMDHub" /d "" /f >nul
    reg add "HKCU\Software\Classes\Applications\MyMDHub.exe\SupportedTypes" /v "%%E" /d "" /f >nul
    reg add "HKCU\Software\MyMDHub\Capabilities\FileAssociations" /v "%%E" /d "MyMDHub" /f >nul
)
reg add "HKCU\Software\RegisteredApplications" /v "MyMDHub" /d "Software\MyMDHub\Capabilities" /f >nul

rem --- Accesos directos en el Escritorio y el menu Inicio ---
powershell -NoProfile -Command "$w = New-Object -ComObject WScript.Shell; foreach ($d in 'Desktop','Programs') { $s = $w.CreateShortcut([Environment]::GetFolderPath($d) + '\My MD Hub.lnk'); $s.TargetPath = $env:LAUNCHER; $s.Save() }"

rem --- Refresca el cache de iconos del Explorador ---
ie4uinit.exe -show >nul 2>&1

echo.
echo Instalado correctamente en %INSTALL_DIR%
echo Para abrir con doble clic: clic derecho en un .md -^> "Abrir con" -^>
echo "Elegir otra aplicacion" -^> My MD Hub -^> "Siempre"
echo.
pause
exit /b 0

:fail
echo.
echo [ERROR] La instalacion no se completo.
pause
exit /b 1
