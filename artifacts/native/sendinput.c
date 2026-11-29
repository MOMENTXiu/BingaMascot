
void FUN_140308851(HWND param_1)

{
  BOOL BVar1;
  UINT UVar2;
  tagINPUT local_58;
  undefined8 uStack_30;
  undefined2 local_28;
  undefined2 uStack_26;
  undefined4 uStack_24;
  undefined8 uStack_20;
  undefined8 local_18;
  undefined8 uStack_10;
  
  BVar1 = SetForegroundWindow(param_1);
  if (BVar1 == 0) {
    UVar2 = MapVirtualKeyW(0x12,0);
    local_58.field1_0x8.mi.dwExtraInfo = 0;
    uStack_20 = 0;
    local_18 = 0;
    uStack_10 = 0;
    local_58.field1_0x8._8_8_ = 0;
    local_58.field1_0x8.ki.dwExtraInfo = 0;
    local_58.type = 1;
    local_58._4_4_ = 0;
    local_58.field1_0x8.ki.wScan = (short)UVar2;
    local_58.field1_0x8.ki.wVk = 0xa4;
    local_58.field1_0x8.mi.dy = 1;
    uStack_30 = 1;
    _local_28 = CONCAT44(3,CONCAT22((short)UVar2,0xa4));
    SendInput(2,&local_58,0x28);
    SetForegroundWindow(param_1);
  }
  return;
}

