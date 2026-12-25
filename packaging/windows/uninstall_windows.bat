@echo off
rem Quita la instalacion de My MD Hub. No toca la carpeta del proyecto ni tus documentos.
setlocal

if not defined LOCALAPPDATA exit /b 1
for %%I in ("%~dp0..\..") do set "SOURCE_DIR=%%~fI"
set "INSTALL_DIR=%LOCALAPPDATA%\MyMDHub"

powershell -NoProfile -Command "if (($env:SOURCE_DIR + '\').StartsWith($env:INSTALL_DIR + '\', 'OrdinalIgnoreCase')) { exit 1 }"
if errorlevel 1 (
    echo [ERROR] Ejecuta este archivo desde la carpeta del proyecto, no desde la instalacion.
    pause
    exit /b 1
)

echo Se borrara la carpeta %INSTALL_DIR%, sus accesos directos y el registro de la app.
echo Cierra My MD Hub antes de continuar.
set "ANSWER="
set /p "ANSWER=Escribe SI para continuar: "
if /i not "%ANSWER%"=="SI" exit /b 0

if exist "%INSTALL_DIR%" rmdir /s /q "%INSTALL_DIR%"
powershell -NoProfile -Command "foreach ($d in 'Desktop','Programs') { Remove-Item -LiteralPath ([Environment]::GetFolderPath($d) + '\My MD Hub.lnk') -ErrorAction SilentlyContinue }"
reg delete "HKCU\Software\Classes\Applications\MyMDHub.exe" /f >nul 2>&1
reg delete "HKCU\Software\Classes\MyMDHub" /f >nul 2>&1
reg delete "HKCU\Software\MyMDHub" /f >nul 2>&1
reg delete "HKCU\Software\RegisteredApplications" /v "MyMDHub" /f >nul 2>&1
for %%E in (.md .markdown .mdown .mkd) do reg delete "HKCU\Software\Classes\%%E\OpenWithProgids" /v "MyMDHub" /f >nul 2>&1
ie4uinit.exe -show >nul 2>&1

if exist "%INSTALL_DIR%" (
    echo [AVISO] Quedaron archivos en uso en %INSTALL_DIR%. Reinicia y vuelve a ejecutar.
) else (
    echo Desinstalado.
)
pause
endlocal
