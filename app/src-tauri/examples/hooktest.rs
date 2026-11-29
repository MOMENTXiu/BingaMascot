//! 二分测试:钩子安装在派生线程(hook thread)而非主线程
#![windows_subsystem = "console"]

use windows::Win32::Foundation::{LPARAM, LRESULT, WPARAM};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::WindowsAndMessaging::{
    CallNextHookEx, GetMessageW, SetWindowsHookExW, UnhookWindowsHookEx, KBDLLHOOKSTRUCT,
    LLKHF_INJECTED, MSG, WH_KEYBOARD_LL,
};

static COUNT: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);

unsafe extern "system" fn kb_proc(ncode: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    if ncode >= 0 {
        let kb = &*(lparam.0 as *const KBDLLHOOKSTRUCT);
        let n = COUNT.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        println!(
            "[spawned-thread hit #{n}] vk={:#x} scan={} flags={:#x} injected={}",
            kb.vkCode,
            kb.scanCode,
            kb.flags.0,
            (kb.flags.0 & LLKHF_INJECTED.0) != 0
        );
    }
    CallNextHookEx(None, ncode, wparam, lparam)
}

fn main() {
    println!("main starting; spawning hook thread...");
    let (tx, rx) = std::sync::mpsc::channel();
    let h = std::thread::spawn(move || {
        println!("hook thread entered");
        unsafe {
            let hmod = GetModuleHandleW(windows::core::PCWSTR::null()).expect("GetModuleHandleW");
            let hinst = windows::Win32::Foundation::HINSTANCE(hmod.0);
            let hook = SetWindowsHookExW(WH_KEYBOARD_LL, Some(kb_proc), Some(hinst), 0)
                .expect("SetWindowsHookExW failed");
            println!("hook installed on spawned thread: {:?}", hook);
            tx.send(()).ok();
            let mut msg = MSG::default();
            let deadline = std::time::Instant::now() + std::time::Duration::from_secs(20);
            loop {
                if std::time::Instant::now() >= deadline {
                    println!("deadline reached, unhooking");
                    let _ = UnhookWindowsHookEx(hook);
                    std::process::exit(0);
                }
                // 二分:GetMessageW 阻塞式(与应用相同)
                let pumped = GetMessageW(&mut msg, None, 0, 0).as_bool();
                if !pumped {
                    println!("GetMessageW returned false, exit");
                    break;
                }
            }
        }
    });
    rx.recv().ok();
    println!("hook thread ready; waiting for events (20s window)...");
    h.join().ok();
    println!(
        "done, total callback hits: {}",
        COUNT.load(std::sync::atomic::Ordering::Relaxed)
    );
}
