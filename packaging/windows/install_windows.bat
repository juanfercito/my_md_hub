@echo off
setlocal

rem %~dp0 = carpeta donde vive este .bat (packaging\windows\)
rem Subimos dos niveles para llegar a la raíz del proyecto
set "PROJECT_ROOT=%~dp0..\.."
set "DIST_DIR=%PROJECT_ROOT%\dist\LocalMDHub"
set "INSTALL_DIR=%LOCALAPPDATA%\LocalMDHub"

if not exist "%DIST_DIR%\LocalMDHub.exe" (
    echo [ERROR] No se encontro "%DIST_DIR%\LocalMDHub.exe"
    echo         Corre primero pyinstaller desde la raiz del proyecto.
    pause
    exit /b 1
)

echo Instalando en %INSTALL_DIR% ...
mkdir "%INSTALL_DIR%" 2>nul
xcopy /E /I /Y "%DIST_DIR%" "%INSTALL_DIR%" >nul

rem Registra la app como manejador disponible para archivos .md
reg add "HKCU\Software\Classes\Applications\LocalMDHub.exe\shell\open\command" /ve /d "\"%INSTALL_DIR%\LocalMDHub.exe\" \"%%1\"" /f >nul
reg add "HKCU\Software\Classes\.md\OpenWithProgids" /v "LocalMDHub" /d "" /f >nul
reg add "HKCU\Software\Classes\LocalMDHub" /ve /d "Local MD Hub" /f >nul
reg add "HKCU\Software\Classes\LocalMDHub\shell\open\command" /ve /d "\"%INSTALL_DIR%\LocalMDHub.exe\" \"%%1\"" /f >nul

echo.
echo Instalado correctamente.
echo Clic derecho en un archivo .md -^> "Abrir con" -^> "Local MD Hub"
echo.
pause

endlocal