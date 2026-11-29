
LRESULT FUN_1401a7c73(HWND param_1,UINT param_2,undefined8 *param_3,HRAWINPUT param_4)

{
  DWORD DVar1;
  longlong lVar2;
  longlong *plVar3;
  undefined8 *puVar4;
  code *pcVar5;
  ulonglong uVar6;
  double dVar7;
  double dVar8;
  bool bVar9;
  undefined1 uVar10;
  char cVar11;
  undefined1 uVar12;
  undefined1 uVar13;
  undefined1 uVar14;
  ushort uVar15;
  undefined2 uVar16;
  undefined4 uVar17;
  undefined4 uVar18;
  undefined4 uVar19;
  ushort uVar20;
  ushort uVar21;
  DWORD DVar22;
  LONG LVar23;
  LONG LVar24;
  LONG LVar25;
  char cVar26;
  UINT UVar27;
  BOOL BVar28;
  uint uVar29;
  longlong *plVar30;
  HANDLE hHeap;
  ulonglong uVar31;
  LRESULT LVar32;
  undefined8 uVar33;
  undefined2 uVar34;
  int iVar35;
  longlong lVar36;
  char *pcVar37;
  int iVar38;
  uint uVar39;
  int iVar40;
  longlong lVar41;
  int iVar42;
  undefined **ppuVar43;
  float fVar44;
  tagMSG local_308 [6];
  tagRECT local_1c8 [24];
  
  plVar30 = (longlong *)GetWindowLongPtrW(param_1,-0x15);
  if (plVar30 == (longlong *)0x0) {
    LVar32 = DefWindowProcW(param_1,param_2,(WPARAM)param_3,(LPARAM)param_4);
    return LVar32;
  }
  lVar2 = plVar30[2];
  lVar36 = *(longlong *)(lVar2 + 0x70);
  *(undefined8 *)(lVar2 + 0x70) = 0;
  if (lVar36 != 0) {
    *(longlong *)(lVar2 + 0x70) = lVar36;
    return -1;
  }
  if ((int)param_2 < 0x82) {
    if (param_2 == 0xf) {
      ValidateRect(param_1,(RECT *)0x0);
      if (*(char *)(plVar30[2] + 0xb4) != '\x01') {
        LVar25 = local_308[0].pt.x;
        if (*(longlong *)(plVar30[2] + 0x30) == 0) goto LAB_1401a8f6a;
        cVar26 = FUN_14032cf13(0);
        if (cVar26 == '\0') {
          pcVar37 = "assertion failed: flush_paint_messages(None, &userdata.event_loop_runner)";
          ppuVar43 = &PTR_s__tmp_mossling_toolchain_cargo_re_1403f3098;
          uVar33 = 0x49;
          goto LAB_1401a9500;
        }
        FUN_14032d0bc(plVar30[2] + 0x10,1);
        FUN_14032d29f(plVar30[2] + 0x10);
      }
    }
    else {
      if (param_2 == 0x16) {
        if (param_3 == (undefined8 *)0x1) {
          thunk_FUN_14032d0bc(plVar30[2] + 0x10);
          FUN_1402ee6d0(0);
                    /* WARNING: Does not return */
          pcVar5 = (code *)invalidInstructionException();
          (*pcVar5)();
        }
        *(undefined8 *)(lVar2 + 0x70) = 0;
        return 0;
      }
LAB_1401a7ffd:
      if (DAT_1403b1f58 != 0) {
        local_308[0].hwnd = (HWND)local_1c8;
        local_1c8[0]._0_8_ = &PTR_LAB_1403b1f50;
        FUN_1402e9630(&DAT_1403b1f58);
      }
      if (param_2 == (UINT)PTR_LAB_1403b1f50) {
                    /* WARNING: Could not recover jumptable at 0x0001401a802c. Too many branches */
                    /* WARNING: Treating indirect jump as call */
        LVar32 = (*(code *)(&DAT_1403b7d80 + *(int *)(&DAT_1403b7d80 + *plVar30 * 4)))();
        return LVar32;
      }
      if (DAT_1403b1fd0 != 0) {
        local_308[0].hwnd = (HWND)local_1c8;
        local_1c8[0]._0_8_ = &PTR_LAB_1403b1fc8;
        FUN_1402e9630(&DAT_1403b1fd0);
      }
      if (param_2 == (UINT)PTR_LAB_1403b1fc8) {
        (**(code **)(param_3[1] + 0x20))(*param_3);
        RedrawWindow(param_1,(RECT *)0x0,(HRGN)0x0,2);
        puVar4 = (undefined8 *)param_3[1];
        pcVar5 = (code *)*puVar4;
        if (pcVar5 != (code *)0x0) {
          (*pcVar5)(*param_3);
        }
        if (puVar4[1] != 0) {
          FUN_140002581(*param_3);
        }
        hHeap = GetProcessHeap();
        LVar32 = 0;
        HeapFree(hHeap,0,param_3);
        goto LAB_1401a8f92;
      }
      if (DAT_1403b1ea0 != 0) {
        local_308[0].hwnd = (HWND)local_1c8;
        local_1c8[0]._0_8_ = &PTR_LAB_1403b1e98;
        FUN_1402e9630(&DAT_1403b1ea0,1,local_308,&DAT_1403e7290,
                      &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404eafd8);
      }
      if (param_2 == (UINT)PTR_LAB_1403b1e98) {
        DVar1 = *(DWORD *)(plVar30[2] + 0xb0);
        if (DAT_1403b1ce0 != 0) {
          local_308[0].hwnd = (HWND)local_1c8;
          local_1c8[0]._0_8_ = &PTR_LAB_1403b1cd8;
          FUN_1402e9630(&DAT_1403b1ce0,1,local_308,&DAT_1403e7290,
                        &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404eafd8);
        }
        uVar31 = (ulonglong)(uint)PTR_LAB_1403b1cd8;
        BVar28 = PostThreadMessageW(DVar1,(uint)PTR_LAB_1403b1cd8,0,0);
        if (BVar28 == 0) {
          GetLastError();
        }
        lVar36 = plVar30[2];
        uVar39 = *(uint *)(lVar36 + 0x18);
        if (uVar39 < 1000000000) {
          uVar6 = *(ulonglong *)(lVar36 + 0x10);
          local_308[0].hwnd = (HWND)0x0;
          local_308[0].message = 0;
          local_308[0].wParam._0_1_ = '\0';
          local_308[0].wParam._1_1_ = 0;
          local_308[0].wParam._2_2_ = 0;
          local_308[0].wParam._4_4_ = 0;
          local_308[0].lParam._0_2_ = 0;
          local_308[0].lParam._2_2_ = 0;
          local_308[0].lParam._4_2_ = 0;
          local_308[0].lParam._6_2_ = 0;
          local_308[0].time = 0;
          local_308[0].pt.x = 0;
          local_308[0].pt.y = 0;
          do {
            uVar29 = (uint)uVar31;
            uVar31 = FUN_1402e94a0();
            bVar9 = uVar31 < uVar6;
            if (uVar31 == uVar6) {
              bVar9 = uVar29 < uVar39;
            }
            if (!bVar9) goto LAB_1401a8454;
            uVar31 = 0;
            BVar28 = PeekMessageW(local_308,(HWND)0x0,0,0,0);
          } while (BVar28 == 0);
          if (local_308[0].message == 0xf) {
            local_1c8[0]._0_8_ = (undefined **)0x0;
            local_1c8[0].right = 0;
            local_1c8[0].bottom = 0;
            BVar28 = GetUpdateRect(local_308[0].hwnd,local_1c8,0);
            if (BVar28 == 0) {
              RedrawWindow(local_308[0].hwnd,(RECT *)0x0,(HRGN)0x0,2);
            }
          }
LAB_1401a8454:
          lVar36 = plVar30[2];
        }
        FUN_14032d0bc(lVar36 + 0x10);
        goto LAB_1401a7f87;
      }
    }
  }
  else {
    if (param_2 == 0x82) {
      SetWindowLongPtrW(param_1,-0x15,0);
      RedrawWindow(param_1,(RECT *)0x0,(HRGN)0x0,2);
      lVar36 = *(longlong *)(lVar2 + 0x70);
      *(undefined8 *)(lVar2 + 0x70) = 0;
      if (lVar36 != 0) {
        *(longlong *)(lVar2 + 0x70) = lVar36;
        *(undefined8 *)(lVar2 + 0x78) = *(undefined8 *)(lVar2 + 0x78);
      }
      plVar3 = (longlong *)plVar30[2];
      *plVar3 = *plVar3 + -1;
      if (*plVar3 == 0) {
        FUN_14032976c(plVar30[2]);
      }
                    /* WARNING: Could not recover jumptable at 0x0001401a7ee8. Too many branches */
                    /* WARNING: Treating indirect jump as call */
      LVar32 = (*(code *)(&DAT_1403b7d68 + *(int *)(&DAT_1403b7d68 + *plVar30 * 4)))
                         (&DAT_1403b7d68,&DAT_1403b7d68 + *(int *)(&DAT_1403b7d68 + *plVar30 * 4));
      return LVar32;
    }
    if (param_2 == 0xfe) {
      local_308[0].message = 2;
      if ((int)param_3 != 1) {
        if ((int)param_3 != 2) {
          pcVar37 = &DAT_1404eb390;
          ppuVar43 = &PTR_s__tmp_mossling_toolchain_cargo_re_1403f30b0;
          uVar33 = 0x28;
LAB_1401a9500:
          FUN_1401af480(pcVar37,uVar33,ppuVar43);
                    /* WARNING: Does not return */
          pcVar5 = (code *)invalidInstructionException();
          (*pcVar5)();
        }
        local_308[0].message = 3;
      }
      local_308[0].time = (DWORD)param_4;
      local_308[0].pt.x = (LONG)((ulonglong)param_4 >> 0x20);
      local_308[0].hwnd = (HWND)CONCAT71(local_308[0].hwnd._1_7_,0x29);
      FUN_14032c7f9(plVar30[2] + 0x10);
LAB_1401a7f87:
      LVar32 = 0;
      RedrawWindow(param_1,(RECT *)0x0,(HRGN)0x0,2);
      goto LAB_1401a8f92;
    }
    if (param_2 != 0xff) goto LAB_1401a7ffd;
    local_308[0].time = 0;
    local_308[0].pt.x = 0;
    local_308[0].pt.y = 0;
    local_308[0]._44_4_ = 0;
    local_308[0].wParam._0_1_ = '\0';
    local_308[0].wParam._1_1_ = 0;
    local_308[0].wParam._2_2_ = 0;
    local_308[0].wParam._4_4_ = 0;
    local_308[0].lParam._0_2_ = 0;
    local_308[0].lParam._2_2_ = 0;
    local_308[0].lParam._4_2_ = 0;
    local_308[0].lParam._6_2_ = 0;
    local_308[0].hwnd = (HWND)0x0;
    local_308[0].message = 0;
    local_308[0]._12_2_ = 0;
    local_308[0]._14_2_ = 0;
    local_1c8[0].left = 0x30;
    UVar27 = GetRawInputData(param_4,0x10000003,local_308,(PUINT)local_1c8,0x18);
    LVar24 = local_308[0].pt.y;
    LVar25 = local_308[0].pt.x;
    DVar1 = local_308[0].time;
    uVar21 = local_308[0].lParam._6_2_;
    uVar20 = local_308[0].lParam._4_2_;
    uVar17 = local_308[0].wParam._4_4_;
    uVar34 = local_308[0].wParam._2_2_;
    uVar12 = local_308[0].wParam._1_1_;
    cVar26 = (char)local_308[0].wParam;
    if (0xfffffffd < UVar27 - 1) goto LAB_1401a8f7d;
    lVar36 = plVar30[2];
    local_308[0].pt.x =
         (LONG)(CONCAT26(local_308[0]._14_2_,CONCAT24(local_308[0]._12_2_,local_308[0].message)) >>
               0x20);
    LVar23 = local_308[0].pt.x;
    local_308[0].time = local_308[0].message;
    DVar22 = local_308[0].time;
    local_308[0].time = DVar1;
    if ((int)local_308[0].hwnd == 1) {
      if ((0x33U >> ((byte)DVar1 & 0x1f) & DVar1 - 0x100 < 6) == 1) {
        uVar39 = (uint)local_308[0].lParam._6_2_;
        if ((ushort)local_308[0].lParam == 0) {
          local_308[0].pt.x = LVar25;
          uVar29 = MapVirtualKeyW(uVar39,4);
        }
        else {
          uVar29 = 0xe000;
          if ((local_308[0].lParam._2_2_ & 2) == 0) {
            uVar29 = (int)(short)(local_308[0].lParam._2_2_ << 0xd) >> 0xf & 0xffffe100;
          }
          uVar29 = (ushort)local_308[0].lParam | uVar29;
          local_308[0].pt.x = LVar25;
        }
        LVar25 = local_308[0].pt.x;
        local_308[0]._12_4_ = CONCAT22(local_308[0]._14_2_,local_308[0]._12_2_);
        if (((uVar29 & 0xffff) != 0xe02a) &&
           (local_308[0]._12_4_ = CONCAT22(local_308[0]._14_2_,local_308[0]._12_2_),
           (uVar29 & 0xffff) != 0xe11d)) {
          if (uVar39 == 0x90) {
            uVar33 = 0x59;
            uVar34 = (short)uVar29;
          }
          else {
            uVar33 = FUN_1402fd21d();
            uVar34 = (undefined2)((ulonglong)uVar33 >> 0x10);
            if (uVar39 == 0x10) {
              iVar38 = 0;
              if (4 < (ushort)uVar33) {
                iVar38 = ((int)uVar33 + 0xfffbU & 0xffff) + 1;
              }
              LVar25 = local_308[0].pt.x;
              local_308[0]._12_4_ = CONCAT22(local_308[0]._14_2_,local_308[0]._12_2_);
              if (9 < iVar38 - 0x56U) {
                local_308[0]._12_4_ = CONCAT22(local_308[0]._14_2_,local_308[0]._12_2_);
                if (iVar38 != 0x65) goto LAB_1401a92e3;
              }
              goto LAB_1401a8f6a;
            }
          }
LAB_1401a92e3:
          local_308[0]._14_2_ = uVar34;
          local_308[0].message = 8;
          local_308[0]._12_2_ = SUB82(uVar33,0);
          local_308[0].wParam._0_1_ = '\0';
          local_308[0].wParam._1_1_ = 0;
          local_308[0].wParam._2_2_ = 0;
          local_308[0].wParam._4_4_ =
               CONCAT31(local_308[0].wParam._5_3_,
                        (char)(0x10000000100 >> ((char)(DVar1 - 0x100) * '\b' & 0x3fU)));
          local_308[0].hwnd = (HWND)CONCAT71(local_308[0].hwnd._1_7_,0x29);
          local_308[0].time = DVar22;
          local_308[0].pt.x = LVar23;
          FUN_14032c7f9(lVar36 + 0x10);
          LVar25 = local_308[0].pt.x;
          local_308[0]._12_4_ = CONCAT22(local_308[0]._14_2_,local_308[0]._12_2_);
        }
      }
    }
    else {
      local_308[0]._12_4_ = CONCAT22(local_308[0]._14_2_,local_308[0]._12_2_);
      if ((int)local_308[0].hwnd == 0) {
        dVar7 = (double)LVar25;
        dVar8 = (double)local_308[0].pt.y;
        local_308[0].wParam._0_1_ = SUB81(dVar8,0);
        uVar10 = (char)local_308[0].wParam;
        local_308[0].wParam._1_1_ = (undefined1)((ulonglong)dVar8 >> 8);
        uVar13 = local_308[0].wParam._1_1_;
        local_308[0].wParam._2_2_ = (ushort)((ulonglong)dVar8 >> 0x10);
        uVar15 = local_308[0].wParam._2_2_;
        local_308[0].wParam._4_4_ = (undefined4)((ulonglong)dVar8 >> 0x20);
        uVar18 = local_308[0].wParam._4_4_;
        local_308[0].time = local_308[0].message;
        local_308[0].wParam._0_1_ = SUB81(dVar7,0);
        cVar11 = (char)local_308[0].wParam;
        local_308[0].wParam._1_1_ = (undefined1)((ulonglong)dVar7 >> 8);
        uVar14 = local_308[0].wParam._1_1_;
        local_308[0].wParam._2_2_ = (ushort)((ulonglong)dVar7 >> 0x10);
        uVar16 = local_308[0].wParam._2_2_;
        local_308[0].wParam._4_4_ = (undefined4)((ulonglong)dVar7 >> 0x20);
        uVar19 = local_308[0].wParam._4_4_;
        if (LVar25 == 0) {
          local_308[0].wParam._0_1_ = cVar26;
          local_308[0].wParam._1_1_ = uVar12;
          local_308[0].wParam._2_2_ = uVar34;
          local_308[0].wParam._4_4_ = uVar17;
          local_308[0].time = DVar1;
          local_308[0].pt.x = LVar25;
          if (local_308[0].pt.y != 0) goto LAB_1401a8e4f;
        }
        else {
          local_308[0].message = 6;
          local_308[0].lParam._0_2_ = 0;
          local_308[0].lParam._2_2_ = 0;
          local_308[0].hwnd._0_1_ = 0x29;
          FUN_14032c7f9(lVar36 + 0x10);
          if (LVar24 != 0) {
LAB_1401a8e4f:
            local_308[0].hwnd._0_1_ = 0x29;
            local_308[0].lParam._2_2_ = 0;
            local_308[0].lParam._0_2_ = 1;
            local_308[0].message = 6;
            local_308[0].wParam._0_1_ = uVar10;
            local_308[0].wParam._1_1_ = uVar13;
            local_308[0].wParam._2_2_ = uVar15;
            local_308[0].wParam._4_4_ = uVar18;
            local_308[0].time = DVar22;
            local_308[0].pt.x = LVar23;
            FUN_14032c7f9(lVar36 + 0x10,local_308);
          }
          local_308[0].message = 4;
          local_308[0].lParam._0_2_ = SUB82(dVar8,0);
          local_308[0].lParam._4_2_ = (ushort)((ulonglong)dVar8 >> 0x20);
          local_308[0].lParam._6_2_ = (ushort)((ulonglong)dVar8 >> 0x30);
          local_308[0].hwnd = (HWND)CONCAT71(local_308[0].hwnd._1_7_,0x29);
          local_308[0].wParam._0_1_ = cVar11;
          local_308[0].wParam._1_1_ = uVar14;
          local_308[0].wParam._2_2_ = uVar16;
          local_308[0].wParam._4_4_ = uVar19;
          local_308[0].lParam._2_2_ = uVar15;
          local_308[0].time = DVar22;
          local_308[0].pt.x = LVar23;
          FUN_14032c7f9(lVar36 + 0x10);
        }
        if ((uVar20 >> 10 & 1) != 0) {
          fVar44 = (float)(int)(short)uVar21 / 120.0;
          local_308[0].message = 0;
          local_308[0]._12_2_ = 0;
          local_308[0]._14_2_ = 0;
          local_308[0].wParam._0_1_ = SUB41(fVar44,0);
          local_308[0].wParam._1_1_ = (undefined1)((uint)fVar44 >> 8);
          local_308[0].wParam._2_2_ = (ushort)((uint)fVar44 >> 0x10);
          local_308[0].hwnd = (HWND)CONCAT71(local_308[0].hwnd._1_7_,0x29);
          local_308[0].time = DVar22;
          local_308[0].pt.x = LVar23;
          FUN_14032c7f9(lVar36 + 0x10);
        }
        iVar38 = 0x10000;
        if ((uVar20 & 8) == 0) {
          iVar38 = 0x20000;
        }
        iVar40 = 0;
        lVar41 = 0;
        if ((uVar20 & 4) != 0) {
          iVar38 = iVar40;
        }
        iVar42 = 0x100;
        if ((uVar20 & 0x20) == 0) {
          iVar42 = 0x200;
        }
        if ((uVar20 & 0x10) != 0) {
          iVar42 = iVar40;
        }
        iVar35 = ((uVar20 & 2) == 0) + 1;
        if ((uVar20 & 1) != 0) {
          iVar35 = iVar40;
        }
        local_1c8[0].left._2_1_ = (char)((uint)iVar38 >> 0x10);
        local_1c8[0].left._0_2_ = (ushort)iVar35 | (ushort)iVar42;
        do {
          cVar26 = *(char *)((longlong)&local_1c8[0].left + lVar41);
          if (cVar26 != '\x02') {
            local_308[0]._12_4_ = (int)lVar41 + 1;
            local_308[0].message = 7;
            local_308[0].hwnd = (HWND)CONCAT71(local_308[0].hwnd._1_7_,0x29);
            local_308[0].wParam._0_1_ = cVar26;
            local_308[0].time = DVar22;
            local_308[0].pt.x = LVar23;
            FUN_14032c7f9(lVar36 + 0x10);
          }
          lVar41 = lVar41 + 1;
          LVar25 = local_308[0].pt.x;
        } while (lVar41 != 3);
      }
    }
LAB_1401a8f6a:
    local_308[0].pt.x = LVar25;
    RedrawWindow(param_1,(RECT *)0x0,(HRGN)0x0,2);
  }
LAB_1401a8f7d:
  LVar32 = DefWindowProcW(param_1,param_2,(WPARAM)param_3,(LPARAM)param_4);
LAB_1401a8f92:
  lVar36 = *(longlong *)(lVar2 + 0x70);
  *(undefined8 *)(lVar2 + 0x70) = 0;
  if (lVar36 == 0) {
    return LVar32;
  }
  *(longlong *)(lVar2 + 0x70) = lVar36;
  *(undefined8 *)(lVar2 + 0x78) = *(undefined8 *)(lVar2 + 0x78);
  return -1;
}

