@echo off
setlocal enabledelayedexpansion

title SAMSUNG EDL FLASH TOOL v4.2 - One-Click EXE Builder
cd /d "%~dp0"

echo ================================================================
echo   SAMSUNG EDL FLASH TOOL v4.2 - PyInstaller Windows Build
echo ================================================================
echo.

:: 1. Verify Python is available
where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    echo         Install Python 3.11+ from https://www.python.org/downloads/
    echo         and check "Add Python to PATH" during setup.
    pause
    exit /b 1
)

:: 2. Create a clean virtual environment (.venv)
if exist ".venv" (
    echo [INFO] Removing previous .venv for a clean build...
    rmdir /s /q ".venv"
)
echo [1/4] Creating virtual environment (.venv)...
python -m venv ".venv"
if errorlevel 1 goto :error

call ".venv\Scripts\activate.bat"
if errorlevel 1 goto :error

:: 3. Install requirements.txt and PyInstaller
echo [2/4] Upgrading pip and installing dependencies...
python -m pip install --upgrade pip
if errorlevel 1 goto :error

python -m pip install -r "requirements.txt" pyinstaller
if errorlevel 1 goto :error

:: 4. Run PyInstaller using SamsungEDLFlashTool.spec
echo [3/4] Building dist\SamsungEDLFlashTool.exe with PyInstaller...
if exist "build" rmdir /s /q "build"
if exist "dist" rmdir /s /q "dist"

pyinstaller --noconfirm --clean "SamsungEDLFlashTool.spec"
if errorlevel 1 goto :error

:: 5. Verify output and open dist folder
if not exist "dist\SamsungEDLFlashTool.exe" (
    echo [ERROR] Expected output dist\SamsungEDLFlashTool.exe was not created.
    goto :error
)

echo.
echo [4/4] SUCCESS! Built: %CD%\dist\SamsungEDLFlashTool.exe
echo Opening dist folder...
explorer "%CD%\dist"
echo.
pause
exit /b 0

:error
echo.
echo [FAILED] Build exited with an error. Check the log output above.
pause
exit /b 1
