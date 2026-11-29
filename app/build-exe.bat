@echo off
rem ==== REA Clack Pet: build exe + nsis installer (works in PowerShell / cmd / double-click) ====
set "PATH=E:\rea-clack\work\node24\node-v24.22.3-win-x64;E:\rea-clack\work\rust\cargo\bin;%PATH%"
set "RUSTUP_HOME=E:\rea-clack\work\rust\rustup"
set "CARGO_HOME=E:\rea-clack\work\rust\cargo"
set "RUSTUP_DIST_SERVER=https://rsproxy.cn"
set "RUSTUP_UPDATE_ROOT=https://rsproxy.cn/rustup/rustup"
set "CARGO_REGISTRIES_CRATES_IO_PROTOCOL=sparse"
cd /d E:\rea-clack\app

echo [1/3] npm install ...
call npm install
if errorlevel 1 goto :err

echo [2/3] tauri build = vite + cargo release + nsis ...
call npm run tauri build
if errorlevel 1 goto :err

echo.
echo ================ BUILD OK ================
echo   exe:     E:\rea-clack\app\src-tauri\target\release\rea-clack-pet.exe
echo   setup:   E:\rea-clack\app\src-tauri\target\release\bundle\nsis\REA Clack Pet_0.1.0_x64-setup.exe
echo ==========================================
if not defined REA_NOPAUSE pause
exit /b 0

:err
echo.
echo [ERROR] build failed - copy the messages above to ZCode
if not defined REA_NOPAUSE pause
exit /b 1
