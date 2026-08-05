@echo off
setlocal

set "PROJECT_ROOT=%~dp0..\.."
set "DIST_DIR=%PROJECT_ROOT%\dist\MyMDHub"
set "INSTALL_DIR=%LOCALAPPDATA%\MyMDHub"

if not exist "%DIST_DIR%\MyMDHub.exe" (
    echo [ERROR] No se encontro "%DIST_DIR%\MyMDHub.exe"
    echo         Corre primero pyinstaller desde la raiz del proyecto.
    pause
    exit /b 1
)

echo Instalando en %INSTALL_DIR% ...
mkdir "%INSTALL_DIR%" 2>nul
xcopy /E /I /Y "%DIST_DIR%" "%INSTALL_DIR%" >nul

rem --- Registro de asociacion con archivos .md ---
reg add "HKCU\Software\Classes\Applications\MyMDHub.exe\shell\open\command" /ve /d "\"%INSTALL_DIR%\MyMDHub.exe\" \"%%1\"" /f >nul
reg add "HKCU\Software\Classes\.md\OpenWithProgids" /v "MyMDHub" /d "" /f >nul
reg add "HKCU\Software\Classes\MyMDHub" /ve /d "My MD Hub" /f >nul
reg add "HKCU\Software\Classes\MyMDHub\shell\open\command" /ve /d "\"%INSTALL_DIR%\MyMDHub.exe\" \"%%1\"" /f >nul

rem --- Acceso directo en el Escritorio (equivalente al de Linux) ---
powershell -NoProfile -Command ^
    "$s = (New-Object -ComObject WScript.Shell).CreateShortcut(\"$env:USERPROFILE\Desktop\My MD Hub.lnk\"); $s.TargetPath = '%INSTALL_DIR%\MyMDHub.exe'; $s.IconLocation = '%INSTALL_DIR%\MyMDHub.exe'; $s.Save()"

rem --- Refresca el cache de iconos del Explorador ---
ie4uinit.exe -show >nul 2>&1

echo.
echo Instalado correctamente.
echo Clic derecho en un archivo .md -^> "Abrir con" -^> "My MD Hub"
echo.
pause

endlocal