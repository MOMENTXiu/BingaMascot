//! 最小 Tauri 环境钩子复现:隐藏小窗 + 派生线程钩子 + 文件探针
//! 用法:taurihook.exe [delayMs]  (delayMs>0 时延迟安装钩子)
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
#![windows_subsystem = "windows"]

use windows::Win32::Foundation::{LPARAM, LRESULT, WPARAM};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::WindowsAndMessaging::{
    CallNextHookEx, GetMessageW, SetWindowsHookExW, KBDLLHOOKSTRUCT, LLKHF_INJECTED, MSG,
    WH_KEYBOARD_LL,
};

fn probe(msg: &str) {
    use std::io::Write;
    if let Ok(mut f) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open("E:/rea-clack/work/taurihook_probe.log")
    {
        let _ = writeln!(f, "{}", msg);
    }
}

unsafe extern "system" fn kb_proc(ncode: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    if ncode >= 0 {
        let kb = &*(lparam.0 as *const KBDLLHOOKSTRUCT);
        probe(&format!(
            "[tauri-kb] vk={:#x} flags={:#x} injected={}",
            kb.vkCode,
            kb.flags.0,
            (kb.flags.0 & LLKHF_INJECTED.0) != 0
        ));
    }
    CallNextHookEx(None, ncode, wparam, lparam)
}

fn main() {
    let delay_ms: u64 = std::env::args()
        .nth(1)
        .and_then(|a| a.parse().ok())
        .unwrap_or(0);
    probe(&format!("main start, delay={delay_ms}"));
    let app = tauri::Builder::default()
        .setup(move |app| {
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                if delay_ms > 0 {
                    probe(&format!("sleeping {delay_ms}ms before install"));
                    std::thread::sleep(std::time::Duration::from_millis(delay_ms));
                }
                unsafe {
                    probe("installing...");
                    let hmod = GetModuleHandleW(windows::core::PCWSTR::null()).expect("gmh");
                    let hinst = windows::Win32::Foundation::HINSTANCE(hmod.0);
                    let hook = SetWindowsHookExW(WH_KEYBOARD_LL, Some(kb_proc), Some(hinst), 0)
                        .expect("SetWindowsHookExW failed");
                    probe(&format!("installed {:?}", hook));
                    let mut msg = MSG::default();
                    loop {
                        let pumped = GetMessageW(&mut msg, None, 0, 0).as_bool();
                        if !pumped {
                            probe("loop exit");
                            break;
                        }
                    }
                }
            });
            // 最小隐藏窗口(避免 0 窗口边界情况)
            tauri::WebviewWindowBuilder::new(
                &handle,
                "probe",
                tauri::WebviewUrl::External("http://localhost:9/.inline".parse().unwrap()),
            )
            .visible(false)
            .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("run failed");
    let _ = app;
}
