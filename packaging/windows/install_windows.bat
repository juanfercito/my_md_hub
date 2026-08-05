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

reg add "HKCU\Software\Classes\Applications\MyMDHub.exe\shell\open\command" /ve /d "\"%INSTALL_DIR%\MyMDHub.exe\" \"%%1\"" /f >nul
reg add "HKCU\Software\Classes\.md\OpenWithProgids" /v "MyMDHub" /d "" /f >nul
reg add "HKCU\Software\Classes\MyMDHub" /ve /d "My MD Hub" /f >nul
reg add "HKCU\Software\Classes\MyMDHub\shell\open\command" /ve /d "\"%INSTALL_DIR%\MyMDHub.exe\" \"%%1\"" /f >nul

echo.
echo Instalado correctamente.
echo Clic derecho en un archivo .md -^> "Abrir con" -^> "My MD Hub"
echo.
pause

endlocal