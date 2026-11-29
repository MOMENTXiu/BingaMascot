
void FUN_1403027b4(HWND param_1,char param_2)

{
  BOOL BVar1;
  RAWINPUTDEVICE local_20;
  undefined4 local_10;
  DWORD local_c;
  HWND local_8;
  
  if (param_2 == '\0') {
    local_20.dwFlags = 1;
    param_1 = (HWND)0x0;
  }
  else {
    local_20.dwFlags = 0x2000;
    if (param_2 != '\x01') {
      local_20.dwFlags = 0x2100;
    }
  }
  local_20.usUsagePage = 1;
  local_20.usUsage = 2;
  local_10 = 0x60001;
  local_20.hwndTarget = param_1;
  local_c = local_20.dwFlags;
  local_8 = param_1;
  BVar1 = RegisterRawInputDevices(&local_20,2,0x10);
  if (BVar1 == 0) {
    GetLastError();
  }
  return;
}

