
LRESULT FUN_1403279ae(HWND param_1,HWND__ param_2,_func_6742 *param_3,_func_6743 *param_4)

{
  HRGN pHVar1;
  HWND__ *pHVar2;
  char cVar3;
  char cVar4;
  undefined2 uVar5;
  longlong *plVar6;
  IErrorInfoVtbl *pIVar7;
  _func_6742 *p_Var8;
  _func_6743 *p_Var9;
  ulonglong uVar10;
  undefined8 uVar11;
  code *pcVar12;
  longlong lVar13;
  UINT UVar14;
  HWND *ppHVar15;
  undefined1 uVar16;
  SHORT SVar17;
  HRESULT HVar18;
  int iVar19;
  BOOL BVar20;
  undefined4 uVar21;
  HRGN pHVar22;
  LRESULT LVar23;
  HWND__ *pHVar24;
  longlong *plVar25;
  undefined8 *puVar26;
  IErrorInfo *pIVar27;
  void *_Dst;
  longlong lVar28;
  HANDLE hHeap;
  ulonglong uVar29;
  longlong lVar30;
  char *pcVar31;
  undefined8 uVar32;
  HWND hWnd;
  IErrorInfo *pIVar33;
  int iVar34;
  uint uVar35;
  HRGN pHVar36;
  IErrorInfo *pIVar37;
  int *piVar38;
  byte bVar39;
  undefined2 uVar40;
  longlong *plVar41;
  undefined4 *puVar42;
  undefined **ppuVar43;
  undefined8 uVar44;
  byte bVar45;
  bool bVar46;
  undefined2 uVar47;
  undefined8 uVar48;
  LPDROPTARGET local_570;
  HRGN local_568;
  undefined8 local_560;
  LRESULT local_558;
  IErrorInfo *local_550;
  int iStack_548;
  undefined4 uStack_544;
  HWND local_540;
  IErrorInfo *local_538;
  longlong local_530;
  HWND__ local_524;
  _func_6742 *local_520;
  ulonglong local_518;
  HWND local_510;
  int local_504;
  undefined8 local_500;
  undefined8 local_4f8;
  longlong local_4f0;
  undefined1 local_4e8 [8];
  _func_6743 *local_4e0;
  undefined1 local_4d8 [8];
  undefined8 local_4d0;
  undefined8 local_4c8;
  HWND *local_4c0;
  HWND local_4b8;
  IErrorInfoVtbl *local_4b0;
  IErrorInfoVtbl *local_4a8;
  undefined1 local_4a0;
  undefined8 local_498;
  undefined1 local_478;
  undefined8 local_470;
  undefined1 local_468;
  HWND local_460;
  byte local_436;
  byte local_435;
  byte local_434;
  byte local_433;
  undefined1 local_420;
  undefined8 local_418;
  undefined8 local_410;
  undefined8 local_408;
  undefined4 local_400;
  LPDROPTARGET local_3f8;
  undefined4 local_3f0;
  undefined1 local_3ec;
  IErrorInfo local_3d8;
  int iStack_3d0;
  int iStack_3cc;
  ulonglong local_3c8;
  undefined8 local_3b8;
  undefined8 uStack_3b0;
  uint local_3a8;
  int iStack_3a4;
  DWORD DStack_3a0;
  int iStack_39c;
  undefined4 local_398;
  undefined4 uStack_394;
  undefined4 uStack_390;
  undefined4 uStack_38c;
  undefined1 local_388 [16];
  HWND local_378;
  uint local_370;
  int iStack_36c;
  DWORD DStack_368;
  int iStack_364;
  undefined8 local_360;
  undefined8 local_358;
  IErrorInfo *local_350;
  IErrorInfo *local_348;
  HWND local_340;
  undefined4 local_338;
  undefined4 uStack_334;
  int iStack_330;
  int iStack_32c;
  ulonglong local_328;
  undefined8 local_320;
  undefined2 local_318;
  undefined2 local_316;
  int local_314;
  int local_2a0;
  undefined4 uStack_29c;
  int local_298;
  longlong local_228;
  int local_220;
  undefined1 local_1ac [44];
  undefined4 local_180;
  undefined4 uStack_17c;
  undefined4 uStack_178;
  undefined4 uStack_174;
  undefined4 local_170;
  undefined4 uStack_16c;
  undefined4 uStack_168;
  undefined4 uStack_164;
  undefined4 local_160;
  undefined4 uStack_15c;
  undefined4 uStack_158;
  undefined4 uStack_154;
  undefined4 local_150;
  undefined4 uStack_14c;
  undefined4 uStack_148;
  undefined4 uStack_144;
  IErrorInfo local_140 [12];
  undefined1 local_e0;
  
  pHVar22 = (HRGN)GetWindowLongPtrW(param_1,-0x15);
  if (pHVar22 == (HRGN)0x0) {
    if (param_2.unused == 1) {
      return -1;
    }
    if (param_2.unused != 0x81) {
LAB_140327fbd:
      LVar23 = DefWindowProcW(param_1,param_2.unused,(WPARAM)param_3,(LPARAM)param_4);
      return LVar23;
    }
    lVar30 = *(longlong *)param_4;
    plVar25 = *(longlong **)(lVar30 + 0x1e8);
    plVar41 = (longlong *)plVar25[1];
    *plVar41 = *plVar41 + 1;
    if (*plVar41 == 0) goto LAB_140329305;
    lVar28 = plVar41[0xe];
    plVar41[0xe] = 0;
    if (lVar28 != 0) {
      plVar41[0xe] = lVar28;
      plVar41[0xf] = plVar41[0xf];
LAB_140328559:
      *plVar41 = *plVar41 + -1;
      if (*plVar41 == 0) {
        FUN_14032976c(plVar41);
        return -1;
      }
      return -1;
    }
    iVar19 = GetSystemMetrics(0x5e);
    if (((char)iVar19 < '\0') && (BVar20 = RegisterTouchWindow(param_1,2), BVar20 == 0)) {
      GetLastError();
    }
    uVar21 = FUN_14030819a(param_1);
    local_538 = (IErrorInfo *)CONCAT44(local_538._4_4_,uVar21);
    cVar3 = *(char *)(lVar30 + 0x1e3);
    lVar28 = *plVar25;
    LOCK();
    bVar46 = *(char *)(lVar28 + 0x10) == '\0';
    if (bVar46) {
      *(char *)(lVar28 + 0x10) = '\x01';
    }
    UNLOCK();
    local_530 = lVar30;
    if (!bVar46) {
      FUN_14020984d(lVar28 + 0x10);
    }
    cVar4 = cVar3;
    if (cVar3 == '\x02') {
      cVar4 = *(char *)(lVar28 + 0x11);
    }
    local_520 = param_3;
    uVar16 = FUN_1403088d3(param_1,cVar4,0);
    LOCK();
    bVar46 = *(char *)(lVar28 + 0x10) == '\x01';
    if (bVar46) {
      *(char *)(lVar28 + 0x10) = '\0';
    }
    UNLOCK();
    if (!bVar46) {
      FUN_140209596(lVar28 + 0x10);
    }
    local_518 = (ulonglong)*(uint *)(local_530 + 0x1de);
    bVar39 = *(byte *)(local_530 + 0x1e2);
    plVar6 = *(longlong **)(local_530 + 0x1c8);
    if (plVar6 != (longlong *)0x0) {
      LOCK();
      lVar30 = *plVar6;
      *plVar6 = *plVar6 + 1;
      UNLOCK();
      if (*plVar6 == 0 || SCARRY8(lVar30,1) != *plVar6 < 0) goto LAB_140329305;
    }
    local_180 = *(undefined4 *)(local_530 + 0x170);
    uStack_17c = *(undefined4 *)(local_530 + 0x174);
    uStack_178 = *(undefined4 *)(local_530 + 0x178);
    uStack_174 = *(undefined4 *)(local_530 + 0x17c);
    local_170 = *(undefined4 *)(local_530 + 0x180);
    uStack_16c = *(undefined4 *)(local_530 + 0x184);
    uStack_168 = *(undefined4 *)(local_530 + 0x188);
    uStack_164 = *(undefined4 *)(local_530 + 0x18c);
    local_160 = *(undefined4 *)(local_530 + 400);
    uStack_15c = *(undefined4 *)(local_530 + 0x194);
    uStack_158 = *(undefined4 *)(local_530 + 0x198);
    uStack_154 = *(undefined4 *)(local_530 + 0x19c);
    local_150 = *(undefined4 *)(local_530 + 0x1a0);
    uStack_14c = *(undefined4 *)(local_530 + 0x1a4);
    uStack_148 = *(undefined4 *)(local_530 + 0x1a8);
    uStack_144 = *(undefined4 *)(local_530 + 0x1ac);
    pHVar24 = (HWND__ *)FUN_1402c74e0(0,0x1d0);
    if (pHVar24 == (HWND__ *)0x0) {
      uVar32 = 0x1d0;
      goto LAB_1403293f8;
    }
    uVar29 = (ulonglong)local_538 & 0xffffffff;
    lVar30 = ((ulonglong)bVar39 << 0x20) + local_518;
    *(longlong *)pHVar24 = 1;
    *(longlong *)(pHVar24 + 2) = 1;
    *(undefined1 *)&pHVar24[4].unused = 0;
    *(longlong *)(pHVar24 + 6) = 0;
    pHVar24[0xc].unused = 0;
    *(undefined2 *)&pHVar24[0xd].unused = 0;
    *(longlong *)(pHVar24 + 0xe) = 2;
    pHVar24[0x4c].unused = 0;
    memcpy(pHVar24 + 0x4d,local_1ac,0x6c);
    *(longlong **)(pHVar24 + 0x68) = plVar6;
    *(longlong *)(pHVar24 + 0x6a) = 0;
    *(double *)(pHVar24 + 0x6c) = (double)uVar29 / 96.0;
    *(longlong *)(pHVar24 + 0x6e) = 0;
    *(undefined2 *)&pHVar24[0x70].unused = 0;
    *(undefined1 *)((longlong)&pHVar24[0x70].unused + 2) = uVar16;
    *(undefined2 *)((longlong)&pHVar24[0x70].unused + 3) = 0;
    *(char *)((longlong)&pHVar24[0x72].unused + 1) = (char)((ulonglong)lVar30 >> 0x20);
    *(int *)((longlong)&pHVar24[0x71].unused + 1) = (int)lVar30;
    *(char *)((longlong)&pHVar24[0x72].unused + 2) = cVar3;
    LOCK();
    bVar46 = (char)pHVar24[4].unused == '\0';
    if (bVar46) {
      *(undefined1 *)&pHVar24[4].unused = 1;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_14020984d();
    }
    lVar30 = local_530;
    iVar19 = *(int *)(local_530 + 0x210);
    iVar34 = pHVar24[0x6f].unused;
    pHVar24[0x6f].unused = iVar19;
    LOCK();
    bVar46 = (char)pHVar24[4].unused == '\x01';
    if (bVar46) {
      *(undefined1 *)&pHVar24[4].unused = 0;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_140209596(pHVar24 + 4);
    }
    FUN_1402fcc34(iVar34,param_1,iVar19);
    if (DAT_1403b1e08 != 0) {
      local_3b8 = &local_3d8;
      local_3d8.lpVtbl = (IErrorInfoVtbl *)&DAT_1403b1e00;
      FUN_1402e9630(&DAT_1403b1e08,1,&local_3b8,&DAT_1404d5970,
                    &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404eafd8);
    }
    if (DAT_1403b1e00 != (code *)0x0) {
      (*DAT_1403b1e00)();
    }
    lVar28 = plVar25[3];
    pHVar22 = (HRGN)plVar25[2];
    pIVar27 = *(IErrorInfo **)(lVar30 + 0x1e8);
    if (*(char *)(lVar30 + 0x42) == '\x01') {
      local_538 = pIVar27;
      HVar18 = OleInitialize((LPVOID)0x0);
      if (HVar18 < 0) {
        local_3b8 = (IErrorInfo *)0x0;
        GetErrorInfo(0,(IErrorInfo **)&local_3b8);
        if (HVar18 == -0x7ffefefa) {
          pcVar31 = 
          "OleInitialize failed! Result was: `RPC_E_CHANGED_MODE`. Make sure other crates are not using multithreaded COM library on the same thread or disable drag and drop support."
          ;
          ppuVar43 = &PTR_s__tmp_mossling_toolchain_cargo_re_1404d9690;
          uVar32 = 0x157;
LAB_140329628:
          FUN_1401adea0(pcVar31,uVar32,ppuVar43);
                    /* WARNING: Does not return */
          pcVar12 = (code *)invalidInstructionException();
          (*pcVar12)();
        }
        if (HVar18 == -0x7ffbfff2) {
          pcVar31 = "OleInitialize failed! Result was: `OLE_E_WRONGCOMPOBJ`";
          ppuVar43 = &PTR_s__tmp_mossling_toolchain_cargo_re_1404d95c8;
          uVar32 = 0x6d;
          goto LAB_140329628;
        }
        if (local_3b8 != (IErrorInfo *)0x0) {
          (*local_3b8->lpVtbl->Release)(local_3b8);
        }
      }
      pIVar7 = local_538[1].lpVtbl;
      pIVar7->QueryInterface = pIVar7->QueryInterface + 1;
      if (pIVar7->QueryInterface == (_func_6742 *)0x0) goto LAB_140329305;
      plVar25 = (longlong *)FUN_1402c74e0(0,8);
      if (plVar25 == (longlong *)0x0) {
        uVar32 = 8;
        goto LAB_1403293f8;
      }
      *plVar25 = (longlong)pIVar7;
      puVar26 = (undefined8 *)FUN_1402c74e0(0,0x38);
      if (puVar26 == (undefined8 *)0x0) {
        uVar32 = 0x38;
        goto LAB_1403293f8;
      }
      *puVar26 = &PTR_LAB_1404d6298;
      local_570 = (LPDROPTARGET)(puVar26 + 1);
      puVar26[1] = &PTR_LAB_1404d62c8;
      puVar26[2] = plVar25;
      puVar26[3] = &PTR_LAB_1404d96a8;
      puVar26[4] = param_1;
      *(undefined4 *)(puVar26 + 5) = 0;
      *(undefined1 *)((longlong)puVar26 + 0x2c) = 0;
      puVar26[6] = 1;
      HVar18 = RegisterDragDrop(param_1,local_570);
      pIVar27 = local_538;
      if (HVar18 < 0) {
        local_3b8 = (IErrorInfo *)0x0;
        GetErrorInfo(0,(IErrorInfo **)&local_3b8);
        if (local_3b8 != (IErrorInfo *)0x0) {
          (*local_3b8->lpVtbl->Release)(local_3b8);
        }
        FUN_1401af480("assertion failed: RegisterDragDrop(win.hwnd(), &file_drop_handler).is_ok()",
                      0x4a,&PTR_s__tmp_mossling_toolchain_cargo_re_1404d9728);
                    /* WARNING: Does not return */
        pcVar12 = (code *)invalidInstructionException();
        (*pcVar12)();
      }
    }
    else {
      local_570 = (LPDROPTARGET)0x0;
    }
    pIVar7 = pIVar27[1].lpVtbl;
    FUN_140307c6b(&local_3b8,pIVar7 + 1);
    FUN_1402fdd82(&local_3b8,param_1);
    p_Var8 = pIVar7[1].QueryInterface;
    p_Var9 = pIVar7[1].AddRef;
    *(uint *)&pIVar7[1].Release = local_3a8;
    *(int *)((longlong)&pIVar7[1].Release + 4) = iStack_3a4;
    *(DWORD *)&pIVar7[1].GetGUID = DStack_3a0;
    *(int *)((longlong)&pIVar7[1].GetGUID + 4) = iStack_39c;
    *(undefined4 *)&pIVar7[1].GetSource = local_398;
    *(undefined4 *)((longlong)&pIVar7[1].GetSource + 4) = uStack_394;
    *(undefined4 *)&pIVar7[1].GetDescription = uStack_390;
    *(undefined4 *)((longlong)&pIVar7[1].GetDescription + 4) = uStack_38c;
    *(undefined4 *)&pIVar7[1].QueryInterface = (undefined4)local_3b8;
    *(undefined4 *)((longlong)&pIVar7[1].QueryInterface + 4) = local_3b8._4_4_;
    *(undefined4 *)&pIVar7[1].AddRef = (undefined4)uStack_3b0;
    *(undefined4 *)((longlong)&pIVar7[1].AddRef + 4) = uStack_3b0._4_4_;
    FUN_1402345e7(p_Var8,p_Var9);
    lVar13 = local_530;
    LOCK();
    lVar30 = *(longlong *)pHVar24;
    *(longlong *)pHVar24 = *(longlong *)pHVar24 + 1;
    UNLOCK();
    if (!(*(longlong *)pHVar24 == 0 || SCARRY8(lVar30,1) != *(longlong *)pHVar24 < 0)) {
      local_4b0 = pIVar27[1].lpVtbl;
      local_4b0->QueryInterface = local_4b0->QueryInterface + 1;
      if (local_4b0->QueryInterface != (_func_6742 *)0x0) {
        local_4a8 = pIVar27->lpVtbl;
        LOCK();
        p_Var8 = local_4a8->QueryInterface;
        local_4a8->QueryInterface = local_4a8->QueryInterface + 1;
        UNLOCK();
        if (!(local_4a8->QueryInterface == (_func_6742 *)0x0 ||
             SCARRY8((longlong)p_Var8,1) != (longlong)local_4a8->QueryInterface < 0)) {
          local_4c0 = (HWND *)CONCAT44(local_4c0._4_4_,(int)lVar28);
          local_4a0 = 0;
          local_498 = 2;
          local_420 = 0;
          local_418 = 0;
          local_410 = 8;
          local_408 = 0;
          local_400 = 0;
          local_3f8 = local_570;
          local_3f0 = 0;
          local_3ec = 0;
          lVar30 = plVar41[0xe];
          plVar41[0xe] = 0;
          local_4d8 = (undefined1  [8])pHVar24;
          local_4d0 = (HRGN)param_1;
          local_4c8 = pHVar22;
          local_4b8 = pHVar24;
          if (lVar30 == 0) {
            memcpy(local_140,&local_4d0,0xe8);
            memcpy(local_388,local_140,0xe8);
            if (*(longlong *)(lVar13 + 0x1f0) != 0) {
              FUN_14031ee65(lVar13 + 0x1f0);
            }
            *(HWND__ **)(lVar13 + 0x1f0) = pHVar24;
            *(undefined4 *)(lVar13 + 0x1f8) = local_388._0_4_;
            *(undefined4 *)(lVar13 + 0x1fc) = local_388._4_4_;
            *(undefined4 *)(lVar13 + 0x200) = local_388._8_4_;
            *(undefined4 *)(lVar13 + 0x204) = local_388._12_4_;
            *(HWND *)(lVar13 + 0x208) = local_378;
            _Dst = (void *)FUN_1402c74e0(0,0xd0);
            param_3 = local_520;
            if (_Dst == (void *)0x0) {
              uVar32 = 0xd0;
LAB_1403293f8:
              FUN_1400028a3(8,uVar32);
                    /* WARNING: Does not return */
              pcVar12 = (code *)invalidInstructionException();
              (*pcVar12)();
            }
            memcpy(_Dst,&local_370,0xd0);
            *plVar41 = *plVar41 + -1;
            if (*plVar41 == 0) {
              FUN_14032976c(plVar41);
            }
            SetWindowLongPtrW(param_1,-0x15,(LONG_PTR)_Dst);
            param_2.unused = 0x81;
            goto LAB_140327fbd;
          }
          plVar41[0xe] = lVar30;
          plVar41[0xf] = plVar41[0xf];
          FUN_14031ee65(local_4d8);
          FUN_1403296bf(&local_4b8);
          goto LAB_140328559;
        }
      }
    }
LAB_140329305:
                    /* WARNING: Does not return */
    pcVar12 = (code *)invalidInstructionException();
    (*pcVar12)();
  }
  if (param_2.unused == 1) {
    lVar30 = *(longlong *)param_4;
    pHVar24 = *(HWND__ **)(lVar30 + 0x1f0);
    if (pHVar24 == (HWND__ *)0x0) {
      FUN_1401b2620("failed window creation",0x16,&PTR_s__tmp_mossling_toolchain_cargo_re_1404d9758)
      ;
                    /* WARNING: Does not return */
      pcVar12 = (code *)invalidInstructionException();
      (*pcVar12)();
    }
    if ((*(char *)(lVar30 + 0x1d6) == '\x01') && (*(char *)(lVar30 + 0x41) == '\0')) {
      pHVar22 = CreateRectRgn(0,0,-1,-1);
      local_4d8 = (undefined1  [8])0x100000003;
      local_4c8 = (HRGN)((ulonglong)local_4c8 & 0xffffffff00000000);
      local_4d0 = pHVar22;
      HVar18 = DwmEnableBlurBehindWindow(*(HWND *)(lVar30 + 0x1f8),(DWM_BLURBEHIND *)local_4d8);
      if (HVar18 < 0) {
        local_388._0_8_ = (IErrorInfo *)0x0;
        GetErrorInfo(0,(IErrorInfo **)local_388);
        if ((IErrorInfo *)local_388._0_8_ != (IErrorInfo *)0x0) {
          (*(*(IErrorInfoVtbl **)local_388._0_8_)->Release)((IErrorInfo *)local_388._0_8_);
        }
      }
      DeleteObject(pHVar22);
    }
    if (*(char *)(lVar30 + 0x40) != '\0') {
      LOCK();
      bVar46 = (char)pHVar24[4].unused == '\0';
      if (bVar46) {
        *(undefined1 *)&pHVar24[4].unused = 1;
      }
      UNLOCK();
      if (!bVar46) {
        FUN_14020984d();
      }
      *(undefined1 *)((longlong)&pHVar24[0x70].unused + 1) = 1;
      LOCK();
      bVar46 = (char)pHVar24[4].unused == '\x01';
      if (bVar46) {
        *(undefined1 *)&pHVar24[4].unused = 0;
      }
      UNLOCK();
      if (!bVar46) {
        FUN_140209596(pHVar24 + 4);
      }
      FUN_1403086b2(local_4d8,*(undefined8 *)(lVar30 + 0x1f8));
      if ((((local_4d8 != (undefined1  [8])0x0) && (local_4d0 != (HRGN)0x0)) &&
          (local_4c0 == (HWND *)0x0)) &&
         ((1 < ((uint)local_4b8 & 3) - 2 && (((ulonglong)local_4b8 & 3) != 0)))) {
        (**(code **)((longlong)&local_4b8[5].unused + 3))
                  ((undefined1 *)((longlong)&local_4b8[-1].unused + 3));
      }
    }
    plVar25 = *(longlong **)(lVar30 + 0x1c8);
    if (plVar25 == (longlong *)0x0) {
      hWnd = *(HWND *)(lVar30 + 0x1f8);
      lVar28 = 0;
    }
    else {
      LOCK();
      lVar28 = *plVar25;
      *plVar25 = *plVar25 + 1;
      UNLOCK();
      if (*plVar25 == 0 || SCARRY8(lVar28,1) != *plVar25 < 0) goto LAB_140329305;
      hWnd = *(HWND *)(lVar30 + 0x1f8);
      lVar28 = plVar25[2];
    }
    SendMessageW(hWnd,0x80,0,lVar28);
    pHVar2 = pHVar24 + 4;
    LOCK();
    bVar46 = (char)pHVar24[4].unused == '\0';
    if (bVar46) {
      *(undefined1 *)&pHVar24[4].unused = 1;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_14020984d();
    }
    plVar41 = *(longlong **)(pHVar24 + 0x68);
    if (plVar41 != (longlong *)0x0) {
      LOCK();
      *plVar41 = *plVar41 + -1;
      UNLOCK();
      if (*plVar41 == 0) {
        FUN_140301255();
      }
    }
    *(longlong **)(pHVar24 + 0x68) = plVar25;
    LOCK();
    bVar46 = (char)pHVar24[4].unused == '\x01';
    if (bVar46) {
      *(undefined1 *)&pHVar24[4].unused = 0;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_140209596(pHVar2);
    }
    plVar25 = *(longlong **)(lVar30 + 0x38);
    if (plVar25 == (longlong *)0x0) {
      lVar28 = 0;
    }
    else {
      LOCK();
      lVar28 = *plVar25;
      *plVar25 = *plVar25 + 1;
      UNLOCK();
      if (*plVar25 == 0 || SCARRY8(lVar28,1) != *plVar25 < 0) goto LAB_140329305;
      lVar28 = plVar25[2];
    }
    SendMessageW(hWnd,0x80,1,lVar28);
    LOCK();
    bVar46 = (char)pHVar2->unused == '\0';
    if (bVar46) {
      *(undefined1 *)&pHVar2->unused = 1;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_14020984d();
    }
    plVar41 = *(longlong **)(pHVar24 + 0x6a);
    if (plVar41 != (longlong *)0x0) {
      LOCK();
      *plVar41 = *plVar41 + -1;
      UNLOCK();
      if (*plVar41 == 0) {
        FUN_140301255();
      }
    }
    *(longlong **)(pHVar24 + 0x6a) = plVar25;
    LOCK();
    bVar46 = (char)pHVar24[4].unused == '\x01';
    if (bVar46) {
      *(undefined1 *)&pHVar24[4].unused = 0;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_140209596(pHVar2);
    }
    if (*(char *)(lVar30 + 0x1dc) != '\0') {
      FUN_140302e78(*(undefined8 *)(lVar30 + 0x1f8),1);
    }
    uVar16 = *(undefined1 *)(lVar30 + 0x1d5);
    LOCK();
    lVar28 = *(longlong *)pHVar24;
    *(longlong *)pHVar24 = *(longlong *)pHVar24 + 1;
    UNLOCK();
    if (!(*(longlong *)pHVar24 == 0 || SCARRY8(lVar28,1) != *(longlong *)pHVar24 < 0)) {
      local_4c8 = (HRGN)CONCAT71(local_4c8._1_7_,uVar16);
      uVar32 = *(undefined8 *)(lVar30 + 0x200);
      uVar21 = *(undefined4 *)(lVar30 + 0x208);
      local_4d8 = (undefined1  [8])pHVar24;
      local_4d0 = (HRGN)hWnd;
      FUN_140323cc0(uVar32,uVar21);
      uVar16 = *(undefined1 *)(lVar30 + 0x1d3);
      LOCK();
      lVar30 = *(longlong *)pHVar24;
      *(longlong *)pHVar24 = *(longlong *)pHVar24 + 1;
      UNLOCK();
      if (!(*(longlong *)pHVar24 == 0 || SCARRY8(lVar30,1) != *(longlong *)pHVar24 < 0)) {
        local_4c8 = (HRGN)CONCAT71(local_4c8._1_7_,uVar16);
        local_4d8 = (undefined1  [8])pHVar24;
        local_4d0 = (HRGN)hWnd;
        FUN_140324259(uVar32,uVar21);
        param_2.unused = 1;
        goto LAB_140327fbd;
      }
    }
    goto LAB_140329305;
  }
  pHVar22[0x32].unused = pHVar22[0x32].unused + 1;
  local_524.unused = param_2.unused;
  local_510 = param_1;
  local_4e8 = (undefined1  [8])param_3;
  local_4e0 = param_4;
  RedrawWindow(*(HWND *)(*(longlong *)(pHVar22 + 2) + 0x80),(RECT *)0x0,(HRGN)0x0,2);
  local_560 = 0;
  lVar30 = *(longlong *)(pHVar22 + 2);
  lVar28 = *(longlong *)(lVar30 + 0x70);
  uVar32 = *(undefined8 *)(lVar30 + 0x78);
  *(undefined8 *)(lVar30 + 0x70) = 0;
  if (lVar28 == 0) {
    if ((param_2.unused - 0x100U < 6) && ((0x33U >> (param_2.unused - 0x100U & 0x1f) & 1) != 0)) {
      FUN_14032cb7d(param_1);
      local_560 = 1;
      local_558 = 0;
      lVar28 = *(longlong *)(lVar30 + 0x70);
      uVar32 = *(undefined8 *)(lVar30 + 0x78);
      *(undefined8 *)(lVar30 + 0x70) = 0;
      if (lVar28 != 0) goto LAB_140327c69;
    }
    else {
      *(undefined8 *)(lVar30 + 0x70) = 0;
    }
  }
  else {
LAB_140327c69:
    *(longlong *)(lVar30 + 0x70) = lVar28;
    *(undefined8 *)(lVar30 + 0x78) = uVar32;
    local_560 = 1;
    local_558 = -1;
  }
  lVar30 = *(longlong *)(pHVar22 + 2);
  lVar28 = *(longlong *)(lVar30 + 0x70);
  uVar32 = *(undefined8 *)(lVar30 + 0x78);
  *(undefined8 *)(lVar30 + 0x70) = 0;
  if (lVar28 != 0) goto LAB_140328cff;
  local_530 = lVar30;
  if (7 < param_2.unused - 0x100U) {
    if (param_2.unused == 7) {
      lVar30 = 0;
      memset(local_4d8,0,0x100);
      do {
        uVar35 = (uint)lVar30;
        SVar17 = GetAsyncKeyState(uVar35);
        bVar39 = (byte)((ushort)SVar17 >> 8) & 0x80;
        local_4d8[lVar30] = bVar39;
        if (((uVar35 & 0xffff) - 0x90 < 2) || ((uVar35 & 0xffff) == 0x14)) {
          SVar17 = GetKeyState(uVar35);
          local_4d8[lVar30] = (byte)SVar17 & 1 | bVar39;
        }
        lVar30 = lVar30 + 1;
      } while (lVar30 != 0x100);
      FUN_14030360d(local_388,0,local_4d8);
    }
    else {
      if (param_2.unused != 8) goto LAB_14032880b;
      FUN_140303bcf(local_4d8);
      FUN_14030360d(local_388,1,local_4d8);
    }
    FUN_140303a23(&local_550,pHVar22 + 0x26);
    goto LAB_140328ad8;
  }
  pHVar1 = pHVar22 + 6;
  switch(param_2.unused) {
  case 0x100:
    iVar19 = FUN_140303c0a();
    local_560 = 1;
    local_558 = 0;
    break;
  default:
    iVar19 = FUN_140303c0a(pHVar22 + 0x26);
    local_560 = 1;
    local_558 = 0;
    if (DAT_1403b1d60 != 0) {
      local_4d8 = (undefined1  [8])local_388;
      local_388._0_8_ = &PTR_FUN_1403b1cf8;
      FUN_1402e9630(&DAT_1403b1d60,1,local_4d8,&DAT_1404d58d0,
                    &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404eafd8);
    }
    LOCK();
    bVar46 = (char)PTR_FUN_1403b1cf8 == '\0';
    if (bVar46) {
      PTR_FUN_1403b1cf8._0_1_ = '\x01';
    }
    UNLOCK();
    if (!bVar46) {
      FUN_14020984d(&PTR_FUN_1403b1cf8);
    }
    FUN_140304afb(local_4d8,param_3,param_4,1);
    LOCK();
    bVar46 = (char)PTR_FUN_1403b1cf8 == '\x01';
    if (bVar46) {
      PTR_FUN_1403b1cf8._0_1_ = '\0';
    }
    UNLOCK();
    if (!bVar46) {
      FUN_140209596(&PTR_FUN_1403b1cf8);
    }
    BVar20 = PeekMessageW((LPMSG)local_388,param_1,0x100,0x109,0);
    uVar35 = local_370;
    if (BVar20 == 0) {
      plVar25 = (longlong *)local_4d8;
      plVar41 = &local_228;
      for (lVar30 = 0xf; lVar30 != 0; lVar30 = lVar30 + -1) {
        *plVar41 = *plVar25;
        plVar25 = plVar25 + 1;
        plVar41 = plVar41 + 1;
      }
      iVar34 = (int)local_228;
    }
    else {
      plVar25 = (longlong *)local_4d8;
      plVar41 = &local_228;
      for (lVar30 = 0xf; lVar30 != 0; lVar30 = lVar30 + -1) {
        *plVar41 = *plVar25;
        plVar25 = plVar25 + 1;
        plVar41 = plVar41 + 1;
      }
      if (DAT_1403b1d60 != 0) {
        local_388._0_8_ = local_140;
        local_140[0].lpVtbl = (IErrorInfoVtbl *)&PTR_FUN_1403b1cf8;
        param_1 = (HWND)CONCAT71((int7)((ulonglong)param_1 >> 8),1);
        FUN_1402e9630(&DAT_1403b1d60,param_1,local_388,&DAT_1404d58d0,
                      &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404eafd8);
      }
      LOCK();
      bVar46 = (char)PTR_FUN_1403b1cf8 == '\0';
      if (bVar46) {
        PTR_FUN_1403b1cf8._0_1_ = '\x01';
      }
      UNLOCK();
      if (!bVar46) {
        FUN_14020984d(&PTR_FUN_1403b1cf8);
      }
      FUN_1403050b1();
      if (local_228 == 2) {
        ppuVar43 = &PTR_s__tmp_mossling_toolchain_cargo_re_1404d5ec0;
        goto LAB_140329636;
      }
      lVar30 = local_228;
      if (((((int)local_228 == 1) && ((char)param_1[0x26].unused != '\0')) &&
          (lVar30 = 1,
          (ushort)((ushort)(uVar35 >> 0x10) & 0xff | (ushort)((uVar35 >> 0x18 & 1) == 0) << 0xd) ==
          0x38)) && (local_220 == 6)) {
        FUN_140305061();
        local_228 = 2;
        lVar30 = 2;
      }
      iVar34 = (int)lVar30;
      LOCK();
      bVar46 = (char)PTR_FUN_1403b1cf8 == '\x01';
      if (bVar46) {
        PTR_FUN_1403b1cf8._0_1_ = '\0';
      }
      UNLOCK();
      if (!bVar46) {
        FUN_140209596(&PTR_FUN_1403b1cf8);
      }
    }
    if (iVar34 == 2) {
      iStack_548 = iVar19;
LAB_1403288ae:
      local_550 = (IErrorInfo *)0x8000000000000001;
      goto LAB_140328ad8;
    }
    if (DAT_1403b1d60 != 0) {
      local_388._0_8_ = local_140;
      local_140[0].lpVtbl = (IErrorInfoVtbl *)&PTR_FUN_1403b1cf8;
      FUN_1402e9630(&DAT_1403b1d60,1,local_388,&DAT_1404d58d0,
                    &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404eafd8);
    }
    LOCK();
    bVar46 = (char)PTR_FUN_1403b1cf8 == '\0';
    if (bVar46) {
      PTR_FUN_1403b1cf8._0_1_ = '\x01';
    }
    UNLOCK();
    if (!bVar46) {
      FUN_14020984d(&PTR_FUN_1403b1cf8);
    }
    FUN_140303c7d(local_388,&local_228,&DAT_1403b1d30);
    goto LAB_140328909;
  case 0x102:
  case 0x106:
    LOCK();
    bVar46 = (char)pHVar1->unused == '\0';
    if (bVar46) {
      *(undefined1 *)&pHVar1->unused = 1;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_14020984d();
    }
    if (pHVar22[8].unused == 2) {
      local_550 = (IErrorInfo *)&DAT_8000000000000000;
LAB_140328652:
    }
    else {
      iVar19 = FUN_140303c0a(pHVar22 + 0x26);
      local_560 = 1;
      local_558 = 0;
      if (((ulonglong)param_3 & 0xfffffffffffff800) == 0xd800) {
        if ((int)*(undefined8 *)(pHVar22 + 8) != 2) {
          lVar30 = *(longlong *)(pHVar22 + 0x14);
          if (lVar30 == *(longlong *)(pHVar22 + 0x10)) {
            FUN_1402e42c0();
          }
          *(short *)(*(longlong *)(pHVar22 + 0x12) + lVar30 * 2) = (short)param_3;
          *(longlong *)(pHVar22 + 0x14) = lVar30 + 1;
        }
      }
      else {
        if ((int)*(undefined8 *)(pHVar22 + 8) == 2) {
          local_550 = (IErrorInfo *)0x8000000000000001;
          iStack_548 = iVar19;
          goto LAB_140328652;
        }
        uVar29 = *(ulonglong *)(pHVar22 + 0x14);
        FUN_140301787(pHVar22 + 0x10,2);
        if (0xffef07ff < ((uint)param_3 ^ 0xd800) - 0x110000) {
          uVar10 = *(ulonglong *)(pHVar22 + 0x14);
          if (uVar10 < uVar29) {
            FUN_1401af3c0(uVar29,uVar10,uVar10,&PTR_s__tmp_mossling_toolchain_cargo_re_1404d5ea8);
                    /* WARNING: Does not return */
            pcVar12 = (code *)invalidInstructionException();
            (*pcVar12)();
          }
          lVar30 = FUN_14030651c((ulonglong)param_3 & 0xffffffff,
                                 uVar29 * 2 + *(longlong *)(pHVar22 + 0x12),uVar10 - uVar29);
          uVar29 = lVar30 + uVar29;
          if (uVar29 < *(ulonglong *)(pHVar22 + 0x14) || uVar29 == *(ulonglong *)(pHVar22 + 0x14)) {
            *(ulonglong *)(pHVar22 + 0x14) = uVar29;
          }
          else {
            FUN_140301787();
          }
        }
      }
      LOCK();
      bVar46 = (char)pHVar1->unused == '\x01';
      if (bVar46) {
        *(undefined1 *)&pHVar1->unused = 0;
      }
      UNLOCK();
      if (!bVar46) {
        FUN_140209596(pHVar1);
      }
      BVar20 = PeekMessageW((LPMSG)local_4d8,param_1,0x100,0x109,0);
      if ((BVar20 != 0) && (((UINT)local_4d0 - 0x102 & 0xfffffffb) == 0)) {
        iStack_548 = iVar19;
        goto LAB_1403288ae;
      }
      LOCK();
      bVar46 = (char)pHVar1->unused == '\0';
      if (bVar46) {
        *(undefined1 *)&pHVar1->unused = 1;
      }
      UNLOCK();
      if (!bVar46) {
        FUN_14020984d();
      }
      pIVar27 = *(IErrorInfo **)(pHVar22 + 8);
      *(undefined8 *)(pHVar22 + 8) = 2;
      if (pIVar27 == (IErrorInfo *)0x2) {
        local_550 = (IErrorInfo *)0x8000000000000001;
        iStack_548 = iVar19;
        goto LAB_140328657;
      }
      local_3b8 = *(IErrorInfo **)(pHVar22 + 10);
      uStack_3b0 = *(HWND *)(pHVar22 + 0xc);
      local_3a8 = pHVar22[0xe].unused;
      iStack_3a4 = pHVar22[0xf].unused;
      DStack_3a0 = pHVar22[0x10].unused;
      iStack_39c = pHVar22[0x11].unused;
      uVar32 = *(undefined8 *)(pHVar22 + 0x12);
      uVar11 = *(undefined8 *)(pHVar22 + 0x14);
      local_4f0 = *(longlong *)(pHVar22 + 0x16);
      local_500 = *(undefined8 *)(pHVar22 + 0x18);
      local_3c8 = *(ulonglong *)(pHVar22 + 0x20);
      local_3d8.lpVtbl = *(IErrorInfoVtbl **)(pHVar22 + 0x1c);
      iStack_3d0 = pHVar22[0x1e].unused;
      iStack_3cc = pHVar22[0x1f].unused;
      local_4f8 = *(undefined8 *)(pHVar22 + 0x22);
      local_520 = (_func_6742 *)CONCAT62(local_520._2_6_,(short)pHVar22[0x24].unused);
      uVar5 = *(undefined2 *)((longlong)&pHVar22[0x24].unused + 2);
      local_504 = pHVar22[0x25].unused;
      local_538 = pIVar27;
      if (DAT_1403b1d60 != 0) {
        local_4d8 = (undefined1  [8])local_388;
        local_388._0_8_ = &PTR_FUN_1403b1cf8;
        param_1 = (HWND)CONCAT71((int7)((ulonglong)param_1 >> 8),1);
        FUN_1402e9630(&DAT_1403b1d60,param_1,local_4d8,&DAT_1404d58d0,
                      &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404eafd8);
      }
      local_518 = CONCAT44(local_518._4_4_,iVar19);
      LOCK();
      bVar46 = (char)PTR_FUN_1403b1cf8 == '\0';
      if (bVar46) {
        PTR_FUN_1403b1cf8._0_1_ = '\x01';
      }
      UNLOCK();
      if (!bVar46) {
        FUN_14020984d(&PTR_FUN_1403b1cf8);
      }
      FUN_140303bcf(local_4d8);
      bVar39 = local_434 | local_4c8._2_1_;
      bVar45 = (byte)(local_436 | local_4c8._1_1_ | local_435) >> 6 & 2;
      FUN_1403050b1(&DAT_1403b1d00);
      uVar44 = local_4f8;
      if ((char)param_1[0x26].unused == '\0') {
        if (bVar45 == 0) goto LAB_1403290b6;
code_r0x00014032914f:
        uVar40 = local_520._0_2_;
        uVar29 = (ulonglong)local_520 & 0xffff;
        uVar47 = uVar5;
        uVar48 = local_4f8;
        FUN_140306610(local_388);
        local_348 = (IErrorInfo *)FUN_1403069a0(local_388);
        if (local_4f0 != -1) {
          FUN_1401c2569(local_4f0,local_500,2,2,uVar29,uVar47,uVar48);
        }
        local_350 = (IErrorInfo *)0xffffffffffffffff;
        local_340 = param_1;
      }
      else {
        if ((byte)(((bVar39 | local_433) >> 5 & 4) + bVar45) == '\x02') goto code_r0x00014032914f;
LAB_1403290b6:
        FUN_14030657f(local_388,uVar32,uVar11);
        if (local_4f0 != -1) {
          FUN_1401c2569(local_4f0,local_500,2,2);
        }
        local_350 = (IErrorInfo *)local_388._0_8_;
        local_340 = local_378;
        uVar44 = local_4f8;
        local_348 = (IErrorInfo *)local_388._8_8_;
        uVar40 = local_520._0_2_;
      }
      local_388._0_8_ = local_538;
      local_388._8_8_ = local_3b8;
      local_378 = uStack_3b0;
      local_370 = local_3a8;
      iStack_36c = iStack_3a4;
      DStack_368 = DStack_3a0;
      iStack_364 = iStack_39c;
      local_338 = local_3d8.lpVtbl._0_4_;
      uStack_334 = local_3d8.lpVtbl._4_4_;
      iStack_330 = iStack_3d0;
      iStack_32c = iStack_3cc;
      local_328 = local_3c8;
      local_314 = local_504;
      local_360 = uVar32;
      local_358 = uVar11;
      local_320 = uVar44;
      local_318 = uVar40;
      local_316 = uVar5;
      FUN_140303c7d(local_140,local_388,&DAT_1403b1d30);
      local_e0 = 0;
      FUN_140304a19(&local_550,pHVar22 + 0x26,local_518 & 0xffffffff,local_140);
      LOCK();
      bVar46 = (char)PTR_FUN_1403b1cf8 == '\x01';
      if (bVar46) {
        PTR_FUN_1403b1cf8._0_1_ = '\0';
      }
      UNLOCK();
      if (!bVar46) {
        FUN_140209596();
      }
    }
LAB_140328657:
    ppuVar43 = (undefined **)(pHVar22 + 6);
    LOCK();
    bVar46 = (char)((HRGN)ppuVar43)->unused == '\x01';
    if (bVar46) {
      *(undefined1 *)&((HRGN)ppuVar43)->unused = 0;
    }
    UNLOCK();
    if (bVar46) goto LAB_140328ad8;
    goto LAB_140329337;
  case 0x103:
  case 0x107:
    iVar19 = FUN_140303c0a(pHVar22 + 0x26);
    local_560 = 1;
    local_558 = 0;
    LOCK();
    bVar46 = (char)pHVar22[6].unused == '\0';
    if (bVar46) {
      *(undefined1 *)&pHVar22[6].unused = 1;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_14020984d(pHVar1);
    }
    pHVar24 = *(HWND__ **)(pHVar22 + 8);
    *(undefined8 *)(pHVar22 + 8) = 2;
    if (pHVar24 == (HWND__ *)0x2) {
      ppuVar43 = &PTR_s__tmp_mossling_toolchain_cargo_re_1404d5e90;
      goto LAB_140329636;
    }
    pHVar36 = pHVar22 + 10;
    puVar26 = &local_4d0;
    for (lVar30 = 0xe; lVar30 != 0; lVar30 = lVar30 + -1) {
      *puVar26 = *(undefined8 *)pHVar36;
      pHVar36 = pHVar36 + 2;
      puVar26 = puVar26 + 1;
    }
    LOCK();
    bVar46 = (char)pHVar22[6].unused == '\x01';
    if (bVar46) {
      *(undefined1 *)&pHVar22[6].unused = 0;
    }
    UNLOCK();
    local_4d8 = (undefined1  [8])pHVar24;
    if (!bVar46) {
      FUN_140209596(pHVar1);
    }
    if (DAT_1403b1d60 != 0) {
      local_388._0_8_ = local_140;
      local_140[0].lpVtbl = (IErrorInfoVtbl *)&PTR_FUN_1403b1cf8;
      FUN_1402e9630(&DAT_1403b1d60,1,local_388,&DAT_1404d58d0,
                    &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404eafd8);
    }
    LOCK();
    bVar46 = (char)PTR_FUN_1403b1cf8 == '\0';
    if (bVar46) {
      PTR_FUN_1403b1cf8._0_1_ = '\x01';
    }
    UNLOCK();
    if (!bVar46) {
      FUN_14020984d(&PTR_FUN_1403b1cf8);
    }
    FUN_140303c7d(local_388,local_4d8,&DAT_1403b1d30);
LAB_140328909:
    local_328 = local_328 & 0xffffffffffffff00;
    FUN_140304a19(&local_550,pHVar22 + 0x26,iVar19,local_388);
    LOCK();
    bVar46 = (char)PTR_FUN_1403b1cf8 == '\x01';
    if (bVar46) {
      PTR_FUN_1403b1cf8._0_1_ = '\0';
    }
    UNLOCK();
    goto joined_r0x00014032891f;
  case 0x104:
    if (param_3 == (_func_6742 *)0x73) {
LAB_14032880b:
      local_550 = (IErrorInfo *)&DAT_8000000000000000;
      goto LAB_140328ad8;
    }
    iVar19 = FUN_140303c0a();
    local_560 = 0;
  }
  local_568 = pHVar22 + 0x26;
  BVar20 = PeekMessageW((LPMSG)local_4d8,param_1,0x100,0x109,0);
  ppHVar15 = local_4c0;
  UVar14 = (UINT)local_4d0;
  if (DAT_1403b1d60 != 0) {
    local_4d8 = (undefined1  [8])local_388;
    local_388._0_8_ = &PTR_FUN_1403b1cf8;
    FUN_1402e9630(&DAT_1403b1d60,1,local_4d8,&DAT_1404d58d0,
                  &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404eafd8);
  }
  LOCK();
  bVar46 = (char)PTR_FUN_1403b1cf8 == '\0';
  if (bVar46) {
    PTR_FUN_1403b1cf8._0_1_ = '\x01';
  }
  UNLOCK();
  if (!bVar46) {
    FUN_14020984d(&PTR_FUN_1403b1cf8);
  }
  FUN_140304afb(&local_2a0,param_3,param_4,0);
  pHVar1 = pHVar22 + 6;
  LOCK();
  bVar46 = (char)pHVar1->unused == '\0';
  if (bVar46) {
    *(undefined1 *)&pHVar1->unused = 1;
  }
  UNLOCK();
  if (!bVar46) {
    FUN_14020984d(pHVar1);
  }
  FUN_140305061();
  *(undefined8 *)(pHVar22 + 8) = 2;
  if (BVar20 == 0) {
    if (local_2a0 == 2) goto LAB_140328ecd;
LAB_140328a7c:
    FUN_140303c7d(local_4d8,&local_2a0,&DAT_1403b1d30);
    local_478 = 0;
    FUN_140304a19(&local_550,local_568,iVar19,local_4d8);
    LOCK();
    bVar46 = (char)pHVar1->unused == '\x01';
    if (bVar46) {
      *(undefined1 *)&pHVar1->unused = 0;
    }
    UNLOCK();
  }
  else {
    if ((UVar14 - 0x100 < 6) && ((0x33U >> (UVar14 - 0x100 & 0x1f) & 1) != 0)) {
      FUN_1403050b1(&DAT_1403b1d00);
      if (CONCAT44(uStack_29c,local_2a0) == 2) {
        ppuVar43 = &PTR_s__tmp_mossling_toolchain_cargo_re_1404d5e78;
LAB_140329636:
        FUN_1401b1e20(ppuVar43);
                    /* WARNING: Does not return */
        pcVar12 = (code *)invalidInstructionException();
        (*pcVar12)();
      }
      if (((local_2a0 != 1) || (param_3[0x98] == (_func_6742)0x0)) ||
         (((ushort)((ushort)((ulonglong)ppHVar15 >> 0x10) & 0xff |
                   (ushort)(((uint)ppHVar15 >> 0x18 & 1) == 0) << 0xd) != 0x38 || (local_298 != 6)))
         ) goto LAB_140328a7c;
      FUN_140305061();
    }
    else {
      piVar38 = &local_2a0;
      puVar26 = (undefined8 *)local_4d8;
      for (lVar30 = 0xf; lVar30 != 0; lVar30 = lVar30 + -1) {
        *puVar26 = *(undefined8 *)piVar38;
        piVar38 = piVar38 + 2;
        puVar26 = puVar26 + 1;
      }
      FUN_140305061(pHVar22 + 8);
      puVar26 = (undefined8 *)local_4d8;
      pHVar36 = pHVar22 + 8;
      for (lVar30 = 0xf; lVar30 != 0; lVar30 = lVar30 + -1) {
        *(undefined8 *)pHVar36 = *puVar26;
        puVar26 = puVar26 + 1;
        pHVar36 = pHVar36 + 2;
      }
    }
LAB_140328ecd:
    local_550 = (IErrorInfo *)0x8000000000000001;
    LOCK();
    bVar46 = (char)pHVar1->unused == '\x01';
    if (bVar46) {
      *(undefined1 *)&pHVar1->unused = 0;
    }
    UNLOCK();
    iStack_548 = iVar19;
  }
  if (!bVar46) {
    FUN_140209596();
  }
  LOCK();
  bVar46 = (char)PTR_FUN_1403b1cf8 == '\x01';
  if (bVar46) {
    PTR_FUN_1403b1cf8._0_1_ = '\0';
  }
  UNLOCK();
joined_r0x00014032891f:
  if (!bVar46) {
    ppuVar43 = &PTR_FUN_1403b1cf8;
LAB_140329337:
    FUN_140209596(ppuVar43);
  }
LAB_140328ad8:
  iVar19 = iStack_548;
  uVar29 = 2;
  if ((longlong)local_550 < 0) {
    uVar29 = (ulonglong)local_550 ^ 0x8000000000000000;
  }
  if (uVar29 == 0) {
    local_388._0_8_ = (IErrorInfo *)0x0;
    local_388._8_8_ = &DAT_00000008;
    local_378 = (HWND)0x0;
  }
  else if (uVar29 == 1) {
    pHVar1 = pHVar22 + 0x26;
    local_140[0].lpVtbl._0_4_ = iStack_548;
    LOCK();
    bVar46 = (char)pHVar22[0x26].unused == '\0';
    if (bVar46) {
      *(undefined1 *)&pHVar22[0x26].unused = 1;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_14020984d(pHVar1);
    }
    pHVar36 = pHVar22 + 0x28;
    if ((*(longlong *)(pHVar22 + 0x2c) == 0) ||
       (*(int *)(*(longlong *)(pHVar22 + 0x2a) + 0x68) != iVar19)) {
      FUN_140301718(pHVar36,local_140);
      local_388._0_8_ = (IErrorInfo *)0x0;
      local_388._8_8_ = &DAT_00000008;
      local_378 = (HWND)0x0;
    }
    else {
      FUN_140301718(pHVar36,local_140);
      local_4d8 = *(undefined1 (*) [8])(pHVar22 + 0x2a);
      local_4c0 = *(HWND **)(pHVar22 + 0x2c);
      *(undefined8 *)(pHVar22 + 0x2c) = 0;
      local_4d0 = (HRGN)((longlong)local_4d8 + (longlong)local_4c0 * 0x1c * 4);
      local_4b8 = (HWND__ *)0x0;
      local_4c8 = pHVar36;
      FUN_140306a08();
    }
    LOCK();
    bVar46 = (char)pHVar1->unused == '\x01';
    if (bVar46) {
      *(undefined1 *)&pHVar1->unused = 0;
    }
    UNLOCK();
    if (!bVar46) {
      FUN_140209596(pHVar1);
    }
  }
  else {
    local_378 = local_540;
    local_388._8_8_ = CONCAT44(uStack_544,iStack_548);
    local_388._0_8_ = local_550;
  }
  uVar11 = local_388._8_8_;
  uVar32 = local_388._0_8_;
  if (local_378 != (HWND)0x0) {
    pIVar33 = (IErrorInfo *)(local_388._8_8_ + (longlong)local_378 * 0xd * 8);
    pIVar27 = (IErrorInfo *)local_388._8_8_;
    do {
      iVar19 = *(int *)&pIVar27->lpVtbl;
      if (iVar19 == -1) break;
      uVar16 = *(undefined1 *)&pIVar27[0xc].lpVtbl;
      puVar42 = (undefined4 *)((longlong)&local_4d0 + 4);
      pIVar37 = pIVar27;
      for (lVar30 = 0x17; pIVar37 = (IErrorInfo *)((longlong)&pIVar37->lpVtbl + 4), lVar30 != 0;
          lVar30 = lVar30 + -1) {
        *puVar42 = *(undefined4 *)&pIVar37->lpVtbl;
        puVar42 = puVar42 + 1;
      }
      local_460 = local_510;
      local_4d0 = (HRGN)CONCAT44(local_4d0._4_4_,iVar19);
      local_470 = 0;
      local_4d8[0] = 0x28;
      local_468 = uVar16;
      FUN_14032c7f9(*(longlong *)(pHVar22 + 2) + 0x10,local_4d8);
      pIVar27 = pIVar27 + 0xd;
    } while (pIVar27 != pIVar33);
  }
  FUN_1401d6177(uVar32,uVar11,8,0x68);
  lVar28 = *(longlong *)(local_530 + 0x70);
  uVar32 = *(undefined8 *)(local_530 + 0x78);
  *(undefined8 *)(local_530 + 0x70) = 0;
  lVar30 = local_530;
  if (lVar28 != 0) {
LAB_140328cff:
    *(longlong *)(lVar30 + 0x70) = lVar28;
    *(undefined8 *)(lVar30 + 0x78) = uVar32;
    local_560 = 1;
    local_558 = -1;
  }
  lVar30 = *(longlong *)(pHVar22 + 2);
  lVar28 = *(longlong *)(lVar30 + 0x70);
  uVar32 = *(undefined8 *)(lVar30 + 0x78);
  *(undefined8 *)(lVar30 + 0x70) = 0;
  if (lVar28 == 0) {
    local_4d8 = (undefined1  [8])&local_524;
    local_4c8 = (HRGN)&local_560;
    local_4c0 = &local_510;
    local_4b8 = (HWND)&local_4e0;
    local_4b0 = (IErrorInfoVtbl *)local_4e8;
    local_4d0 = pHVar22;
    FUN_1403299ca();
    lVar28 = *(longlong *)(lVar30 + 0x70);
    uVar32 = *(undefined8 *)(lVar30 + 0x78);
    *(undefined8 *)(lVar30 + 0x70) = 0;
    if (lVar28 == 0) {
      if (local_560._0_4_ == 1) {
        LVar23 = local_558;
      }
      else {
        LVar23 = DefWindowProcW(local_510,local_524.unused,(WPARAM)local_4e8,(LPARAM)local_4e0);
      }
      goto LAB_140328d9f;
    }
  }
  *(longlong *)(lVar30 + 0x70) = lVar28;
  *(undefined8 *)(lVar30 + 0x78) = uVar32;
  LVar23 = -1;
LAB_140328d9f:
  pHVar1 = pHVar22 + 0x32;
  pHVar1->unused = pHVar1->unused + -1;
  if ((pHVar1->unused == 0) && ((char)pHVar22[0x33].unused != '\0')) {
    FUN_1403296bf(pHVar22);
    hHeap = GetProcessHeap();
    HeapFree(hHeap,0,pHVar22);
  }
  return LVar23;
}

