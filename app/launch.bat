@echo off
rem ==== REA Clack Pet: launch the release exe ====
set "EXE=E:\rea-clack\app\src-tauri\target\release\rea-clack-pet.exe"
if not exist "%EXE%" (
    echo [ERROR] exe not found - run build-exe.bat first
    pause
    exit /b 1
)
start "" "%EXE%"
