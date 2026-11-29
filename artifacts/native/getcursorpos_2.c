
LRESULT FUN_14035c7aa(HWND param_1,UINT param_2,undefined8 *param_3,longlong *param_4)

{
  undefined8 uVar1;
  byte bVar2;
  undefined4 uVar3;
  longlong *plVar4;
  HWND pHVar5;
  longlong lVar6;
  ulonglong uVar7;
  BOOL BVar8;
  undefined8 *lpMem;
  LRESULT LVar9;
  HANDLE pvVar10;
  DWORD dwMessage;
  int iVar11;
  uint uVar12;
  int iVar13;
  ulonglong uVar14;
  uint uVar15;
  bool bVar16;
  tagPOINT local_590;
  undefined4 local_588;
  int iStack_584;
  undefined4 local_580;
  undefined4 uStack_57c;
  tagPOINT local_578;
  undefined8 uStack_570;
  HICON local_560;
  undefined1 local_558 [32];
  HICON local_538;
  int local_530;
  int local_52c;
  undefined1 local_528 [248];
  undefined8 local_430;
  undefined1 local_428 [512];
  undefined4 local_228;
  undefined8 local_224;
  undefined8 uStack_21c;
  undefined8 local_214;
  undefined8 uStack_20c;
  undefined8 local_204;
  undefined8 uStack_1fc;
  undefined8 local_1f4;
  undefined8 uStack_1ec;
  undefined8 local_1e4;
  undefined8 uStack_1dc;
  undefined8 local_1d4;
  undefined8 uStack_1cc;
  undefined8 local_1c4;
  undefined8 uStack_1bc;
  undefined8 local_1b4;
  undefined8 uStack_1ac;
  undefined4 local_1a4;
  tagPOINT local_1a0;
  undefined8 uStack_198;
  undefined8 local_190;
  undefined4 local_188;
  int iStack_184;
  int iStack_180;
  int iStack_17c;
  int local_178;
  
  lpMem = (undefined8 *)GetWindowLongPtrW(param_1,-0x15);
  if (lpMem == (undefined8 *)0x0) {
    if (param_2 == 1) {
      return -1;
    }
    if (param_2 == 0x81) {
      *(HWND *)(*param_4 + 0x58) = param_1;
      SetWindowLongPtrW(param_1,-0x15,*param_4);
      param_2 = 0x81;
    }
LAB_14035c882:
    LVar9 = DefWindowProcW(param_1,param_2,(WPARAM)param_3,(LPARAM)param_4);
    return LVar9;
  }
  if (param_2 == 1) {
    param_2 = 1;
    goto LAB_14035c882;
  }
  switch(param_2) {
  case 0x1773:
    uVar1 = param_3[1];
    *lpMem = *param_3;
    lpMem[1] = uVar1;
    break;
  case 0x1774:
    uVar1 = *param_3;
    plVar4 = (longlong *)lpMem[0xc];
    if (plVar4 != (longlong *)0x0) {
      LOCK();
      *plVar4 = *plVar4 + -1;
      UNLOCK();
      if (*plVar4 == 0) {
        FUN_14035d635(lpMem[0xc]);
      }
    }
    lpMem[0xc] = uVar1;
    break;
  case 0x1775:
    bVar16 = ((ulonglong)param_3 & 0xffffffff) == 1;
    *(bool *)((longlong)lpMem + 0x83) = bVar16;
    pHVar5 = (HWND)lpMem[0xb];
    uVar3 = *(undefined4 *)((longlong)lpMem + 0x7c);
    memset(&local_530,0,0x100);
    local_224 = 0;
    uStack_21c = 0;
    local_214 = 0;
    uStack_20c = 0;
    local_204 = 0;
    uStack_1fc = 0;
    local_1f4 = 0;
    uStack_1ec = 0;
    local_1e4 = 0;
    uStack_1dc = 0;
    local_1d4 = 0;
    uStack_1cc = 0;
    local_1c4 = 0;
    uStack_1bc = 0;
    local_1b4 = 0;
    uStack_1ac = 0;
    local_1a0.x = 0;
    local_1a0.y = 0;
    uStack_198 = 0;
    local_558._0_4_ = 0x3d0;
    local_558._16_2_ = SUB42(uVar3,0);
    local_558._18_2_ = SUB42((uint)uVar3 >> 0x10,0);
    local_558._20_4_ = 8;
    local_558._24_4_ = 0;
    local_538 = (HICON)0x0;
    local_430 = CONCAT44(1,(uint)!bVar16);
    local_558._8_8_ = pHVar5;
    memset(local_428,0,0x204);
    if (*(int *)(lpMem + 0xd) == 1) {
      local_558._20_4_ = 0x28;
      local_1a0 = *(tagPOINT *)((longlong)lpMem + 0x6c);
      uStack_198 = *(undefined8 *)((longlong)lpMem + 0x74);
    }
    dwMessage = 1;
    goto LAB_14035d040;
  case 0x1776:
    uVar1 = param_3[2];
    local_558._16_2_ = SUB82(uVar1,0);
    local_558._18_2_ = SUB82((ulonglong)uVar1 >> 0x10,0);
    local_558._20_4_ = SUB84((ulonglong)uVar1 >> 0x20,0);
    local_558._0_8_ = *param_3;
    local_558._8_8_ = param_3[1];
    if (lpMem[8] != -1) {
      FUN_1401c2569(lpMem[8],lpMem[9],1,1);
    }
    lpMem[10] = CONCAT44(local_558._20_4_,CONCAT22(local_558._18_2_,local_558._16_2_));
    lpMem[8] = local_558._0_8_;
    lpMem[9] = local_558._8_8_;
    break;
  default:
    if (param_2 == 2) {
      FUN_1401c2569(lpMem[5],lpMem[6],1,1);
      plVar4 = (longlong *)lpMem[0xc];
      if (plVar4 != (longlong *)0x0) {
        LOCK();
        *plVar4 = *plVar4 + -1;
        UNLOCK();
        if (*plVar4 == 0) {
          FUN_14035d635(lpMem[0xc]);
        }
      }
      if (lpMem[8] != -1) {
        FUN_1401c2569(lpMem[8],lpMem[9],1,1);
      }
      pvVar10 = GetProcessHeap();
      HeapFree(pvVar10,0,lpMem);
      return 0;
    }
    if (DAT_1403b2108 != 2) {
      FUN_14035d5ae();
    }
    if (param_2 != DAT_1403b2114) {
      if ((int)param_2 < 0x1778) {
        if (param_2 == 0x113) {
          if ((int)param_3 == 0x1777) {
            lVar6 = lpMem[2];
            pHVar5 = (HWND)lpMem[3];
            uVar1 = lpMem[4];
            lpMem[2] = 0;
            if (lVar6 != 1) {
              return 0;
            }
            local_590.x = 0;
            local_590.y = 0;
            BVar8 = GetCursorPos(&local_590);
            if (BVar8 == 0) {
              return 0;
            }
            local_558._16_2_ = SUB42(*(undefined4 *)(lpMem + 0xf),0);
            local_558._18_2_ = SUB42((uint)*(undefined4 *)(lpMem + 0xf) >> 0x10,0);
            local_558._0_8_ = lpMem[0xd];
            local_558._8_8_ = lpMem[0xe];
            FUN_14035d724(&local_188,*(undefined4 *)((longlong)lpMem + 0x7c),local_558,param_1);
            if ((char)local_188 == '\0') {
              return 0;
            }
            if ((((iStack_184 <= local_590.x) && (local_590.x < iStack_17c)) &&
                (iStack_180 <= local_590.y)) && (local_590.y < local_178)) {
              return 0;
            }
            iVar13 = local_178 - iStack_180;
            if (SBORROW4(local_178,iStack_180)) {
              iVar13 = (-1 < local_178 - iStack_180) + 0x7fffffff;
            }
            iVar11 = iStack_17c - iStack_184;
            if (SBORROW4(iStack_17c,iStack_184)) {
              iVar11 = (-1 < iStack_17c - iStack_184) + 0x7fffffff;
            }
            KillTimer(param_1,0x1777);
            *(undefined1 *)(lpMem + 0x10) = 0;
            FUN_140005a00(local_528,lpMem[6],lpMem[7]);
            local_558._16_2_ = SUB82(uVar1,0);
            local_558._18_2_ = SUB82((ulonglong)uVar1 >> 0x10,0);
            local_558._20_4_ = SUB84((ulonglong)uVar1 >> 0x20,0);
            local_558[0] = 4;
            local_558._8_8_ = pHVar5;
            local_538 = (HICON)(double)iStack_180;
            local_530 = iVar11;
            local_52c = iVar13;
            local_558._24_8_ = (double)iStack_184;
            FUN_14035d786(local_558);
            return 0;
          }
        }
        else if ((param_2 == 0x1772) && (uVar12 = (int)param_4 - 0x200, uVar12 < 10)) {
          local_578.x = 0;
          local_578.y = 0;
          BVar8 = GetCursorPos(&local_578);
          if (BVar8 != 0) {
            FUN_140005a00(local_558,lpMem[6],lpMem[7]);
            local_178 = *(int *)(lpMem + 0xf);
            local_188 = *(undefined4 *)(lpMem + 0xd);
            iStack_184 = *(undefined4 *)((longlong)lpMem + 0x6c);
            iStack_180 = *(int *)(lpMem + 0xe);
            iStack_17c = *(undefined4 *)((longlong)lpMem + 0x74);
            FUN_14035d724(&local_590,*(undefined4 *)((longlong)lpMem + 0x7c),&local_188,param_1);
            if ((char)local_590.x != '\0') {
                    /* WARNING: Could not recover jumptable at 0x00014035cd9d. Too many branches */
                    /* WARNING: Treating indirect jump as call */
              LVar9 = (*(code *)(&DAT_1403c1f00 + *(int *)(&DAT_1403c1f00 + (ulonglong)uVar12 * 4)))
                                (&DAT_1403c1f00 + *(int *)(&DAT_1403c1f00 + (ulonglong)uVar12 * 4),
                                 (-1 < iStack_584 - local_590.y) + 0x7fffffff);
              return LVar9;
            }
            FUN_1401c2569(local_558._0_8_,local_558._8_8_,1,1);
          }
          return 0;
        }
      }
      else if (param_2 == 0x1778) {
        *(bool *)((longlong)lpMem + 0x81) = param_3 != (undefined8 *)0x0;
      }
      else if (param_2 == 0x1779) {
        *(bool *)((longlong)lpMem + 0x82) = param_3 != (undefined8 *)0x0;
      }
      goto LAB_14035d045;
    }
    pHVar5 = (HWND)lpMem[0xb];
    uVar3 = *(undefined4 *)((longlong)lpMem + 0x7c);
    iVar13 = *(int *)(lpMem + 0xd);
    memset(&local_530,0,0x100);
    memset(local_428,0,0x200);
    local_224 = 0;
    uStack_21c = 0;
    local_214 = 0;
    uStack_20c = 0;
    local_204 = 0;
    uStack_1fc = 0;
    local_1f4 = 0;
    uStack_1ec = 0;
    local_1e4 = 0;
    uStack_1dc = 0;
    local_1d4 = 0;
    uStack_1cc = 0;
    local_1c4 = 0;
    uStack_1bc = 0;
    local_1b4 = 0;
    uStack_1ac = 0;
    local_1a0.x = 0;
    local_1a0.y = 0;
    uStack_198 = 0;
    local_558._0_4_ = 0x3d0;
    local_558._16_2_ = SUB42(uVar3,0);
    local_558._18_2_ = SUB42((uint)uVar3 >> 0x10,0);
    local_558._20_4_ = 2;
    local_558._24_4_ = 0;
    local_538 = (HICON)0x0;
    local_430 = 0;
    local_228 = 0;
    local_1a4 = 0;
    local_190 = 0;
    if (iVar13 == 1) {
      local_558._20_4_ = 0x22;
      local_1a0 = *(tagPOINT *)((longlong)lpMem + 0x6c);
      uStack_198 = *(undefined8 *)((longlong)lpMem + 0x74);
    }
    local_558._8_8_ = pHVar5;
    BVar8 = Shell_NotifyIconW(2,(PNOTIFYICONDATAW)local_558);
    if (BVar8 == 0) {
      FUN_1402f9890(&DAT_1404e1ec8);
    }
    pHVar5 = (HWND)lpMem[0xb];
    uVar3 = *(undefined4 *)((longlong)lpMem + 0x7c);
    iVar13 = *(int *)(lpMem + 0xd);
    local_578 = *(tagPOINT *)((longlong)lpMem + 0x6c);
    uStack_570 = *(undefined8 *)((longlong)lpMem + 0x74);
    if (lpMem[0xc] == 0) {
      uVar12 = 1;
      local_560 = (HICON)0x0;
    }
    else {
      local_560 = *(HICON *)(lpMem[0xc] + 0x10);
      uVar12 = 3;
    }
    bVar2 = *(byte *)((longlong)lpMem + 0x83);
    memset(&local_188,0,0x100);
    if (lpMem[8] != -1) {
      local_558._0_8_ = lpMem[9];
      local_558._8_8_ = lpMem[10] + local_558._0_8_;
      local_558._16_2_ = 0;
      local_558._24_4_ = 1;
      FUN_1401f684b(&local_590);
      uVar7 = CONCAT44(uStack_57c,local_580);
      if (uVar7 != 0) {
        uVar14 = 0x80;
        if (uVar7 < 0x80) {
          uVar14 = uVar7;
        }
        memcpy(&local_188,(void *)CONCAT44(iStack_584,local_588),(ulonglong)(uint)((int)uVar14 * 2))
        ;
      }
      uVar12 = uVar12 | 4;
      FUN_1401c2569(local_590,CONCAT44(iStack_584,local_588),2,2);
    }
    uVar15 = uVar12 + 8;
    if (bVar2 != 0) {
      uVar15 = uVar12;
    }
    local_1b4 = 0;
    uStack_1ac = 0;
    local_1c4 = 0;
    uStack_1bc = 0;
    local_1d4 = 0;
    uStack_1cc = 0;
    local_1e4 = 0;
    uStack_1dc = 0;
    local_1f4 = 0;
    uStack_1ec = 0;
    local_204 = 0;
    uStack_1fc = 0;
    local_214 = 0;
    uStack_20c = 0;
    local_224 = 0;
    uStack_21c = 0;
    local_1a0.x = 0;
    local_1a0.y = 0;
    uStack_198 = 0;
    local_558._0_4_ = 0x3d0;
    local_558._16_2_ = SUB42(uVar3,0);
    local_558._18_2_ = SUB42((uint)uVar3 >> 0x10,0);
    local_558._24_4_ = 0x1772;
    local_538 = local_560;
    local_558._8_8_ = pHVar5;
    local_558._20_4_ = uVar15;
    memcpy(&local_530,&local_188,0x100);
    local_430 = (ulonglong)(CONCAT14(bVar2,(uint)(bVar2 ^ 1)) ^ 0x100000000);
    memset(local_428,0,0x204);
    if (iVar13 == 1) {
      local_558._20_4_ = uVar15 | 0x20;
      local_1a0 = local_578;
      uStack_198 = uStack_570;
    }
    dwMessage = 0;
LAB_14035d040:
    local_190 = 0;
    local_1a4 = 0;
    Shell_NotifyIconW(dwMessage,(PNOTIFYICONDATAW)local_558);
    goto LAB_14035d045;
  }
  pvVar10 = GetProcessHeap();
  HeapFree(pvVar10,0,param_3);
LAB_14035d045:
  LVar9 = DefWindowProcW(param_1,param_2,(WPARAM)param_3,(LPARAM)param_4);
  return LVar9;
}

