@echo off
rem ==== REA Clack Pet: dev mode (Ctrl+C to stop) ====
set "PATH=E:\rea-clack\work\node24\node-v24.22.3-win-x64;E:\rea-clack\work\rust\cargo\bin;%PATH%"
set "RUSTUP_HOME=E:\rea-clack\work\rust\rustup"
set "CARGO_HOME=E:\rea-clack\work\rust\cargo"
set "RUSTUP_DIST_SERVER=https://rsproxy.cn"
set "RUSTUP_UPDATE_ROOT=https://rsproxy.cn/rustup/rustup"
set "CARGO_REGISTRIES_CRATES_IO_PROTOCOL=sparse"
cd /d E:\rea-clack\app

echo dev mode starting (Ctrl+C to stop) ...
call npm run tauri dev
if not defined REA_NOPAUSE pause
