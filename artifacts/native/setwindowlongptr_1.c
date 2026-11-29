
undefined8 FUN_14002c552(undefined8 *param_1,longlong param_2,void *param_3)

{
  code *pcVar1;
  longlong lVar2;
  WNDPROC pWVar3;
  WNDPROC _Src;
  char cVar4;
  DWORD DVar5;
  undefined4 uVar6;
  HANDLE pvVar7;
  void *_Dst;
  HMODULE hInstance;
  HWND pHVar8;
  longlong lVar9;
  undefined8 *puVar10;
  undefined4 *puVar11;
  longlong lVar12;
  undefined8 uVar13;
  uint uVar14;
  undefined8 uVar15;
  longlong *plVar16;
  ulonglong uVar17;
  int iVar18;
  WNDPROC pWVar19;
  longlong lVar20;
  WNDPROC local_290;
  undefined1 local_288;
  undefined7 uStack_287;
  WNDPROC local_280;
  longlong local_278;
  longlong *local_270;
  longlong local_268;
  DWORD local_25c;
  undefined8 local_258;
  LPCWSTR local_250;
  undefined8 local_240;
  LPCWSTR local_238;
  undefined8 *local_228;
  WNDPROC local_220;
  ulonglong local_218;
  HMODULE local_210;
  HICON local_208;
  HCURSOR pHStack_200;
  HBRUSH local_1f8;
  LPCWSTR pWStack_1f0;
  LPCWSTR local_1e8;
  HICON local_1e0;
  undefined8 local_1d8;
  undefined8 local_1d0;
  undefined8 local_1c0;
  LPCWSTR local_1b8;
  longlong local_1a8;
  longlong *local_1a0;
  undefined8 local_198;
  longlong *local_190;
  longlong local_110;
  undefined1 local_108 [200];
  
  local_110 = param_2;
  memcpy(local_108,param_3,0xb0);
  uVar13 = *param_1;
  uVar15 = param_1[1];
  local_278 = *(longlong *)(param_2 + 0x88);
  FUN_140005a00(&local_1d8,*(undefined8 *)(local_278 + 0xf68),*(undefined8 *)(local_278 + 0xf70));
  local_220 = (WNDPROC)&DAT_140006c29;
  local_228 = &local_1d8;
  FUN_140005640(&local_1a8,&DAT_1403f2350,(WNDCLASSEXW *)&local_228);
  FUN_14002cc97(&local_258,&local_1a8);
  local_220 = (WNDPROC)&DAT_140006c29;
  local_228 = &local_1d8;
  FUN_140005640(&local_1a8,&DAT_1403f2357,(WNDCLASSEXW *)&local_228);
  FUN_14002cc97(&local_240,&local_1a8);
  local_220 = (WNDPROC)&DAT_140006c29;
  local_228 = &local_1d8;
  FUN_140005640(&local_1a8,&DAT_1403f235e,(WNDCLASSEXW *)&local_228);
  FUN_14002cc97(&local_1c0,&local_1a8);
  pvVar7 = CreateMutexW((LPSECURITY_ATTRIBUTES)0x0,1,local_1b8);
  DVar5 = GetLastError();
  if (DVar5 != 0xb7) {
    FUN_14002cce6(&local_1a8,param_2);
    _Dst = (void *)FUN_1402c74e0(0,0xa8);
    if (_Dst == (void *)0x0) {
      uVar13 = 8;
      uVar15 = 0xa8;
    }
    else {
      memcpy(_Dst,&local_1a8,0x98);
      *(undefined8 *)((longlong)_Dst + 0x98) = uVar13;
      *(undefined8 *)((longlong)_Dst + 0xa0) = uVar15;
      local_210 = GetModuleHandleW((LPCWSTR)0x0);
      local_228 = (undefined8 *)&DAT_00000050;
      local_220 = FUN_14002d4eb;
      local_218 = 0;
      local_208 = (HICON)0x0;
      pHStack_200 = (HCURSOR)0x0;
      local_1f8 = (HBRUSH)0x0;
      pWStack_1f0 = (LPCWSTR)0x0;
      local_1e8 = local_250;
      local_1e0 = (HICON)0x0;
      RegisterClassExW((WNDCLASSEXW *)&local_228);
      hInstance = GetModuleHandleW((LPCWSTR)0x0);
      pHVar8 = CreateWindowExW(0x80800a0,local_250,local_238,0,0,0,0,0,(HWND)0x0,(HMENU)0x0,
                               hInstance,_Dst);
      uVar14 = 0xfffffff0;
      SetWindowLongPtrW(pHVar8,-0x10,0x90000000);
      lVar12 = local_278;
      lVar9 = FUN_14002b81e(*(undefined8 *)(local_278 + 0x14e0));
      puVar10 = (undefined8 *)FUN_1402c74e0(0,0x20);
      if (puVar10 != (undefined8 *)0x0) {
        *puVar10 = 1;
        puVar10[1] = 1;
        puVar10[2] = pvVar7;
        puVar10[3] = pHVar8;
        uVar6 = FUN_14033e1d0(lVar9 + 8,puVar10,&PTR_FUN_1403e82e0);
        FUN_14024ca22(lVar9,uVar14 & 0xffffff01);
        FUN_140293273((WNDCLASSEXW *)&local_228,*(longlong *)(lVar12 + 0x14b8) + 0x10);
        pWVar19 = local_220;
        if ((UINT)local_228 == 1) {
          local_290 = local_220;
          local_288 = (undefined1)local_218;
          FUN_1401b2660("called `Result::unwrap()` on an `Err` value",0x2b,&local_290,
                        &PTR_LAB_140474ce0,&PTR_s__tmp_mossling_toolchain_cargo_re_1403e7e50);
                    /* WARNING: Does not return */
          pcVar1 = (code *)invalidInstructionException();
          (*pcVar1)();
        }
        uVar17 = CONCAT71((int7)((ulonglong)lVar9 >> 8),(undefined1)local_218);
        pcVar1 = local_220 + 8;
        cVar4 = FUN_14002b883(pcVar1,&DAT_1403e8060);
        if (cVar4 == '\0') {
          puVar11 = (undefined4 *)FUN_1402c74e0(0,4);
          if (puVar11 == (undefined4 *)0x0) {
            uVar13 = 4;
            uVar15 = 4;
            goto LAB_14002c9a9;
          }
          *puVar11 = uVar6;
          puVar10 = &DAT_1403e8060;
          lVar12 = FUN_14002b92c(pcVar1,&DAT_1403e8060,puVar11,&DAT_1403e7ec8);
          if (lVar12 != 0) {
            if ((code *)*puVar10 != (code *)0x0) {
              (*(code *)*puVar10)(lVar12);
            }
            if (puVar10[1] != 0) {
              FUN_140002581(lVar12,puVar10[2]);
            }
          }
        }
        FUN_14024ca22(pWVar19,uVar17 & 0xffffffff);
        FUN_1401c2569(local_1c0,local_1b8,2,2);
        FUN_1401c2569(local_240,local_238,2,2);
        FUN_1401c2569(local_258,local_250,2,2);
        FUN_140257206(local_1d8,local_1d0,1,1);
        FUN_14002d3a5(local_108);
        return 0;
      }
      uVar13 = 8;
      uVar15 = 0x20;
    }
LAB_14002c9a9:
    FUN_1400028a3(uVar13,uVar15);
                    /* WARNING: Does not return */
    pcVar1 = (code *)invalidInstructionException();
    (*pcVar1)();
  }
  iVar18 = 0x28;
  do {
    pHVar8 = FindWindowW(local_250,local_238);
    if (pHVar8 != (HWND)0x0) {
      local_25c = 0;
      GetWindowThreadProcessId(pHVar8,&local_25c);
      if (local_25c != 0) {
        AllowSetForegroundWindow(local_25c);
      }
      FUN_1402c9790(&local_1a8);
      if (local_1a8 == -1) {
        FUN_14002ce68(0xffffffffffffffff,local_1a0);
        local_198 = 0;
        plVar16 = (longlong *)0x1;
        local_1a8 = 0;
      }
      else {
        plVar16 = local_1a0;
      }
      FUN_140004e20(&local_1a8,plVar16,local_198);
      FUN_1402b79f6(&local_290,&local_1a8);
      FUN_140257206(local_1a8,plVar16,1,1);
      FUN_1402f8ff0(&local_1a8);
      local_270 = local_190;
      if (local_1a0 != local_190) goto LAB_14002cab6;
      goto LAB_14002cc10;
    }
    FUN_1402fab10(0,25000000);
    iVar18 = iVar18 + -1;
  } while (iVar18 != 0);
  goto LAB_14002cc81;
LAB_14002cab6:
  do {
    pWVar19 = local_280;
    plVar16 = local_1a0 + 4;
    lVar12 = *local_1a0;
    if (lVar12 == -1) break;
    lVar9 = local_1a0[1];
    lVar2 = local_1a0[2];
    if (local_290 == local_280) {
      FUN_1401d7628(&local_290,local_280,1,1,1);
    }
    pWVar3 = local_290;
    lVar20 = CONCAT71(uStack_287,local_288);
    pWVar19[lVar20] = (WNDPROC)0x0;
    pWVar19 = pWVar19 + 1;
    local_280 = pWVar19;
    local_268 = lVar9;
    FUN_140004e20((WNDCLASSEXW *)&local_228,lVar9,lVar2);
    uVar17 = local_218;
    _Src = local_220;
    if ((ulonglong)((longlong)pWVar3 - (longlong)pWVar19) < local_218) {
      FUN_1401d7628(&local_290,pWVar19,local_218,1,1);
      lVar20 = CONCAT71(uStack_287,local_288);
      pWVar19 = local_280;
LAB_14002cb32:
      memcpy(pWVar19 + lVar20,_Src,uVar17);
    }
    else if (local_218 != 0) goto LAB_14002cb32;
    local_280 = pWVar19 + uVar17;
    if (local_228 != (undefined8 *)0xffffffffffffffff) {
      FUN_140257206(local_228,_Src,1,1);
    }
    FUN_140257206(lVar12,local_268,1,1);
    local_1a0 = plVar16;
  } while (plVar16 != local_270);
  local_1a0 = plVar16;
LAB_14002cc10:
  FUN_14034be99(&local_1a8);
  local_1a8 = 0x607;
  local_1a0 = (longlong *)CONCAT44(local_1a0._4_4_,local_280._0_4_);
  SendMessageTimeoutW(pHVar8,0x4a,0,(LPARAM)&local_1a8,0,10000,(PDWORD_PTR)0x0);
  FUN_140257206(local_290,CONCAT71(uStack_287,local_288),1,1);
LAB_14002cc81:
  FUN_14002ce9a(local_278);
  FUN_1402ee6d0(0);
                    /* WARNING: Does not return */
  pcVar1 = (code *)invalidInstructionException();
  (*pcVar1)();
}

