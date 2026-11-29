
ulonglong FUN_140199a76(undefined8 param_1,undefined1 *param_2,undefined8 param_3,char param_4)

{
  int *piVar1;
  double dVar2;
  double dVar3;
  double dVar4;
  double dVar5;
  undefined2 uVar6;
  undefined2 uVar7;
  ulonglong _Size;
  longlong lVar8;
  double *pdVar9;
  code *pcVar10;
  undefined8 uVar11;
  undefined8 uVar12;
  undefined8 uVar13;
  char cVar14;
  undefined1 uVar15;
  int iVar16;
  undefined4 uVar17;
  longlong lVar18;
  ulonglong uVar19;
  undefined8 *puVar20;
  char *pcVar21;
  void *pvVar22;
  undefined4 *puVar23;
  char *pcVar24;
  char *pcVar25;
  undefined1 uVar26;
  longlong *plVar27;
  undefined1 *puVar28;
  char cVar29;
  uint uVar30;
  char *pcVar31;
  char *pcVar32;
  longlong *plVar33;
  undefined8 uVar34;
  char cVar35;
  undefined1 *puVar36;
  undefined1 *puVar37;
  undefined1 *puVar38;
  undefined1 *puVar39;
  undefined1 *puVar40;
  undefined1 *puVar41;
  undefined1 *puVar42;
  undefined8 unaff_RBP;
  undefined8 unaff_RSI;
  longlong *plVar43;
  undefined8 *puVar44;
  undefined7 uVar47;
  undefined8 uVar45;
  undefined8 *puVar46;
  undefined4 uVar48;
  double *pdVar49;
  longlong lVar50;
  undefined8 in_R10;
  undefined1 uVar51;
  uint uVar52;
  undefined8 in_R11;
  char cVar53;
  char *unaff_R12;
  undefined8 uVar54;
  byte bVar55;
  char *unaff_R13;
  longlong lVar56;
  byte bVar57;
  char *pcVar58;
  byte bVar59;
  char *pcVar60;
  bool bVar61;
  undefined1 auVar62 [16];
  undefined1 auVar63 [16];
  undefined1 auVar64 [16];
  undefined1 auVar65 [16];
  undefined1 auVar66 [16];
  undefined1 auVar67 [16];
  undefined1 auVar68 [16];
  undefined8 uVar70;
  undefined1 auVar69 [16];
  undefined4 unaff_XMM6_Da;
  undefined4 unaff_XMM6_Db;
  undefined4 unaff_XMM6_Dc;
  undefined4 unaff_XMM6_Dd;
  undefined8 uStackX_8;
  undefined8 auStackX_10 [3];
  undefined1 uStack00000000000000b8;
  undefined1 uStack00000000000000c0;
  undefined1 uStack00000000000000c8;
  undefined1 uStack00000000000000d0;
  undefined1 uStack00000000000000d8;
  undefined1 uStack00000000000000e0;
  undefined1 uStack00000000000000e8;
  undefined1 uStack00000000000000f0;
  undefined1 uStack00000000000000f8;
  undefined1 uStack0000000000000100;
  undefined1 uStack0000000000000108;
  undefined1 uStack0000000000000110;
  undefined1 uStack0000000000000118;
  undefined1 uStack0000000000000120;
  undefined1 uStack0000000000000128;
  undefined1 uStack0000000000000130;
  undefined1 uStack0000000000000140;
  undefined1 uStack0000000000000148;
  undefined1 uStack0000000000000150;
  undefined1 uStack0000000000000178;
  undefined1 uStack0000000000000180;
  undefined1 uStack0000000000000183;
  undefined1 uStack0000000000000188;
  undefined1 uStack0000000000000190;
  undefined1 uStack0000000000000198;
  undefined1 uStack00000000000001a0;
  undefined1 uStack00000000000001a1;
  undefined1 uStack00000000000001a2;
  undefined1 uStack00000000000001a6;
  undefined1 uStack00000000000001a8;
  undefined1 uStack00000000000001a9;
  undefined1 uStack00000000000001aa;
  undefined1 uStack00000000000001ad;
  undefined1 uStack00000000000001af;
  undefined1 uStack00000000000001b0;
  undefined1 uStack00000000000001b2;
  undefined1 uStack00000000000001ba;
  undefined1 uStack00000000000001c2;
  undefined1 uStack00000000000001c8;
  undefined1 uStack00000000000001ca;
  undefined1 uStack00000000000001d0;
  undefined1 uStack00000000000001d8;
  undefined1 uStack00000000000001e0;
  undefined1 uStack00000000000001e4;
  undefined1 uStack00000000000001e8;
  undefined1 uStack00000000000001f0;
  undefined1 uStack00000000000001f8;
  undefined1 uStack0000000000000200;
  undefined1 uStack0000000000000208;
  undefined1 uStack0000000000000210;
  undefined1 uStack0000000000000218;
  undefined8 uStack_48;
  
  uStack_48 = 0x140199a8c;
  lVar18 = FUN_1403a68c0();
  lVar18 = -lVar18;
  *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x3910) = unaff_XMM6_Da;
  *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x3914) = unaff_XMM6_Db;
  *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x3918) = unaff_XMM6_Dc;
  *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x391c) = unaff_XMM6_Dd;
  if (*(longlong *)(param_2 + 0x1d8) - 8U < 0xe) {
    plVar43 = *(longlong **)(param_2 + 0x1d0);
    uVar47 = (undefined7)((ulonglong)unaff_RBP >> 8);
    switch(*(longlong *)(param_2 + 0x1d8)) {
    case 8:
      if (*plVar43 == 0x7070615f74697571) {
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199af8;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
        plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1b28);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199b10;
        memcpy(plVar43,param_2 + 0x200,400);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
             *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
             *(undefined8 *)(param_2 + 0x3a0);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199b4c;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0xa18),param_2 + 0x200,400);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199b5f;
        FUN_14005ef7c((int *)((longlong)register0x00000020 + lVar18 + 0x980),param_2);
        if (*(int *)((longlong)register0x00000020 + lVar18 + 0x980) == -1) {
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x580) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x998);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x588) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x9a0);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x570) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x988);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x578) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x990);
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xb98);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x568) = 1;
          uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0xba0);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
               *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0xba4);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b2e9;
          FUN_14004b9b3(plVar43,uVar34);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        }
        else {
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199b76;
          FUN_140196f37((longlong)register0x00000020 + lVar18 + 0x980);
          *(undefined1 *)((longlong)register0x00000020 + lVar18 + 0x568) = 0xff;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199b89;
          FUN_14014b116(plVar43);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        }
LAB_14019bf46:
        *(undefined8 *)(puVar41 + -8) = 0x14019bf4b;
        FUN_14002ec8c(param_2 + 0x390);
        goto LAB_14019d57f;
      }
      break;
    case 9:
      if ((char)plVar43[1] != 'e' || *plVar43 != 0x746174735f746567) {
        if ((char)plVar43[1] != 'k' || *plVar43 != 0x6e696c5f6e65706f) break;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199ee6;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
        plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1b28);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199efe;
        memcpy(plVar43,param_2 + 0x200,400);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
             *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
             *(undefined8 *)(param_2 + 0x3a0);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199f33;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0xa18),param_2,0x200);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199f49;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x568),param_2 + 0x200,400);
        puVar20 = (undefined8 *)((longlong)auStackX_10 + lVar18 + -0x10);
        *(undefined8 *)((longlong)auStackX_10 + lVar18) = *(undefined8 *)(param_2 + 0x3a0);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *puVar20 = *(undefined8 *)(param_2 + 0x390);
        puVar20[1] = uVar34;
        *(undefined8 *)(&uStack00000000000001b0 + lVar18) = 0;
        *(undefined **)(&uStack0000000000000180 + lVar18) = &DAT_1403f5edd;
        *(undefined8 *)(&uStack0000000000000188 + lVar18) = 9;
        *(char **)(&uStack0000000000000190 + lVar18) = "url";
        *(undefined8 *)(&uStack0000000000000198 + lVar18) = 3;
        *(void **)(&uStack00000000000001a0 + lVar18) =
             (void *)((longlong)register0x00000020 + lVar18 + 0xa18);
        *(undefined8 **)(&uStack00000000000001a8 + lVar18) = puVar20;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199fb2;
        FUN_1400dc48f(&uStack00000000000000e0 + lVar18);
        puVar37 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        puVar39 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        puVar40 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        if ((&uStack00000000000000e0)[lVar18] != -1) {
          *(undefined8 *)(&uStack0000000000000198 + lVar18) =
               *(undefined8 *)(&uStack00000000000000f0 + lVar18);
          *(undefined8 *)(&uStack00000000000001a0 + lVar18) =
               *(undefined8 *)(&uStack00000000000000f8 + lVar18);
          *(undefined8 *)(&uStack0000000000000188 + lVar18) =
               *(undefined8 *)(&uStack00000000000000e0 + lVar18);
          *(undefined8 *)(&uStack0000000000000190 + lVar18) =
               *(undefined8 *)(&uStack00000000000000e8 + lVar18);
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x6e8);
          *(undefined8 *)(&uStack0000000000000180 + lVar18) = 1;
          uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f0);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
               *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f4);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
          goto LAB_14019b65f;
        }
        uVar34 = *(undefined8 *)(&uStack00000000000000e8 + lVar18);
        plVar43 = *(longlong **)(&uStack00000000000000f0 + lVar18);
        uVar19 = *(ulonglong *)(&uStack00000000000000f8 + lVar18);
        lVar56 = 0;
LAB_14019b58e:
        if (lVar56 != 0x20) {
          _Size = *(ulonglong *)((longlong)&DAT_140475dd8 + lVar56);
          if (uVar19 < _Size) goto LAB_14019b5b6;
          pvVar22 = *(void **)((longlong)&PTR_s_https___gitee_com_chingyim_clack_140475dd0 + lVar56)
          ;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b5ae;
          iVar16 = memcmp(pvVar22,plVar43,_Size);
          if (iVar16 != 0) goto LAB_14019b5b6;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ca48;
          FUN_1402edbe0(&uStack0000000000000180 + lVar18,"cmd",3);
          *(undefined **)((longlong)register0x00000020 + lVar18 + 0x398) = &DAT_140475e08;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3a0) = 2;
          *(undefined **)((longlong)register0x00000020 + lVar18 + 0x3a8) = &DAT_140475e0a;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3b0) = 5;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3b8) = 1;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3c0) = 0;
          *(longlong **)((longlong)register0x00000020 + lVar18 + 0x3c8) = plVar43;
          *(ulonglong *)((longlong)register0x00000020 + lVar18 + 0x3d0) = uVar19;
          lVar56 = 0;
          do {
            uVar45 = *(undefined8 *)((longlong)register0x00000020 + lVar56 + lVar18 + 0x398);
            uVar54 = *(undefined8 *)((longlong)register0x00000020 + lVar56 + lVar18 + 0x3a0);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019cac1;
            FUN_1402edb20(&uStack0000000000000180 + lVar18,uVar45,uVar54);
            lVar56 = lVar56 + 0x10;
          } while (lVar56 != 0x40);
          piVar1 = (int *)((longlong)auStackX_10 + lVar18 + 0x50);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019cae6;
          FUN_1402f1820(piVar1,&uStack0000000000000180 + lVar18);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019caee;
          FUN_14019f7c9(&uStack0000000000000180 + lVar18);
          if (*piVar1 == 2) {
            uVar19 = *(ulonglong *)((longlong)auStackX_10 + lVar18 + 0x58);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019cb0b;
            puVar20 = (undefined8 *)FUN_1402c74e0(0,0x15);
            if (puVar20 == (undefined8 *)0x0) {
              uVar34 = 0x15;
              goto LAB_14019d92e;
            }
            *puVar20 = 0x89e695b3e6a097e6;
            puVar20[1] = 0xe88fb5e680bce593;
            *(undefined8 *)((longlong)puVar20 + 0xd) = 0xa899e588a7e88fb5;
            if ((1 < ((uint)uVar19 & 3) - 2) && ((uVar19 & 3) != 0)) {
              pcVar10 = *(code **)(uVar19 + 0x17);
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019cb4a;
              (*pcVar10)(uVar19 - 1);
            }
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019cb61;
            FUN_140257206(uVar34,plVar43,1,1);
            uVar45 = 0x15;
            goto LAB_14019ba79;
          }
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ce9b;
          FUN_14019f8b7((longlong)auStackX_10 + lVar18 + 0x50);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ceb2;
          FUN_140257206(uVar34,plVar43,1,1);
LAB_14019ceb2:
          puVar40[0x3c8] = 0xff;
          goto LAB_14019cfe5;
        }
        uVar45 = 0x18;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ba3c;
        puVar20 = (undefined8 *)FUN_1402c74e0(0,0x18);
        puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        if (puVar20 == (undefined8 *)0x0) goto LAB_14019d885;
        *puVar20 = 0xaee88185e58db8e4;
        puVar20[1] = 0xe880bce59389e6b8;
        puVar20[2] = 0x809de5b09ce5a5af;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ba79;
        FUN_140257206(uVar34,plVar43,1,1);
LAB_14019ba79:
        *(undefined8 *)(&uStack00000000000000e0 + lVar18) = uVar45;
        *(undefined8 **)(&uStack00000000000000e8 + lVar18) = puVar20;
        *(undefined8 *)(&uStack00000000000000f0 + lVar18) = uVar45;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ba9c;
        FUN_14004b888(&uStack0000000000000180 + lVar18);
        cVar14 = (&uStack0000000000000180)[lVar18];
        if (cVar14 == -1) {
          puVar20 = (undefined8 *)(&uStack0000000000000180 + lVar18);
          *(undefined8 *)(&uStack0000000000000120 + lVar18) =
               *(undefined8 *)(&uStack0000000000000188 + lVar18);
          puVar44 = (undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50);
          *puVar44 = 0;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = 1;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60) = 0;
          *(undefined8 *)(&uStack0000000000000190 + lVar18) = 0x60000020;
          *puVar20 = puVar44;
          goto LAB_14019cf6a;
        }
LAB_14019c8b3:
        *(undefined4 *)(puVar39 + 0xa3) = *(undefined4 *)(puVar39 + 0x1c4);
        *(undefined4 *)(puVar39 + 0xa0) = *(undefined4 *)(puVar39 + 0x1c1);
        plVar43 = *(longlong **)(puVar39 + 0x1c8);
        *(undefined8 *)(puVar39 + 0x100) = *(undefined8 *)(puVar39 + 0x1d0);
        *(undefined8 *)(puVar39 + 0x108) = *(undefined8 *)(puVar39 + 0x1d8);
        puVar41 = puVar39;
LAB_14019cfa8:
        puVar41[0x3c8] = cVar14;
        *(undefined4 *)(puVar41 + 0x3c9) = *(undefined4 *)(puVar41 + 0xa0);
        *(undefined4 *)(puVar41 + 0x3cc) = *(undefined4 *)(puVar41 + 0xa3);
        *(longlong **)(puVar41 + 0x3d0) = plVar43;
        *(undefined8 *)(puVar41 + 0x3d8) = *(undefined8 *)(puVar41 + 0x100);
        *(undefined8 *)(puVar41 + 0x3e0) = *(undefined8 *)(puVar41 + 0x108);
        puVar40 = puVar41;
LAB_14019cfe5:
        *(undefined8 *)(puVar40 + -8) = 0x14019cffa;
        FUN_14014b116(puVar40 + 0x5a8,puVar40 + 0x3c8);
LAB_14019cffa:
        puVar28 = puVar40 + 0x40;
        goto LAB_14019d572;
      }
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a5fe;
      memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
      plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1b28);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a616;
      memcpy(plVar43,param_2 + 0x200,400);
      uVar34 = *(undefined8 *)(param_2 + 0x398);
      *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
           *(undefined8 *)(param_2 + 0x390);
      *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
      *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
           *(undefined8 *)(param_2 + 0x3a0);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a64b;
      memcpy((void *)((longlong)register0x00000020 + lVar18 + 0xa18),param_2,0x200);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a661;
      memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x568),param_2 + 0x200,400);
      *(undefined8 *)(&uStack0000000000000130 + lVar18) = *(undefined8 *)(param_2 + 0x3a0);
      uVar34 = *(undefined8 *)(param_2 + 0x398);
      *(undefined8 *)(&uStack0000000000000120 + lVar18) = *(undefined8 *)(param_2 + 0x390);
      *(undefined8 *)(&uStack0000000000000128 + lVar18) = uVar34;
      *(undefined8 *)(&uStack00000000000001b0 + lVar18) = 0;
      *(undefined **)(&uStack0000000000000180 + lVar18) = &DAT_1403f5e68;
      *(undefined8 *)(&uStack0000000000000188 + lVar18) = 9;
      *(char **)(&uStack0000000000000190 + lVar18) = "state";
      *(undefined8 *)(&uStack0000000000000198 + lVar18) = 5;
      *(void **)(&uStack00000000000001a0 + lVar18) =
           (void *)((longlong)register0x00000020 + lVar18 + 0xa18);
      *(undefined1 **)(&uStack00000000000001a8 + lVar18) = &uStack0000000000000120 + lVar18;
      pcVar24 = (char *)((longlong)auStackX_10 + lVar18 + -0x10);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a6ca;
      FUN_14019d9f4(pcVar24);
      if (*pcVar24 == -1) {
        lVar56 = *(longlong *)((longlong)auStackX_10 + lVar18 + -8);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b30a;
        FUN_140293273((int *)((longlong)register0x00000020 + lVar18 + 0x388),lVar56 + 0x20);
        lVar50 = *(longlong *)((longlong)register0x00000020 + lVar18 + 0x390);
        uVar47 = (undefined7)((ulonglong)param_2 >> 8);
        uVar19 = CONCAT71(uVar47,*(undefined1 *)((longlong)register0x00000020 + lVar18 + 0x398));
        if (*(int *)((longlong)register0x00000020 + lVar18 + 0x388) == 1) {
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b325;
          FUN_14024ca22(lVar50,uVar19 & 0xffffffff);
          uVar34 = 0x18;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b337;
          puVar20 = (undefined8 *)FUN_1402c74e0(0,0x18);
          puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          if (puVar20 == (undefined8 *)0x0) {
LAB_14019d885:
            uVar34 = 0x18;
LAB_14019d92e:
            *(undefined8 *)(puVar28 + -8) = 0x14019d933;
            FUN_140002886(1,uVar34);
                    /* WARNING: Does not return */
            pcVar10 = (code *)invalidInstructionException();
            (*pcVar10)();
          }
          *puVar20 = 0x73676e6974746553;
          puVar20[1] = 0x616e752065726120;
          puVar20[2] = 0x656c62616c696176;
          uVar45 = 0x18;
LAB_14019c2c2:
          *(undefined8 *)(puVar41 + 0x100) = uVar34;
          *(undefined8 **)(puVar41 + 0x108) = puVar20;
          *(undefined8 *)(puVar41 + 0x110) = uVar45;
          *(undefined8 *)(puVar41 + -8) = 0x14019c2e5;
          FUN_14004b888(puVar41 + 0xa0);
          cVar14 = puVar41[0xa0];
          if (cVar14 == -1) {
            *(undefined8 *)(puVar41 + 0x1a0) = *(undefined8 *)(puVar41 + 0xa8);
            *(undefined8 *)(puVar41 + 0x40) = 0;
            *(undefined8 *)(puVar41 + 0x48) = 1;
            *(undefined8 *)(puVar41 + 0x50) = 0;
            *(undefined8 *)(puVar41 + 0xb0) = 0x60000020;
            *(longlong *)(puVar41 + 0xa0) = (longlong)auStackX_10 + lVar18 + -0x10;
            *(undefined ***)(puVar41 + 0xa8) = &PTR_DAT_140476280;
            *(undefined8 *)(puVar41 + -8) = 0x14019c35f;
            cVar14 = FUN_1402b1ef6();
            if (cVar14 != '\0') {
LAB_14019d5a5:
              *(undefined ***)(puVar41 + 0x20) = &PTR_s__rustc_0ef1bc386059596dada8fb65b_1404ea830;
              *(undefined8 *)(puVar41 + -8) = 0x14019d5ce;
              FUN_1401b2660("a Display implementation returned an error unexpectedly",0x37,
                            puVar41 + 0x35,&DAT_140475060);
                    /* WARNING: Does not return */
              pcVar10 = (code *)invalidInstructionException();
              (*pcVar10)();
            }
            plVar43 = *(longlong **)(puVar41 + 0x40);
            *(undefined8 *)(puVar41 + 0x180) = *(undefined8 *)(puVar41 + 0x48);
            *(undefined8 *)(puVar41 + 0x188) = *(undefined8 *)(puVar41 + 0x50);
            *(undefined8 *)(puVar41 + -8) = 0x14019c388;
            FUN_14002e71d(puVar41 + 0x1a0);
            cVar14 = '\x03';
          }
          else {
            *(undefined4 *)(puVar41 + 0x43) = *(undefined4 *)(puVar41 + 0xa4);
            *(undefined4 *)(puVar41 + 0x40) = *(undefined4 *)(puVar41 + 0xa1);
            plVar43 = *(longlong **)(puVar41 + 0xa8);
            *(undefined8 *)(puVar41 + 0x180) = *(undefined8 *)(puVar41 + 0xb0);
            *(undefined8 *)(puVar41 + 0x188) = *(undefined8 *)(puVar41 + 0xb8);
          }
          puVar41[0x1c8] = cVar14;
          *(undefined4 *)(puVar41 + 0x1c9) = *(undefined4 *)(puVar41 + 0x40);
          *(undefined4 *)(puVar41 + 0x1cc) = *(undefined4 *)(puVar41 + 0x43);
          *(longlong **)(puVar41 + 0x1d0) = plVar43;
          *(undefined8 *)(puVar41 + 0x1d8) = *(undefined8 *)(puVar41 + 0x180);
          *(undefined8 *)(puVar41 + 0x1e0) = *(undefined8 *)(puVar41 + 0x188);
          *(undefined8 *)(puVar41 + 0x1c0) = 0xffffffffffffffff;
          puVar40 = puVar41;
        }
        else {
          uVar48 = *(undefined4 *)(lVar50 + 0x2a);
          uVar6 = *(undefined2 *)(lVar50 + 0x2e);
          uVar51 = *(undefined1 *)(lVar50 + 0x30);
          *(undefined2 *)((longlong)auStackX_10 + lVar18 + -0x14) = *(undefined2 *)(lVar50 + 0x28);
          uVar34 = *(undefined8 *)(lVar50 + 8);
          *(longlong *)(&uStack00000000000000b8 + lVar18) = lVar56;
          uVar7 = *(undefined2 *)(lVar50 + 0x31);
          uVar26 = *(undefined1 *)(lVar50 + 0x33);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + 0x38) = *(undefined4 *)(lVar50 + 0x34);
          lVar56 = (longlong)auStackX_10 + lVar18 + 0x58;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b85a;
          FUN_1401ee530(lVar56,lVar50 + 0x10);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + 0x72) = uVar48;
          *(undefined2 *)((longlong)auStackX_10 + lVar18 + 0x76) = uVar6;
          *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x78) = uVar51;
          *(undefined2 *)((longlong)auStackX_10 + lVar18 + 0x70) =
               *(undefined2 *)((longlong)auStackX_10 + lVar18 + -0x14);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50) = uVar34;
          *(undefined2 *)((longlong)auStackX_10 + lVar18 + 0x79) = uVar7;
          lVar8 = *(longlong *)(&uStack00000000000000b8 + lVar18);
          *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x14) = uVar26;
          *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x7b) = uVar26;
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + 0x7c) =
               *(undefined4 *)((longlong)auStackX_10 + lVar18 + 0x38);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b8a1;
          FUN_14024ca22(lVar50,uVar19 & 0xffffffff);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b8b8;
          FUN_140293273((int *)((longlong)register0x00000020 + lVar18 + 0x388),lVar8 + 0xf8);
          lVar50 = *(longlong *)((longlong)register0x00000020 + lVar18 + 0x390);
          uVar19 = CONCAT71(uVar47,*(undefined1 *)((longlong)register0x00000020 + lVar18 + 0x398));
          if (*(int *)((longlong)register0x00000020 + lVar18 + 0x388) == 1) {
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b8d7;
            FUN_14024ca22(lVar50,uVar19 & 0xffffffff);
            uVar34 = 0x1a;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b8e9;
            puVar20 = (undefined8 *)FUN_1402c74e0(0,0x1a);
            puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            if (puVar20 == (undefined8 *)0x0) {
LAB_14019d8ac:
              uVar34 = 0x1a;
              goto LAB_14019d92e;
            }
            *(undefined8 *)((longlong)puVar20 + 10) = 0x616e752073692065;
            *(undefined8 *)((longlong)puVar20 + 0x12) = 0x656c62616c696176;
            *puVar20 = 0x7473207475706e49;
            puVar20[1] = 0x7520736920657461;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b914;
            FUN_1402b242b(lVar56);
            puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            uVar45 = 0x1a;
            goto LAB_14019c2c2;
          }
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x38) = *(undefined8 *)(lVar50 + 0x70);
          uVar34 = *(undefined8 *)(lVar50 + 0x10);
          uVar45 = *(undefined8 *)(lVar50 + 0x18);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c0da;
          FUN_14037cc84(&uStack0000000000000180 + lVar18,uVar34,uVar45);
          uVar34 = *(undefined8 *)(lVar50 + 0x28);
          uVar45 = *(undefined8 *)(lVar50 + 0x30);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c0f2;
          FUN_14037cc84(&uStack00000000000000e0 + lVar18,uVar34,uVar45);
          uVar54 = *(undefined8 *)(lVar50 + 0x78);
          uVar70 = *(undefined8 *)(lVar50 + 0x80);
          uVar34 = *(undefined8 *)(lVar50 + 0x40);
          uVar45 = *(undefined8 *)(lVar50 + 0x48);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c110;
          FUN_140129c9c(&uStack00000000000001b0 + lVar18,uVar34,uVar45);
          uVar48 = *(undefined4 *)(lVar50 + 0x88);
          uVar17 = *(undefined4 *)(lVar50 + 0x68);
          uVar34 = *(undefined8 *)(lVar50 + 0x58);
          uVar45 = *(undefined8 *)(lVar50 + 0x60);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c133;
          FUN_140005a00((undefined8 *)((longlong)register0x00000020 + lVar18 + 0x388),uVar34,uVar45)
          ;
          *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x3a0) = uVar17;
          *(undefined8 *)(&uStack00000000000001e8 + lVar18) =
               *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x38);
          *(undefined8 *)(&uStack0000000000000198 + lVar18) =
               *(undefined8 *)(&uStack00000000000000e0 + lVar18);
          *(undefined8 *)(&uStack00000000000001a0 + lVar18) =
               *(undefined8 *)(&uStack00000000000000e8 + lVar18);
          *(undefined8 *)(&uStack00000000000001a8 + lVar18) =
               *(undefined8 *)(&uStack00000000000000f0 + lVar18);
          *(undefined8 *)(&uStack00000000000001f0 + lVar18) = uVar54;
          *(undefined8 *)(&uStack00000000000001f8 + lVar18) = uVar70;
          *(undefined4 *)(&uStack0000000000000200 + lVar18) = uVar48;
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x390);
          *(undefined8 *)(&uStack00000000000001c8 + lVar18) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x388);
          *(undefined8 *)(&uStack00000000000001d0 + lVar18) = uVar34;
          *(undefined8 *)(&uStack00000000000001d8 + lVar18) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x398);
          *(undefined4 *)(&uStack00000000000001e0 + lVar18) =
               *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x3a0);
          *(undefined4 *)(&uStack00000000000001e4 + lVar18) =
               *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x3a4);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c18e;
          FUN_14024ca22(lVar50,uVar19 & 0xffffffff);
          cVar14 = *(char *)(lVar8 + 0x1d5);
          bVar61 = true;
          if (*(char *)((longlong)auStackX_10 + lVar18 + 0x7c) == '\0') {
            bVar61 = *(char *)(lVar8 + 0x1d4) != '\0';
          }
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c1c4;
          FUN_140129b88(&uStack0000000000000180 + lVar18,
                        *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x14),cVar14 != '\0',
                        bVar61);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c1d0;
          puVar23 = (undefined4 *)FUN_1402c74e0(0,6);
          puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          puVar40 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          if (puVar23 == (undefined4 *)0x0) {
            uVar34 = 6;
            goto LAB_14019d92e;
          }
          *(undefined2 *)(puVar23 + 1) = 0x3233;
          *puVar23 = 0x2e322e30;
          uVar34 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50);
          uVar45 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58);
          uVar54 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60);
          uVar70 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68);
          uVar11 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x78);
          *(undefined8 *)(&uStack0000000000000100 + lVar18) =
               *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x70);
          *(undefined8 *)(&uStack0000000000000108 + lVar18) = uVar11;
          *(undefined8 *)(&uStack00000000000000f0 + lVar18) = uVar54;
          *(undefined8 *)(&uStack00000000000000f8 + lVar18) = uVar70;
          *(undefined8 *)(&uStack00000000000000e0 + lVar18) = uVar34;
          *(undefined8 *)(&uStack00000000000000e8 + lVar18) = uVar45;
          lVar56 = *(longlong *)(&uStack0000000000000180 + lVar18);
          uVar34 = *(undefined8 *)(&uStack0000000000000188 + lVar18);
          puVar20 = *(undefined8 **)(&uStack0000000000000190 + lVar18);
          uVar45 = *(undefined8 *)(&uStack0000000000000198 + lVar18);
          puVar44 = (undefined8 *)(&uStack00000000000001a0 + lVar18);
          puVar46 = (undefined8 *)((longlong)register0x00000020 + lVar18 + 0x388);
          for (lVar50 = 0xd; lVar50 != 0; lVar50 = lVar50 + -1) {
            *puVar46 = *puVar44;
            puVar44 = puVar44 + 1;
            puVar46 = puVar46 + 1;
          }
          if (lVar56 == -1) goto LAB_14019c2c2;
          *(longlong *)(&uStack0000000000000180 + lVar18) = lVar56;
          *(undefined8 *)(&uStack0000000000000188 + lVar18) = uVar34;
          *(undefined8 **)(&uStack0000000000000190 + lVar18) = puVar20;
          *(undefined8 *)(&uStack0000000000000198 + lVar18) = uVar45;
          plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x388);
          plVar33 = (longlong *)(&uStack00000000000001a0 + lVar18);
          for (lVar56 = 0xd; lVar56 != 0; lVar56 = lVar56 + -1) {
            *plVar33 = *plVar43;
            plVar43 = plVar43 + 1;
            plVar33 = plVar33 + 1;
          }
          *(undefined8 *)(&uStack0000000000000208 + lVar18) = 6;
          *(undefined4 **)(&uStack0000000000000210 + lVar18) = puVar23;
          *(undefined8 *)(&uStack0000000000000218 + lVar18) = 6;
          uVar34 = *(undefined8 *)(&uStack00000000000000e8 + lVar18);
          uVar45 = *(undefined8 *)(&uStack00000000000000f0 + lVar18);
          uVar54 = *(undefined8 *)(&uStack00000000000000f8 + lVar18);
          uVar70 = *(undefined8 *)(&uStack0000000000000100 + lVar18);
          uVar11 = *(undefined8 *)(&uStack0000000000000108 + lVar18);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x220) =
               *(undefined8 *)(&uStack00000000000000e0 + lVar18);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x228) = uVar34;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x230) = uVar45;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x238) = uVar54;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x240) = uVar70;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x248) = uVar11;
        }
        *(undefined8 *)(puVar40 + -8) = 0x14019c3e2;
        FUN_14019da43(puVar40 + 0x5a8,puVar40 + 0x1c0);
      }
      else {
        puVar20 = (undefined8 *)((longlong)auStackX_10 + lVar18 + -0x10);
        uVar34 = *puVar20;
        uVar45 = puVar20[1];
        uVar54 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 8);
        *(undefined8 *)(&uStack0000000000000198 + lVar18) =
             *(undefined8 *)((longlong)auStackX_10 + lVar18);
        *(undefined8 *)(&uStack00000000000001a0 + lVar18) = uVar54;
        *(undefined8 *)(&uStack0000000000000188 + lVar18) = uVar34;
        *(undefined8 *)(&uStack0000000000000190 + lVar18) = uVar45;
        uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x6e8);
        *(undefined8 *)(&uStack0000000000000180 + lVar18) = 1;
        uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f0);
        *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
             *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f4);
        *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a71e;
        FUN_14004b9b3(plVar43,uVar34);
        puVar40 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
      }
      puVar28 = puVar40 + 0x160;
      goto LAB_14019d572;
    case 10:
      if ((short)plVar43[1] == 0x6761 && *plVar43 == 0x72645f6e69676562) {
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199bcc;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
        plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1b28);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199be4;
        memcpy(plVar43,param_2 + 0x200,400);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
             *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
             *(undefined8 *)(param_2 + 0x3a0);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199c19;
        memcpy(&uStack0000000000000180 + lVar18,param_2,0x200);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199c2f;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x388),param_2 + 0x200,400);
        *(undefined8 *)(&uStack0000000000000150 + lVar18) = *(undefined8 *)(param_2 + 0x3a0);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)(&uStack0000000000000140 + lVar18) = *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)(&uStack0000000000000148 + lVar18) = uVar34;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199c62;
        FUN_14019f90b((int *)((longlong)register0x00000020 + lVar18 + 0xa18),param_2);
        if (*(int *)((longlong)register0x00000020 + lVar18 + 0xa18) == -1) {
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa20);
          uVar45 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa28);
          uVar54 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa38);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa30);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x70) = uVar54;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = uVar34;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60) = uVar45;
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x508);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50) = 1;
          uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x510);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
               *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x514);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b23d;
          FUN_14004b9b3(plVar43,uVar34);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        }
        else {
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199c87;
          memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x568),
                 (void *)((longlong)register0x00000020 + lVar18 + 0xa18),0x380);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x80) = 0;
          *(undefined **)((longlong)auStackX_10 + lVar18 + 0x50) = &DAT_1403f5ec0;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = 10;
          *(char **)((longlong)auStackX_10 + lVar18 + 0x60) = "state";
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68) = 5;
          *(undefined1 **)((longlong)auStackX_10 + lVar18 + 0x70) = &uStack0000000000000180 + lVar18
          ;
          *(undefined1 **)((longlong)auStackX_10 + lVar18 + 0x78) = &uStack0000000000000140 + lVar18
          ;
          pcVar24 = (char *)((longlong)auStackX_10 + lVar18 + -0x10);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199cd9;
          FUN_14019d9f4(pcVar24);
          if (*pcVar24 == -1) {
            lVar56 = *(longlong *)((longlong)auStackX_10 + lVar18 + -8);
            *(undefined1 *)(lVar56 + 0x1d2) = 1;
            LOCK();
            *(longlong *)(lVar56 + 0x1c8) = *(longlong *)(lVar56 + 0x1c8) + 1;
            UNLOCK();
            plVar43 = (longlong *)((longlong)auStackX_10 + lVar18 + 0x50);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b509;
            FUN_1400a1cd4(plVar43,(longlong)register0x00000020 + lVar18 + 0x568,0);
            puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            if (*plVar43 == -1) {
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c64b;
              FUN_1400a0db4(&uStack00000000000000e0 + lVar18,
                            (longlong)register0x00000020 + lVar18 + 0x568);
              puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            }
            else {
              uVar34 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50);
              uVar45 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58);
              uVar54 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60);
              uVar70 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68);
              uVar11 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x70);
              uVar12 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x78);
              uVar13 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x88);
              *(undefined8 *)(&uStack0000000000000110 + lVar18) =
                   *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x80);
              *(undefined8 *)(&uStack0000000000000118 + lVar18) = uVar13;
              *(undefined8 *)(&uStack0000000000000100 + lVar18) = uVar11;
              *(undefined8 *)(&uStack0000000000000108 + lVar18) = uVar12;
              *(undefined8 *)(&uStack00000000000000f0 + lVar18) = uVar54;
              *(undefined8 *)(&uStack00000000000000f8 + lVar18) = uVar70;
              *(undefined8 *)(&uStack00000000000000e0 + lVar18) = uVar34;
              *(undefined8 *)(&uStack00000000000000e8 + lVar18) = uVar45;
            }
            *(undefined1 *)(lVar56 + 0x1d2) = 0;
            LOCK();
            *(longlong *)(lVar56 + 0x1c8) = *(longlong *)(lVar56 + 0x1c8) + 1;
            UNLOCK();
            plVar43 = (longlong *)(puVar41 + 0x5a8);
            *(undefined8 *)(puVar41 + -8) = 0x14019c675;
            FUN_1400856df(puVar41 + 0x100,plVar43);
            if (*(int *)(puVar41 + 0x100) == -1) {
              *(undefined8 *)(puVar41 + -8) = 0x14019c6c7;
              FUN_14019781c(lVar56,*(undefined4 *)(puVar41 + 0x108),*(undefined4 *)(puVar41 + 0x10c)
                           );
            }
            else {
              *(undefined8 *)(puVar41 + 0xb8) = *(undefined8 *)(puVar41 + 0x110);
              *(undefined8 *)(puVar41 + 0xa8) = *(undefined8 *)(puVar41 + 0x100);
              *(undefined8 *)(puVar41 + 0xb0) = *(undefined8 *)(puVar41 + 0x108);
              *(undefined8 *)(puVar41 + 0xa0) = 0x800000000000000a;
              *(undefined8 *)(puVar41 + -8) = 0x14019c6ae;
              FUN_14002dce5();
            }
            if (*(longlong *)(puVar41 + 0x120) == -1) {
              lVar18 = -1;
            }
            else {
              *(undefined8 *)(puVar41 + 0xd0) = *(undefined8 *)(puVar41 + 0x150);
              *(undefined8 *)(puVar41 + 0xd8) = *(undefined8 *)(puVar41 + 0x158);
              *(undefined8 *)(puVar41 + 0xc0) = *(undefined8 *)(puVar41 + 0x140);
              *(undefined8 *)(puVar41 + 200) = *(undefined8 *)(puVar41 + 0x148);
              *(undefined8 *)(puVar41 + 0xb0) = *(undefined8 *)(puVar41 + 0x130);
              *(undefined8 *)(puVar41 + 0xb8) = *(undefined8 *)(puVar41 + 0x138);
              *(undefined8 *)(puVar41 + 0xa0) = *(undefined8 *)(puVar41 + 0x120);
              *(undefined8 *)(puVar41 + 0xa8) = *(undefined8 *)(puVar41 + 0x128);
              *(undefined8 *)(puVar41 + 0x160) = 0;
              *(undefined8 *)(puVar41 + 0x168) = 1;
              *(undefined8 *)(puVar41 + 0x170) = 0;
              *(undefined8 *)(puVar41 + 0x110) = 0x60000020;
              *(undefined1 **)(puVar41 + 0x100) = puVar41 + 0x160;
              *(undefined ***)(puVar41 + 0x108) = &PTR_DAT_140476280;
              *(undefined8 *)(puVar41 + -8) = 0x14019c751;
              cVar14 = FUN_1403405a6();
              if (cVar14 != '\0') goto LAB_14019d5a5;
              lVar18 = *(longlong *)(puVar41 + 0x160);
              *(undefined8 *)(puVar41 + 0x1a0) = *(undefined8 *)(puVar41 + 0x168);
              *(undefined8 *)(puVar41 + 0x1a8) = *(undefined8 *)(puVar41 + 0x170);
              *(undefined8 *)(puVar41 + -8) = 0x14019c77f;
              FUN_14002dce5(puVar41 + 0xa0);
            }
            *(undefined8 *)(puVar41 + -8) = 0x14019c795;
            FUN_14002df4c(puVar41 + 0xa58);
            *(undefined8 *)(puVar41 + -8) = 0x14019c7a2;
            FUN_14002e28b(puVar41 + 0x7c0);
            if (lVar18 == -1) {
              puVar41[0xa58] = 0xff;
            }
            else {
              *(longlong *)(puVar41 + 0xa0) = lVar18;
              *(undefined8 *)(puVar41 + 0xa8) = *(undefined8 *)(puVar41 + 0x1a0);
              *(undefined8 *)(puVar41 + 0xb0) = *(undefined8 *)(puVar41 + 0x1a8);
              *(undefined8 *)(puVar41 + -8) = 0x14019c7d5;
              FUN_14004b888(puVar41 + 0xa58);
              cVar14 = puVar41[0xa58];
              if (cVar14 == -1) {
                *(undefined8 *)(puVar41 + 0x40) = *(undefined8 *)(puVar41 + 0xa60);
                *(undefined8 *)(puVar41 + 0x5a8) = 0;
                *(undefined8 *)(puVar41 + 0x5b0) = 1;
                *(undefined8 *)(puVar41 + 0x5b8) = 0;
                *(undefined8 *)(puVar41 + 0xa68) = 0x60000020;
                *(longlong **)(puVar41 + 0xa58) = plVar43;
                *(undefined ***)(puVar41 + 0xa60) = &PTR_DAT_140476280;
                *(undefined8 *)(puVar41 + -8) = 0x14019cd11;
                cVar14 = FUN_1402b1ef6();
                if (cVar14 != '\0') goto LAB_14019d5a5;
                plVar43 = *(longlong **)(puVar41 + 0x5a8);
                *(undefined8 *)(puVar41 + 0x120) = *(undefined8 *)(puVar41 + 0x5b0);
                *(undefined8 *)(puVar41 + 0x128) = *(undefined8 *)(puVar41 + 0x5b8);
                *(undefined8 *)(puVar41 + -8) = 0x14019cd3a;
                FUN_14002e71d(puVar41 + 0x40);
                cVar14 = '\x03';
              }
              else {
                *(undefined4 *)(puVar41 + 0x5ab) = *(undefined4 *)(puVar41 + 0xa5c);
                *(undefined4 *)(puVar41 + 0x5a8) = *(undefined4 *)(puVar41 + 0xa59);
                plVar43 = *(longlong **)(puVar41 + 0xa60);
                *(undefined8 *)(puVar41 + 0x120) = *(undefined8 *)(puVar41 + 0xa68);
                *(undefined8 *)(puVar41 + 0x128) = *(undefined8 *)(puVar41 + 0xa70);
              }
              puVar41[0xa58] = cVar14;
              *(undefined4 *)(puVar41 + 0xa59) = *(undefined4 *)(puVar41 + 0x5a8);
              *(undefined4 *)(puVar41 + 0xa5c) = *(undefined4 *)(puVar41 + 0x5ab);
              *(longlong **)(puVar41 + 0xa60) = plVar43;
              *(undefined8 *)(puVar41 + 0xa68) = *(undefined8 *)(puVar41 + 0x120);
              *(undefined8 *)(puVar41 + 0xa70) = *(undefined8 *)(puVar41 + 0x128);
            }
            *(undefined8 *)(puVar41 + -8) = 0x14019cd8e;
            FUN_14014b116(puVar41 + 0x3c8,puVar41 + 0xa58);
          }
          else {
            puVar20 = (undefined8 *)((longlong)auStackX_10 + lVar18 + -0x10);
            uVar34 = puVar20[1];
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68) =
                 *(undefined8 *)((longlong)auStackX_10 + lVar18);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x70) =
                 *(undefined8 *)((longlong)auStackX_10 + lVar18 + 8);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = *puVar20;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60) = uVar34;
            uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x508);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50) = 1;
            uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x510);
            *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
                 *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x514);
            *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199d2d;
            FUN_14004b9b3(plVar43,uVar34);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199d3a;
            FUN_14002df4c((longlong)register0x00000020 + lVar18 + 0xa18);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199d47;
            FUN_14002e28b((longlong)register0x00000020 + lVar18 + 0x780);
            puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          }
        }
        puVar28 = puVar41 + 0x180;
LAB_14019cd96:
        *(undefined8 *)(puVar41 + -8) = 0x14019cd9b;
        FUN_14002ec8c(puVar28);
        param_2 = puVar41 + 0x1c0;
        goto LAB_14019d57f;
      }
      break;
    case 0xc:
      if ((int)plVar43[1] == 0x65746164 && *plVar43 == 0x70755f6b63656863) {
        uVar34 = *(undefined8 *)(param_2 + 0x380);
        uVar45 = *(undefined8 *)(param_2 + 0x388);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xc28) =
             *(undefined8 *)(param_2 + 0x3a0);
        uVar54 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xc18) =
             *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xc20) = uVar54;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a2ca;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0xa18),param_2,0x200);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a2e3;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1ab0),
               (void *)((longlong)register0x00000020 + lVar18 + 0xa18),0xf10);
        *(undefined1 *)((longlong)register0x00000020 + lVar18 + 0x29c0) = 0;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a305;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2 + 0x200,0x168);
        puVar36 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1aa8) = uVar34;
        uVar34 = *(undefined8 *)(param_2 + 0x370);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1a90) =
             *(undefined8 *)(param_2 + 0x368);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1a98) = uVar34;
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1aa0) =
             *(undefined8 *)(param_2 + 0x378);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x38e0) = uVar45;
        *(undefined1 *)((longlong)register0x00000020 + lVar18 + 0x38e8) = 0;
        if (DAT_1403b1fc0 != 0) {
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d5d5;
          FUN_14032e2bd();
          puVar36 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        }
        if (DAT_1403b1f70 == 2) {
          uVar34 = DAT_1403b1f60;
          uVar45 = DAT_1403b1f68;
        }
        else {
          uVar34 = DAT_1403b1fa0;
          uVar45 = DAT_1403b1fa8;
        }
        *(undefined8 *)(puVar36 + -8) = 0x14019b113;
        FUN_140352914(puVar36 + 0x5a8,uVar34,uVar45);
        *(undefined8 *)(puVar36 + -8) = 0x14019b120;
        plVar43 = (longlong *)FUN_1400f23e5(puVar36 + 0x1968);
        *(undefined8 *)(puVar36 + -8) = 0x14019b12b;
        FUN_140055146(puVar36 + 0x5a8);
        LOCK();
        lVar18 = *plVar43;
        if (lVar18 == 0xcc) {
          *plVar43 = 0x84;
        }
        UNLOCK();
        if (lVar18 != 0xcc) {
          pcVar10 = *(code **)(plVar43[2] + 0x20);
          *(undefined8 *)(puVar36 + -8) = 0x14019b14a;
          (*pcVar10)(plVar43);
        }
        goto LAB_14019d584;
      }
      break;
    case 0xd:
      if (*(longlong *)((longlong)plVar43 + 5) == 0x6574616470755f6c &&
          *plVar43 == 0x755f6c65636e6163) {
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a3a5;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a3ba;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1b28),param_2 + 0x200,400);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
             *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
             *(undefined8 *)(param_2 + 0x3a0);
        LOCK();
        DAT_14054d080 = 1;
        UNLOCK();
        uVar19 = CONCAT71((int7)((ulonglong)unaff_RSI >> 8),1);
        *(undefined1 *)((longlong)register0x00000020 + lVar18 + 0xa18) = 0xff;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a3fd;
        FUN_14014b116((void *)((longlong)register0x00000020 + lVar18 + 0x1b28));
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a405;
        FUN_14002ec8c(param_2 + 0x390);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a40d;
        FUN_14002ebfd((void *)((longlong)register0x00000020 + lVar18 + 0x1928));
        goto LAB_14019d587;
      }
      break;
    case 0xe:
      if (*(longlong *)((longlong)plVar43 + 6) == 0x6e6f697469736f70 &&
          *plVar43 == 0x6f705f7465736572) {
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199d8e;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
        plVar43 = (longlong *)(param_2 + 0x200);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199da6;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1b28),plVar43,400);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
             *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
             *(undefined8 *)(param_2 + 0x3a0);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199ddb;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0xa18),plVar43,400);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199dee;
        FUN_14005ef7c((int *)((longlong)register0x00000020 + lVar18 + 0x8e8),param_2);
        if (*(int *)((longlong)register0x00000020 + lVar18 + 0x8e8) == -1) {
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x580) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x900);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x588) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x908);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x570) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x8f0);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x578) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x8f8);
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xb98);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x568) = 1;
          uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0xba0);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
               *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0xba4);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b293;
          FUN_14004b9b3((void *)((longlong)register0x00000020 + lVar18 + 0x1b28),uVar34);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        }
        else {
          plVar33 = (longlong *)((longlong)auStackX_10 + lVar18 + 0x50);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199e10;
          FUN_140196d71(plVar33,(longlong)register0x00000020 + lVar18 + 0x8e8);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          lVar56 = *plVar33;
          if (lVar56 == -1) {
            *(undefined1 *)((longlong)register0x00000020 + lVar18 + 0x568) = 0xff;
          }
          else {
            *(longlong *)((longlong)register0x00000020 + lVar18 + 0x388) = lVar56;
            uVar34 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60);
            *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x390) =
                 *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58);
            *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x398) = uVar34;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x140199e49;
            FUN_14004b888((char *)((longlong)register0x00000020 + lVar18 + 0x568));
            puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            cVar14 = *(char *)((longlong)register0x00000020 + lVar18 + 0x568);
            if (cVar14 == -1) {
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x10) =
                   *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x570);
              *(undefined8 *)(&uStack0000000000000180 + lVar18) = 0;
              *(undefined8 *)(&uStack0000000000000188 + lVar18) = 1;
              *(undefined8 *)(&uStack0000000000000190 + lVar18) = 0;
              *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x578) = 0x60000020;
              *(undefined1 **)((longlong)register0x00000020 + lVar18 + 0x568) =
                   &uStack0000000000000180 + lVar18;
              *(undefined ***)((longlong)register0x00000020 + lVar18 + 0x570) = &PTR_DAT_140476280;
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bec7;
              cVar14 = FUN_1402b1ef6();
              puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
              if (cVar14 != '\0') goto LAB_14019d5a5;
              uVar34 = *(undefined8 *)(&uStack0000000000000180 + lVar18);
              *(undefined8 *)(&uStack00000000000000e0 + lVar18) =
                   *(undefined8 *)(&uStack0000000000000188 + lVar18);
              *(undefined8 *)(&uStack00000000000000e8 + lVar18) =
                   *(undefined8 *)(&uStack0000000000000190 + lVar18);
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bef0;
              FUN_14002e71d((longlong)auStackX_10 + lVar18 + -0x10);
              puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
              cVar14 = '\x03';
            }
            else {
              uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x569);
              *(undefined4 *)(&uStack0000000000000183 + lVar18) =
                   *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x56c);
              *(undefined4 *)(&uStack0000000000000180 + lVar18) = uVar48;
              uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x570);
              uVar45 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x580);
              *(undefined8 *)(&uStack00000000000000e0 + lVar18) =
                   *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x578);
              *(undefined8 *)(&uStack00000000000000e8 + lVar18) = uVar45;
            }
            puVar41[0x5a8] = cVar14;
            *(undefined4 *)(puVar41 + 0x5a9) = *(undefined4 *)(puVar41 + 0x1c0);
            *(undefined4 *)(puVar41 + 0x5ac) = *(undefined4 *)(puVar41 + 0x1c3);
            *(undefined8 *)(puVar41 + 0x5b0) = uVar34;
            *(undefined8 *)(puVar41 + 0x5b8) = *(undefined8 *)(puVar41 + 0x120);
            *(undefined8 *)(puVar41 + 0x5c0) = *(undefined8 *)(puVar41 + 0x128);
          }
          *(undefined8 *)(puVar41 + -8) = 0x14019bf3f;
          FUN_14014b116(plVar43,puVar41 + 0x5a8);
        }
        goto LAB_14019bf46;
      }
      break;
    case 0xf:
      if (*(longlong *)((longlong)plVar43 + 7) != 0x73676e6974746573 ||
          *plVar43 != 0x735f657461647075) {
        if (*(longlong *)((longlong)plVar43 + 7) == 0x736e6f696765725f &&
            *plVar43 == 0x5f7469685f746573) {
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b008;
          memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b020;
          memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1b28),param_2 + 0x200,400);
          uVar34 = *(undefined8 *)(param_2 + 0x398);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
               *(undefined8 *)(param_2 + 0x390);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
               *(undefined8 *)(param_2 + 0x3a0);
          pvVar22 = (void *)((longlong)register0x00000020 + lVar18 + 0xa18);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b055;
          memcpy(pvVar22,param_2,0x200);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b06b;
          memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x568),param_2 + 0x200,400);
          puVar20 = (undefined8 *)((longlong)auStackX_10 + lVar18 + -0x10);
          *(undefined8 *)((longlong)auStackX_10 + lVar18) = *(undefined8 *)(param_2 + 0x3a0);
          uVar34 = *(undefined8 *)(param_2 + 0x398);
          *puVar20 = *(undefined8 *)(param_2 + 0x390);
          puVar20[1] = uVar34;
          *(undefined8 *)(&uStack00000000000001b0 + lVar18) = 0;
          *(undefined **)(&uStack0000000000000180 + lVar18) = &DAT_1403f5e71;
          *(undefined8 *)(&uStack0000000000000188 + lVar18) = 0xf;
          *(char **)(&uStack0000000000000190 + lVar18) = "state";
          *(undefined8 *)(&uStack0000000000000198 + lVar18) = 5;
          *(void **)(&uStack00000000000001a0 + lVar18) = pvVar22;
          *(undefined8 **)(&uStack00000000000001a8 + lVar18) = puVar20;
          plVar43 = (longlong *)((longlong)auStackX_10 + lVar18 + 0x50);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b0d5;
          FUN_14019d9f4(plVar43);
          puVar37 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          if ((char)*plVar43 == -1) {
            lVar56 = *(longlong *)((longlong)auStackX_10 + lVar18 + 0x58);
            *(undefined8 *)(&uStack00000000000001b0 + lVar18) = 0;
            *(undefined **)(&uStack0000000000000180 + lVar18) = &DAT_1403f5e71;
            *(undefined8 *)(&uStack0000000000000188 + lVar18) = 0xf;
            *(undefined **)(&uStack0000000000000190 + lVar18) = &DAT_1403f5e80;
            *(undefined8 *)(&uStack0000000000000198 + lVar18) = 7;
            *(void **)(&uStack00000000000001a0 + lVar18) = pvVar22;
            *(undefined8 **)(&uStack00000000000001a8 + lVar18) = puVar20;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b60a;
            FUN_14019dfaa((char *)((longlong)register0x00000020 + lVar18 + 0x388));
            puVar37 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            if (*(char *)((longlong)register0x00000020 + lVar18 + 0x388) == -1) {
              uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x390);
              pdVar9 = *(double **)((longlong)register0x00000020 + lVar18 + 0x398);
              uVar19 = *(ulonglong *)((longlong)register0x00000020 + lVar18 + 0x3a0);
              if (uVar19 < 0x41) {
                pdVar49 = pdVar9;
                do {
                  if (pdVar49 == pdVar9 + uVar19 * 5) {
                    *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d111;
                    FUN_140293273(&uStack0000000000000180 + lVar18,lVar56 + 0x188);
                    lVar50 = *(longlong *)(&uStack0000000000000188 + lVar18);
                    uVar51 = (&uStack0000000000000190)[lVar18];
                    if (*(int *)(&uStack0000000000000180 + lVar18) != 1) {
                      uVar34 = *(undefined8 *)(lVar50 + 8);
                      uVar45 = *(undefined8 *)(lVar50 + 0x10);
                      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d183;
                      FUN_1401d6177(uVar34,uVar45,8,0x28);
                      *(undefined8 *)(lVar50 + 0x18) =
                           *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3a0);
                      uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x398);
                      *(undefined8 *)(lVar50 + 8) =
                           *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x390);
                      *(undefined8 *)(lVar50 + 0x10) = uVar34;
                      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d1a1;
                      FUN_14024ca22(lVar50,CONCAT71(uVar47,uVar51) & 0xffffffff);
                      puVar40 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                      LOCK();
                      plVar33 = (longlong *)(lVar56 + 0x1c8);
                      *plVar33 = *plVar33 + 1;
                      UNLOCK();
                      goto LAB_14019ceb2;
                    }
                    *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d129;
                    FUN_14024ca22(lVar50,CONCAT71(uVar47,uVar51) & 0xffffffff);
                    uVar45 = 0x23;
                    *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d13b;
                    pcVar24 = (char *)FUN_1402c74e0(0,0x23);
                    puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                    if (pcVar24 != (char *)0x0) {
                      builtin_strncpy(pcVar24,"Interaction geometry is unavailable",0x23);
                      goto LAB_14019c86f;
                    }
                    uVar34 = 0x23;
                    goto LAB_14019d92e;
                  }
                  dVar2 = *pdVar49;
                  dVar3 = pdVar49[1];
                  dVar4 = pdVar49[2];
                  dVar5 = pdVar49[3];
                  *(double *)(&uStack0000000000000180 + lVar18) = dVar2;
                  *(double *)(&uStack0000000000000188 + lVar18) = dVar3;
                  *(double *)(&uStack0000000000000190 + lVar18) = dVar4;
                  *(double *)(&uStack0000000000000198 + lVar18) = dVar5;
                  lVar50 = 0;
                  while (lVar50 != 0x20) {
                    lVar8 = lVar50 + lVar18;
                    lVar50 = lVar50 + 8;
                    if (0x7fe < ((uint)((ulonglong)*(undefined8 *)(&uStack0000000000000180 + lVar8)
                                       >> 0x34) & 0x7ff)) goto LAB_14019c83a;
                  }
                } while (((((ABS(dVar3) <= 4096.0) && (ABS(dVar2) <= 4096.0)) && (dVar5 <= 4096.0))
                         && ((dVar4 <= 4096.0 && (0.0 < dVar4)))) &&
                        (pdVar49 = pdVar49 + 5, 0.0 < dVar5));
              }
LAB_14019c83a:
              uVar45 = 0x1c;
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c84c;
              pcVar24 = (char *)FUN_1402c74e0(0,0x1c);
              puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
              if (pcVar24 == (char *)0x0) {
                uVar34 = 0x1c;
                goto LAB_14019d92e;
              }
              builtin_strncpy(pcVar24,"Invalid interaction geometry",0x1c);
LAB_14019c86f:
              puVar39 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
              puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c886;
              FUN_1401d6177(uVar34,pdVar9,8,0x28);
              *(undefined8 *)(&uStack00000000000000e0 + lVar18) = uVar45;
              *(char **)(&uStack00000000000000e8 + lVar18) = pcVar24;
              *(undefined8 *)(&uStack00000000000000f0 + lVar18) = uVar45;
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c8a9;
              FUN_14004b888(&uStack0000000000000180 + lVar18);
              cVar14 = (&uStack0000000000000180)[lVar18];
              if (cVar14 != -1) goto LAB_14019c8b3;
              puVar20 = (undefined8 *)(&uStack0000000000000180 + lVar18);
              *(undefined8 *)(&uStack0000000000000120 + lVar18) =
                   *(undefined8 *)(&uStack0000000000000188 + lVar18);
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50) = 0;
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = 1;
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60) = 0;
              *(undefined8 *)(&uStack0000000000000190 + lVar18) = 0x60000020;
              *puVar20 = plVar43;
LAB_14019cf6a:
              puVar20[1] = &PTR_DAT_140476280;
              *(undefined8 *)(puVar41 + -8) = 0x14019cf7a;
              cVar14 = FUN_1402b1ef6();
              if (cVar14 != '\0') goto LAB_14019d5a5;
              plVar43 = *(longlong **)(puVar41 + 0xa0);
              *(undefined8 *)(puVar41 + 0x100) = *(undefined8 *)(puVar41 + 0xa8);
              *(undefined8 *)(puVar41 + 0x108) = *(undefined8 *)(puVar41 + 0xb0);
              *(undefined8 *)(puVar41 + -8) = 0x14019cfa6;
              FUN_14002e71d(puVar41 + 0x160);
              cVar14 = '\x03';
              goto LAB_14019cfa8;
            }
            uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x388);
            uVar45 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x390);
            uVar54 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x398);
            uVar70 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3a0);
          }
          else {
            uVar34 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50);
            uVar45 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58);
            uVar54 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60);
            uVar70 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68);
          }
          *(undefined8 *)(puVar37 + 0x1d8) = uVar54;
          *(undefined8 *)(puVar37 + 0x1e0) = uVar70;
          *(undefined8 *)(puVar37 + 0x1c8) = uVar34;
          *(undefined8 *)(puVar37 + 0x1d0) = uVar45;
          uVar34 = *(undefined8 *)(puVar37 + 0x728);
          *(undefined8 *)(puVar37 + 0x1c0) = 1;
          *(undefined4 *)(puVar37 + 0x28) = *(undefined4 *)(puVar37 + 0x734);
          *(undefined4 *)(puVar37 + 0x20) = *(undefined4 *)(puVar37 + 0x730);
LAB_14019b65f:
          *(undefined8 *)(puVar37 + -8) = 0x14019b664;
          FUN_14004b9b3((longlong)register0x00000020 + lVar18 + 0x1b28,uVar34);
          puVar40 = puVar37;
          goto LAB_14019cffa;
        }
        if (*(longlong *)((longlong)plVar43 + 7) == 0x6574616470755f64 &&
            *plVar43 == 0x64616f6c6e776f64) {
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b16d;
          memcpy((void *)((longlong)register0x00000020 + lVar18 + 0xa18),param_2,0x200);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b182;
          memcpy((void *)((longlong)register0x00000020 + lVar18 + 0xc18),param_2 + 0x200,400);
          uVar34 = *(undefined8 *)(param_2 + 0x398);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xda8) =
               *(undefined8 *)(param_2 + 0x390);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xdb0) = uVar34;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xdb8) =
               *(undefined8 *)(param_2 + 0x3a0);
          plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1928);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1b38) =
               *(undefined8 *)(param_2 + 0x3a0);
          uVar34 = *(undefined8 *)(param_2 + 0x398);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1b28) =
               *(undefined8 *)(param_2 + 0x390);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1b30) = uVar34;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b1d5;
          memcpy(plVar43,param_2,0x200);
          *(undefined1 *)((longlong)register0x00000020 + lVar18 + 0x2640) = 0;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b1e7;
          FUN_14019f210((void *)((longlong)register0x00000020 + lVar18 + 0xc18),plVar43);
        }
        else {
          if (*(longlong *)((longlong)plVar43 + 7) != 0x64616f6c6e776f64 ||
              *plVar43 != 0x645f6c6165766572) break;
          plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1928);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a0b3;
          memcpy(plVar43,param_2,0x200);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a0c8;
          memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1b28),param_2 + 0x200,400);
          uVar34 = *(undefined8 *)(param_2 + 0x398);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
               *(undefined8 *)(param_2 + 0x390);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
               *(undefined8 *)(param_2 + 0x3a0);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a0ee;
          FUN_14019f31d(plVar43);
        }
        goto LAB_14019d584;
      }
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a741;
      memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
      plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1b28);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a759;
      memcpy(plVar43,param_2 + 0x200,400);
      uVar34 = *(undefined8 *)(param_2 + 0x398);
      *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
           *(undefined8 *)(param_2 + 0x390);
      *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
      *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
           *(undefined8 *)(param_2 + 0x3a0);
      pcVar24 = (char *)((longlong)register0x00000020 + lVar18 + 0xa18);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a78e;
      memcpy(pcVar24,param_2,0x200);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a7a4;
      memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x568),param_2 + 0x200,400);
      *(undefined8 *)(&uStack0000000000000150 + lVar18) = *(undefined8 *)(param_2 + 0x3a0);
      uVar34 = *(undefined8 *)(param_2 + 0x398);
      *(undefined8 *)(&uStack0000000000000140 + lVar18) = *(undefined8 *)(param_2 + 0x390);
      *(undefined8 *)(&uStack0000000000000148 + lVar18) = uVar34;
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a7d7;
      FUN_14005ef7c(&uStack0000000000000180 + lVar18,pcVar24);
      if (*(int *)(&uStack0000000000000180 + lVar18) != -1) {
        pcVar25 = &uStack0000000000000180 + lVar18;
        uVar48 = 0x98;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a7fb;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x388),pcVar25,0x98);
        *(undefined8 *)(&uStack0000000000000110 + lVar18) = 0;
        pcVar58 = &DAT_1403f5ef5;
        *(undefined **)(&uStack00000000000000e0 + lVar18) = &DAT_1403f5ef5;
        *(undefined8 *)(&uStack00000000000000e8 + lVar18) = 0xf;
        pcVar60 = &DAT_1403f5f04;
        *(undefined **)(&uStack00000000000000f0 + lVar18) = &DAT_1403f5f04;
        *(undefined8 *)(&uStack00000000000000f8 + lVar18) = 5;
        *(char **)(&uStack0000000000000100 + lVar18) = pcVar24;
        *(undefined1 **)(&uStack0000000000000108 + lVar18) = &uStack0000000000000140 + lVar18;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a845;
        uVar19 = FUN_140060309();
        uVar51 = (undefined1)in_R11;
        cVar14 = (char)in_R10;
        puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        puVar42 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        puVar40 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        if ((uVar19 & 1) == 0) {
          if (*pcVar25 == '\x04') {
            lVar56 = *(longlong *)(pcVar25 + 0x10);
            pcVar24 = *(char **)(pcVar25 + 0x18);
            *(longlong *)((longlong)auStackX_10 + lVar18 + -8) = (longlong)pcVar24 * 0x20 + lVar56;
            if (pcVar24 == (char *)0x0) {
              uVar26 = 0;
              goto LAB_14019d0ec;
            }
            *(longlong *)((longlong)auStackX_10 + lVar18 + -0x10) = lVar56 + 0x20;
            pcVar25 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bb1c;
            pcVar32 = pcVar25;
            pcVar21 = (char *)FUN_1401a0979();
            cVar29 = (char)lVar56;
            uVar26 = SUB81(pcVar32,0);
            puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            if (*pcVar25 == '\x01') {
LAB_14019be56:
              bVar57 = (byte)pcVar58;
              bVar55 = (byte)unaff_R13;
              puVar40 = puVar38;
              pcVar25 = *(char **)(puVar38 + 0xa8);
            }
            else {
              pcVar25 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
              *(int *)((longlong)auStackX_10 + lVar18 + 0x4c) =
                   (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),
                                 *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x51));
              cVar53 = (char)lVar18;
              cVar29 = (char)auStackX_10 + cVar53 + -0x10;
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bb44;
              pcVar32 = pcVar25;
              pcVar21 = (char *)FUN_14009721e();
              uVar26 = SUB81(pcVar32,0);
              puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
              puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
              if (*pcVar25 != '\0') goto LAB_14019be56;
              cVar29 = *(char *)((longlong)auStackX_10 + lVar18 + 0x51);
              *(int *)((longlong)auStackX_10 + lVar18 + 0x48) =
                   (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),cVar29);
              if (cVar29 == -1) {
                uVar26 = 1;
              }
              else {
                pcVar25 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bb78;
                pcVar32 = pcVar25;
                pcVar21 = (char *)FUN_14009721e();
                uVar26 = SUB81(pcVar32,0);
                puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                if (*pcVar25 != '\0') goto LAB_14019be56;
                cVar29 = *(char *)((longlong)auStackX_10 + lVar18 + 0x51);
                *(int *)((longlong)auStackX_10 + lVar18 + 0x44) =
                     (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),cVar29);
                if (cVar29 == -1) {
                  uVar26 = 2;
                }
                else {
                  pcVar25 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                  cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                  *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bbac;
                  pcVar32 = pcVar25;
                  pcVar21 = (char *)FUN_14009721e();
                  uVar26 = SUB81(pcVar32,0);
                  puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                  puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                  if (*pcVar25 != '\0') goto LAB_14019be56;
                  cVar29 = *(char *)((longlong)auStackX_10 + lVar18 + 0x51);
                  *(int *)((longlong)auStackX_10 + lVar18 + 0x24) =
                       (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),cVar29);
                  if (cVar29 == -1) {
                    uVar26 = 3;
                  }
                  else {
                    pcVar25 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                    cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                    *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bbdd;
                    pcVar32 = pcVar25;
                    pcVar21 = (char *)FUN_14009721e();
                    uVar26 = SUB81(pcVar32,0);
                    puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                    puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                    if (*pcVar25 != '\0') goto LAB_14019be56;
                    cVar29 = *(char *)((longlong)auStackX_10 + lVar18 + 0x51);
                    if (cVar29 == -1) {
                      uVar26 = 4;
                    }
                    else {
                      *(int *)((longlong)auStackX_10 + lVar18 + 0x20) =
                           (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),cVar29);
                      pcVar25 = *(char **)((longlong)auStackX_10 + lVar18 + -0x10);
                      pcVar58 = *(char **)((longlong)auStackX_10 + lVar18 + -8);
                      if (pcVar25 != pcVar58) {
                        unaff_R13 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bc1f;
                        pcVar32 = unaff_R13;
                        pcVar31 = pcVar25;
                        pcVar21 = (char *)FUN_1401a0740();
                        cVar29 = (char)pcVar31;
                        uVar26 = SUB81(pcVar32,0);
                        puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                        if (*unaff_R13 == '\0') {
                          pcVar32 = pcVar25 + 0x20;
                          if (pcVar32 == pcVar58) {
                            uVar26 = 6;
                            puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                            goto LAB_14019d0ec;
                          }
                          unaff_R13 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                          *(int *)(&uStack00000000000000b8 + lVar18) =
                               (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),
                                             *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x51))
                          ;
                          *(char **)((longlong)auStackX_10 + lVar18 + -0x10) = pcVar25 + 0x40;
                          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bc5b;
                          pcVar25 = unaff_R13;
                          pcVar21 = (char *)FUN_1401a050f();
                          cVar29 = (char)pcVar32;
                          uVar26 = SUB81(pcVar25,0);
                          puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                          if (*unaff_R13 == '\0') {
                            pcVar25 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                            *(int *)((longlong)auStackX_10 + lVar18 + -0x14) =
                                 (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),
                                               *(undefined1 *)
                                                ((longlong)auStackX_10 + lVar18 + 0x51));
                            cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bc82;
                            pcVar32 = pcVar25;
                            pcVar21 = (char *)FUN_1401a0ef1();
                            uVar26 = SUB81(pcVar32,0);
                            puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                            if (*pcVar25 == '\0') {
                              cVar29 = *(char *)((longlong)auStackX_10 + lVar18 + 0x51);
                              *(int *)((longlong)auStackX_10 + lVar18 + 0x38) =
                                   (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),cVar29);
                              if (cVar29 == '\x02') {
                                uVar26 = 7;
                                puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                              }
                              else {
                                pcVar25 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                                *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x19) =
                                     *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x52);
                                cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) =
                                     0x14019bcbd;
                                pcVar32 = pcVar25;
                                pcVar21 = (char *)FUN_1401a0ef1();
                                uVar26 = SUB81(pcVar32,0);
                                puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                                if (*pcVar25 != '\0') goto LAB_14019be56;
                                cVar29 = *(char *)((longlong)auStackX_10 + lVar18 + 0x51);
                                *(int *)((longlong)auStackX_10 + lVar18 + 0x34) =
                                     (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),cVar29);
                                if (cVar29 == '\x02') {
                                  uVar26 = 8;
                                  puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                                }
                                else {
                                  plVar33 = (longlong *)((longlong)auStackX_10 + lVar18 + 0x50);
                                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x1a) =
                                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x52);
                                  cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                                  *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) =
                                       0x14019bcf8;
                                  plVar27 = plVar33;
                                  pcVar21 = (char *)FUN_140094b11();
                                  uVar26 = SUB81(plVar27,0);
                                  puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                                  lVar56 = *plVar33;
                                  if (lVar56 == -1) goto LAB_14019be56;
                                  if ((int)lVar56 == 2) {
                                    uVar26 = 9;
                                    puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50)
                                    ;
                                  }
                                  else {
                                    pcVar58 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                                    pcVar25 = *(char **)((longlong)auStackX_10 + lVar18 + 0x58);
                                    cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                                    *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) =
                                         0x14019bd27;
                                    pcVar32 = pcVar58;
                                    pcVar21 = (char *)FUN_14009721e();
                                    uVar26 = SUB81(pcVar32,0);
                                    puVar38 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50)
                                    ;
                                    if (*pcVar58 != '\0') goto LAB_14019be56;
                                    cVar29 = *(char *)((longlong)auStackX_10 + lVar18 + 0x51);
                                    *(int *)((longlong)auStackX_10 + lVar18 + 0x30) =
                                         (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),cVar29);
                                    if (cVar29 == -1) {
                                      uVar26 = 10;
                                      puVar28 = (undefined1 *)
                                                ((longlong)auStackX_10 + lVar18 + -0x50);
                                    }
                                    else {
                                      pcVar58 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                                      cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                                      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) =
                                           0x14019bd5c;
                                      pcVar32 = pcVar58;
                                      pcVar21 = (char *)FUN_14009721e();
                                      uVar26 = SUB81(pcVar32,0);
                                      puVar38 = (undefined1 *)
                                                ((longlong)auStackX_10 + lVar18 + -0x50);
                                      if (*pcVar58 != '\0') goto LAB_14019be56;
                                      cVar29 = *(char *)((longlong)auStackX_10 + lVar18 + 0x51);
                                      *(int *)((longlong)auStackX_10 + lVar18 + 0x2c) =
                                           (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),cVar29);
                                      if (cVar29 == -1) {
                                        uVar26 = 0xb;
                                        puVar28 = (undefined1 *)
                                                  ((longlong)auStackX_10 + lVar18 + -0x50);
                                      }
                                      else {
                                        pcVar58 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                                        cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                                        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) =
                                             0x14019bd8e;
                                        pcVar32 = pcVar58;
                                        pcVar21 = (char *)FUN_14009721e();
                                        uVar26 = SUB81(pcVar32,0);
                                        puVar38 = (undefined1 *)
                                                  ((longlong)auStackX_10 + lVar18 + -0x50);
                                        if (*pcVar58 != '\0') goto LAB_14019be56;
                                        cVar29 = *(char *)((longlong)auStackX_10 + lVar18 + 0x51);
                                        *(int *)((longlong)auStackX_10 + lVar18 + 0x28) =
                                             (int)CONCAT71((int7)((ulonglong)pcVar21 >> 8),cVar29);
                                        if (cVar29 == -1) {
                                          uVar26 = 0xc;
                                          puVar28 = (undefined1 *)
                                                    ((longlong)auStackX_10 + lVar18 + -0x50);
                                        }
                                        else {
                                          pcVar58 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
                                          cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                                          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) =
                                               0x14019bdc0;
                                          pcVar32 = pcVar58;
                                          pcVar21 = (char *)FUN_14009721e();
                                          uVar26 = SUB81(pcVar32,0);
                                          puVar38 = (undefined1 *)
                                                    ((longlong)auStackX_10 + lVar18 + -0x50);
                                          if (*pcVar58 != '\0') goto LAB_14019be56;
                                          bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x51);
                                          unaff_R13 = (char *)(ulonglong)bVar55;
                                          if (bVar55 == 0xff) {
                                            uVar26 = 0xd;
                                            puVar28 = (undefined1 *)
                                                      ((longlong)auStackX_10 + lVar18 + -0x50);
                                          }
                                          else {
                                            pcVar58 = (char *)((longlong)auStackX_10 + lVar18 + 0x50
                                                              );
                                            cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                                            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58)
                                                 = 0x14019bdf1;
                                            pcVar32 = pcVar58;
                                            pcVar21 = (char *)FUN_14009721e();
                                            uVar26 = SUB81(pcVar32,0);
                                            puVar38 = (undefined1 *)
                                                      ((longlong)auStackX_10 + lVar18 + -0x50);
                                            if (*pcVar58 != '\0') goto LAB_14019be56;
                                            bVar57 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x51
                                                              );
                                            pcVar58 = (char *)(ulonglong)bVar57;
                                            if (bVar57 == 0xff) {
                                              uVar26 = 0xe;
                                              puVar28 = (undefined1 *)
                                                        ((longlong)auStackX_10 + lVar18 + -0x50);
                                            }
                                            else {
                                              pcVar60 = (char *)((longlong)auStackX_10 +
                                                                lVar18 + 0x50);
                                              cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                                              *(undefined8 *)
                                               ((longlong)auStackX_10 + lVar18 + -0x58) =
                                                   0x14019be1e;
                                              pcVar32 = pcVar60;
                                              pcVar21 = (char *)FUN_14009721e();
                                              uVar26 = SUB81(pcVar32,0);
                                              puVar38 = (undefined1 *)
                                                        ((longlong)auStackX_10 + lVar18 + -0x50);
                                              if (*pcVar60 != '\0') goto LAB_14019be56;
                                              bVar59 = *(byte *)((longlong)auStackX_10 +
                                                                lVar18 + 0x51);
                                              pcVar60 = (char *)(ulonglong)bVar59;
                                              if (bVar59 == 0xff) {
                                                uVar26 = 0xf;
                                                puVar28 = (undefined1 *)
                                                          ((longlong)auStackX_10 + lVar18 + -0x50);
                                              }
                                              else {
                                                unaff_R12 = (char *)((longlong)auStackX_10 +
                                                                    lVar18 + 0x50);
                                                cVar29 = (char)auStackX_10 + cVar53 + -0x10;
                                                *(undefined8 *)
                                                 ((longlong)auStackX_10 + lVar18 + -0x58) =
                                                     0x14019be4b;
                                                pcVar32 = unaff_R12;
                                                pcVar21 = (char *)FUN_14009721e();
                                                uVar26 = SUB81(pcVar32,0);
                                                puVar38 = (undefined1 *)
                                                          ((longlong)auStackX_10 + lVar18 + -0x50);
                                                puVar42 = (undefined1 *)
                                                          ((longlong)auStackX_10 + lVar18 + -0x50);
                                                if (*unaff_R12 != '\0') goto LAB_14019be56;
                                                cVar53 = *(char *)((longlong)auStackX_10 +
                                                                  lVar18 + 0x51);
                                                if (cVar53 != -1) {
                                                  if (*(longlong *)
                                                       ((longlong)auStackX_10 + lVar18 + -8) !=
                                                      *(longlong *)
                                                       ((longlong)auStackX_10 + lVar18 + -0x10)) {
                                                    *(undefined8 *)
                                                     ((longlong)auStackX_10 + lVar18 + -0x58) =
                                                         0x14019d9e7;
                                                    pcVar25 = (char *)FUN_14034872d(pcVar24,&
                                                  DAT_1403e8e28,&DAT_1403e8e38);
                                                  puVar42 = (undefined1 *)
                                                            ((longlong)auStackX_10 + lVar18 + -0x50)
                                                  ;
                                                  lVar56 = 2;
                                                  }
                                                  uVar15 = puVar42[0x37];
                                                  uVar26 = puVar42[0x36];
                                                  param_4 = (char)*(undefined4 *)(puVar42 + 0x9c);
                                                  cVar35 = (char)*(undefined4 *)(puVar42 + 0x98);
                                                  cVar14 = (char)*(undefined4 *)(puVar42 + 0x94);
                                                  uVar51 = (undefined1)
                                                           *(undefined4 *)(puVar42 + 0x74);
                                                  goto LAB_14019ccbe;
                                                }
                                                uVar26 = 0x10;
                                                unaff_R12 = (char *)0xff;
                                                puVar28 = (undefined1 *)
                                                          ((longlong)auStackX_10 + lVar18 + -0x50);
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                              goto LAB_14019d0ec;
                            }
                          }
                        }
                        goto LAB_14019be56;
                      }
                      uVar26 = 5;
                      puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
                    }
                  }
                }
              }
LAB_14019d0ec:
              bVar57 = (byte)pcVar58;
              bVar55 = (byte)unaff_R13;
              uVar48 = 0x403e8e38;
              cVar29 = -0x18;
              *(undefined8 *)(puVar28 + -8) = 0x14019d0f1;
              pcVar21 = (char *)FUN_14034872d();
              puVar40 = puVar28;
              pcVar25 = pcVar21;
            }
            uVar17 = SUB84(pcVar21,0);
            *(undefined4 *)(puVar40 + 0x78) = uVar17;
            *(undefined4 *)(puVar40 + 0x7c) = uVar17;
            *(undefined4 *)(puVar40 + 0x80) = uVar17;
            *(undefined4 *)(puVar40 + 0x3c) = uVar17;
            *(undefined4 *)(puVar40 + 0xf8) = uVar17;
LAB_14019d1ec:
            cVar53 = (char)unaff_R12;
            bVar59 = (byte)pcVar60;
            cVar35 = (char)pcVar24;
            uVar15 = SUB81(pcVar21,0);
            lVar56 = 2;
            *(undefined4 *)(puVar40 + 0x84) = uVar48;
            *(undefined4 *)(puVar40 + 0x88) = uVar48;
            puVar41 = puVar40;
            goto LAB_14019d1fc;
          }
          if (*pcVar25 == '\x05') {
            uVar34 = *(undefined8 *)(pcVar25 + 0x18);
            lVar56 = *(longlong *)(pcVar25 + 8);
            uVar45 = *(undefined8 *)(pcVar25 + 0x10);
            *(undefined8 *)(&uStack0000000000000178 + lVar18) = uVar34;
            if (lVar56 == 0) {
              uVar34 = 0;
            }
            pcVar32 = (char *)(ulonglong)(lVar56 != 0);
            pcVar60 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
            *(char **)pcVar60 = pcVar32;
            uVar54 = 0;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = 0;
            *(longlong *)((longlong)auStackX_10 + lVar18 + 0x60) = lVar56;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68) = uVar45;
            *(char **)((longlong)auStackX_10 + lVar18 + 0x70) = pcVar32;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x78) = 0;
            *(longlong *)((longlong)auStackX_10 + lVar18 + 0x80) = lVar56;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x88) = uVar45;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x90) = uVar34;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x98) = 0;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x18) = 0xfe;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x34) = 2;
            lVar50 = 2;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x4c) = 0xff;
            unaff_R12 = (char *)((longlong)auStackX_10 + lVar18 + -0x10);
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x48) = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x44) = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x24) = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x28) = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x2c) = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x30) = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x38) = 2;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x16) = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x17) = 0xff;
            (&uStack00000000000000b8)[lVar18] = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x14) = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x20) = 0xff;
            *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x15) = 0xff;
LAB_14019a92e:
            bVar57 = (byte)pcVar58;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a936;
            lVar56 = FUN_1402b38cf(pcVar60);
            if (lVar56 == 0) goto switchD_14019a987_default;
            *(char **)((longlong)auStackX_10 + lVar18 + 0x98) = pcVar32;
            cVar29 = (char)*(undefined8 *)(lVar56 + 8);
            uVar48 = (undefined4)*(undefined8 *)(lVar56 + 0x10);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a957;
            FUN_1401a0bf6(unaff_R12);
            param_4 = (char)uVar54;
            uVar51 = (undefined1)in_R11;
            cVar14 = (char)in_R10;
            bVar61 = *(char *)((longlong)auStackX_10 + lVar18 + -0x10) != '\0';
            if (bVar61) {
              pcVar24 = *(char **)((longlong)auStackX_10 + lVar18 + -8);
            }
            pcVar21 = (char *)((ulonglong)pcVar58 & 0xff);
            if (bVar61) {
              pcVar58 = pcVar21;
            }
            else {
              pcVar58 = unaff_R12;
              pcVar32 = pcVar60;
              switch(*(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf)) {
              case 0:
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x18) != -2) {
                  pcVar24 = "breed";
LAB_14019d6b3:
                  *(char **)(&uStack00000000000000c0 + lVar18) = pcVar24;
                  *(undefined8 *)(&uStack00000000000000c8 + lVar18) = 5;
LAB_14019d77d:
                  plVar33 = (longlong *)((longlong)auStackX_10 + lVar18 + -0x10);
                  *plVar33 = (longlong)(&uStack00000000000000c0 + lVar18);
                  *(undefined4 **)((longlong)auStackX_10 + lVar18 + -8) = &DAT_140261c37;
                  pcVar58 = &DAT_1404de6c3;
                  *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d79c;
                  pcVar21 = (char *)FUN_1402b4164();
                  cVar29 = (char)plVar33;
                  pcVar24 = pcVar21;
                  goto LAB_14019d1ca;
                }
                pcVar32 = *(char **)((longlong)auStackX_10 + lVar18 + 0x98);
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x98) = 0;
                if (pcVar32 == (char *)0x0) {
LAB_14019d1af:
                  pcVar58 = "value is missingstruct variant EventTarget::Webview with 1 element";
                  pcVar32 = &DAT_00000010;
                  *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d1c0;
                  pcVar21 = (char *)FUN_1402b29c5();
                  *(char **)((longlong)auStackX_10 + lVar18 + -8) = pcVar21;
                }
                else {
                  *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a9b9;
                  pcVar21 = (char *)FUN_1401a0979();
                  param_4 = (char)uVar54;
                  uVar51 = (undefined1)in_R11;
                  cVar14 = (char)in_R10;
                  if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                    *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x18) =
                         *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                    pcVar58 = (char *)0x0;
                    goto LAB_14019a92e;
                  }
                }
                break;
              case 1:
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x15) != -1) {
                  *(char **)(&uStack00000000000000c0 + lVar18) = "handoverAnimation";
                  *(undefined8 *)(&uStack00000000000000c8 + lVar18) = 0x11;
                  goto LAB_14019d77d;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019abfa;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x15) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = (char *)0x1;
                  goto LAB_14019a92e;
                }
                break;
              case 2:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x20) != -1) {
                  pcVar24 = "duelVoice";
LAB_14019d6fa:
                  *(char **)(&uStack00000000000000c0 + lVar18) = pcVar24;
                  *(undefined8 *)(&uStack00000000000000c8 + lVar18) = 9;
                  goto LAB_14019d77d;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ab22;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x20) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = (char *)0x2;
                  goto LAB_14019a92e;
                }
                break;
              case 3:
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x14) != -1) {
                  pcVar24 = "keyboardSound";
LAB_14019d716:
                  *(char **)(&uStack00000000000000c0 + lVar18) = pcVar24;
                  *(undefined8 *)(&uStack00000000000000c8 + lVar18) = 0xd;
                  goto LAB_14019d77d;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ab8a;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x14) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = (char *)0x3;
                  goto LAB_14019a92e;
                }
                break;
              case 4:
                if ((&uStack00000000000000b8)[lVar18] != -1) {
                  *(char **)(&uStack00000000000000c0 + lVar18) = "mouseSound";
                  *(undefined8 *)(&uStack00000000000000c8 + lVar18) = 10;
                  goto LAB_14019d77d;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019aa8c;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  (&uStack00000000000000b8)[lVar18] =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = &DAT_00000004;
                  goto LAB_14019a92e;
                }
                break;
              case 5:
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x17) != -1) {
                  pcVar24 = "keyboardTone";
LAB_14019d732:
                  *(char **)(&uStack00000000000000c0 + lVar18) = pcVar24;
                  *(undefined8 *)(&uStack00000000000000c8 + lVar18) = 0xc;
                  goto LAB_14019d77d;
                }
                pcVar32 = *(char **)((longlong)auStackX_10 + lVar18 + 0x98);
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x98) = 0;
                if (pcVar32 == (char *)0x0) goto LAB_14019d1af;
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ac45;
                pcVar21 = (char *)FUN_1401a0740();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x17) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = &DAT_00000005;
                  goto LAB_14019a92e;
                }
                break;
              case 6:
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x16) != -1) {
                  pcVar24 = "mouseTone";
                  goto LAB_14019d6fa;
                }
                pcVar32 = *(char **)((longlong)auStackX_10 + lVar18 + 0x98);
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x98) = 0;
                if (pcVar32 == (char *)0x0) goto LAB_14019d1af;
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019acc1;
                pcVar21 = (char *)FUN_1401a050f();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x16) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = &DAT_00000006;
                  goto LAB_14019a92e;
                }
                break;
              case 7:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x38) != '\x02') {
                  pcVar24 = "keyboardVolume";
LAB_14019d74e:
                  *(char **)(&uStack00000000000000c0 + lVar18) = pcVar24;
                  *(undefined8 *)(&uStack00000000000000c8 + lVar18) = 0xe;
                  goto LAB_14019d77d;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019abbe;
                pcVar21 = (char *)FUN_1401a0497();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x38) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x19) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xe);
                  pcVar58 = &DAT_00000007;
                  goto LAB_14019a92e;
                }
                break;
              case 8:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x34) != '\x02') {
                  pcVar24 = "mouseVolume";
LAB_14019d67f:
                  *(char **)(&uStack00000000000000c0 + lVar18) = pcVar24;
                  *(undefined8 *)(&uStack00000000000000c8 + lVar18) = 0xb;
                  goto LAB_14019d77d;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ad2c;
                pcVar21 = (char *)FUN_1401a0497();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x34) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x1a) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xe);
                  pcVar58 = &DAT_00000008;
                  goto LAB_14019a92e;
                }
                break;
              case 9:
                if (lVar50 != 2) {
                  pcVar24 = "scale";
                  goto LAB_14019d6b3;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019aaf0;
                pcVar21 = (char *)FUN_140091adb();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                lVar50 = *(longlong *)((longlong)auStackX_10 + lVar18 + -0x10);
                if (lVar50 != 2) {
                  pcVar25 = *(char **)((longlong)auStackX_10 + lVar18 + -8);
                  pcVar58 = &DAT_00000009;
                  goto LAB_14019a92e;
                }
                break;
              case 10:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x30) != -1) {
                  pcVar24 = "showKeyLabels";
                  goto LAB_14019d716;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019acf5;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x30) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = &DAT_0000000a;
                  goto LAB_14019a92e;
                }
                break;
              case 0xb:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x2c) != -1) {
                  pcVar24 = "showKeyBubbles";
                  goto LAB_14019d74e;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019aa58;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x2c) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = (char *)0xb;
                  goto LAB_14019a92e;
                }
                break;
              case 0xc:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x28) != -1) {
                  pcVar24 = "privacyMode";
                  goto LAB_14019d67f;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019aac0;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x28) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = &DAT_0000000c;
                  goto LAB_14019a92e;
                }
                break;
              case 0xd:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x24) != -1) {
                  *(char **)(&uStack00000000000000c0 + lVar18) = "paused";
                  *(undefined8 *)(&uStack00000000000000c8 + lVar18) = 6;
                  goto LAB_14019d77d;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ac76;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x24) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = &DAT_0000000d;
                  goto LAB_14019a92e;
                }
                break;
              case 0xe:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x44) != -1) {
                  pcVar24 = "clickThrough";
                  goto LAB_14019d732;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019aa24;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x44) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = &DAT_0000000e;
                  goto LAB_14019a92e;
                }
                break;
              case 0xf:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x48) != -1) {
                  pcVar24 = "alwaysOnTop";
                  goto LAB_14019d67f;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ab56;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) == '\0') {
                  *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x48) =
                       *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                  pcVar58 = &DAT_0000000f;
                  goto LAB_14019a92e;
                }
                break;
              case 0x10:
                if (*(char *)((longlong)auStackX_10 + lVar18 + 0x4c) != -1) {
                  pcVar24 = "reducedMotion";
                  goto LAB_14019d716;
                }
                *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a9ed;
                pcVar21 = (char *)FUN_140091b26();
                param_4 = (char)uVar54;
                uVar51 = (undefined1)in_R11;
                cVar14 = (char)in_R10;
                if (*(char *)((longlong)auStackX_10 + lVar18 + -0x10) != '\0') break;
                *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x4c) =
                     *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0xf);
                pcVar58 = &DAT_00000010;
                goto LAB_14019a92e;
              default:
                goto switchD_14019a987_default;
              }
              cVar29 = (char)pcVar32;
              pcVar24 = *(char **)((longlong)auStackX_10 + lVar18 + -8);
            }
LAB_14019d1ca:
            bVar55 = (byte)lVar50;
            uVar26 = SUB81(pcVar58,0);
            uVar17 = SUB84(pcVar21,0);
            *(undefined4 *)((longlong)auStackX_10 + lVar18 + 0x28) = uVar17;
            *(undefined4 *)((longlong)auStackX_10 + lVar18 + 0x2c) = uVar17;
            *(undefined4 *)((longlong)auStackX_10 + lVar18 + 0x30) = uVar17;
            *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x14) = uVar17;
            *(undefined4 *)(&uStack00000000000000b8 + lVar18) = uVar17;
            pcVar25 = pcVar24;
            goto LAB_14019d1ec;
          }
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d61e;
          pcVar25 = (char *)FUN_1402b3ddb(pcVar25,(longlong)auStackX_10 + lVar18 + -0x1b,
                                          &DAT_1403f0c18);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        }
        goto LAB_14019d214;
      }
      uVar34 = *(undefined8 *)(&uStack0000000000000188 + lVar18);
      uVar45 = *(undefined8 *)(&uStack0000000000000190 + lVar18);
      uVar54 = *(undefined8 *)(&uStack00000000000001a0 + lVar18);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68) =
           *(undefined8 *)(&uStack0000000000000198 + lVar18);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x70) = uVar54;
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = uVar34;
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60) = uVar45;
      uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x6e8);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50) = 1;
      uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f0);
      *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
           *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f4);
      *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b3b9;
      FUN_14004b9b3(plVar43,uVar34);
      puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
      goto LAB_14019d56a;
    case 0x12:
      auVar62[0] = -((char)*plVar43 == 'g');
      auVar62[1] = -(*(char *)((longlong)plVar43 + 1) == 'e');
      auVar62[2] = -(*(char *)((longlong)plVar43 + 2) == 't');
      auVar62[3] = -(*(char *)((longlong)plVar43 + 3) == '_');
      auVar62[4] = -(*(char *)((longlong)plVar43 + 4) == 's');
      auVar62[5] = -(*(char *)((longlong)plVar43 + 5) == 'e');
      auVar62[6] = -(*(char *)((longlong)plVar43 + 6) == 't');
      auVar62[7] = -(*(char *)((longlong)plVar43 + 7) == 't');
      auVar62[8] = -((char)plVar43[1] == 'i');
      auVar62[9] = -(*(char *)((longlong)plVar43 + 9) == 'n');
      auVar62[10] = -(*(char *)((longlong)plVar43 + 10) == 'g');
      auVar62[0xb] = -(*(char *)((longlong)plVar43 + 0xb) == 's');
      auVar62[0xc] = -(*(char *)((longlong)plVar43 + 0xc) == '_');
      auVar62[0xd] = -(*(char *)((longlong)plVar43 + 0xd) == 's');
      auVar62[0xe] = -(*(char *)((longlong)plVar43 + 0xe) == 't');
      auVar62[0xf] = -(*(char *)((longlong)plVar43 + 0xf) == 'a');
      auVar66[0] = -((char)plVar43[2] == 't');
      auVar66[1] = -((char)((ulonglong)plVar43[2] >> 8) == 'e');
      auVar66[2] = 0xff;
      auVar66[3] = 0xff;
      auVar66[4] = 0xff;
      auVar66[5] = 0xff;
      auVar66[6] = 0xff;
      auVar66[7] = 0xff;
      auVar66[8] = 0xff;
      auVar66[9] = 0xff;
      auVar66[10] = 0xff;
      auVar66[0xb] = 0xff;
      auVar66[0xc] = 0xff;
      auVar66[0xd] = 0xff;
      auVar66[0xe] = 0xff;
      auVar66[0xf] = 0xff;
      auVar66 = auVar66 & auVar62;
      if ((ushort)((ushort)(SUB161(auVar66 >> 7,0) & 1) |
                   (ushort)(SUB161(auVar66 >> 0xf,0) & 1) << 1 |
                   (ushort)(SUB161(auVar66 >> 0x17,0) & 1) << 2 |
                   (ushort)(SUB161(auVar66 >> 0x1f,0) & 1) << 3 |
                   (ushort)(SUB161(auVar66 >> 0x27,0) & 1) << 4 |
                   (ushort)(SUB161(auVar66 >> 0x2f,0) & 1) << 5 |
                   (ushort)(SUB161(auVar66 >> 0x37,0) & 1) << 6 |
                   (ushort)(SUB161(auVar66 >> 0x3f,0) & 1) << 7 |
                   (ushort)(SUB161(auVar66 >> 0x47,0) & 1) << 8 |
                   (ushort)(SUB161(auVar66 >> 0x4f,0) & 1) << 9 |
                   (ushort)(SUB161(auVar66 >> 0x57,0) & 1) << 10 |
                   (ushort)(SUB161(auVar66 >> 0x5f,0) & 1) << 0xb |
                   (ushort)(SUB161(auVar66 >> 0x67,0) & 1) << 0xc |
                   (ushort)(SUB161(auVar66 >> 0x6f,0) & 1) << 0xd |
                   (ushort)(SUB161(auVar66 >> 0x77,0) & 1) << 0xe |
                  (ushort)(byte)(auVar66[0xf] >> 7) << 0xf) != 0xffff) {
        auVar63[0] = -((char)*plVar43 == 'r');
        auVar63[1] = -(*(char *)((longlong)plVar43 + 1) == 'e');
        auVar63[2] = -(*(char *)((longlong)plVar43 + 2) == 'q');
        auVar63[3] = -(*(char *)((longlong)plVar43 + 3) == 'u');
        auVar63[4] = -(*(char *)((longlong)plVar43 + 4) == 'e');
        auVar63[5] = -(*(char *)((longlong)plVar43 + 5) == 's');
        auVar63[6] = -(*(char *)((longlong)plVar43 + 6) == 't');
        auVar63[7] = -(*(char *)((longlong)plVar43 + 7) == '_');
        auVar63[8] = -((char)plVar43[1] == 'p');
        auVar63[9] = -(*(char *)((longlong)plVar43 + 9) == 'e');
        auVar63[10] = -(*(char *)((longlong)plVar43 + 10) == 'r');
        auVar63[0xb] = -(*(char *)((longlong)plVar43 + 0xb) == 'm');
        auVar63[0xc] = -(*(char *)((longlong)plVar43 + 0xc) == 'i');
        auVar63[0xd] = -(*(char *)((longlong)plVar43 + 0xd) == 's');
        auVar63[0xe] = -(*(char *)((longlong)plVar43 + 0xe) == 's');
        auVar63[0xf] = -(*(char *)((longlong)plVar43 + 0xf) == 'i');
        auVar67[0] = -((char)plVar43[2] == 'o');
        auVar67[1] = -((char)((ulonglong)plVar43[2] >> 8) == 'n');
        auVar67[2] = 0xff;
        auVar67[3] = 0xff;
        auVar67[4] = 0xff;
        auVar67[5] = 0xff;
        auVar67[6] = 0xff;
        auVar67[7] = 0xff;
        auVar67[8] = 0xff;
        auVar67[9] = 0xff;
        auVar67[10] = 0xff;
        auVar67[0xb] = 0xff;
        auVar67[0xc] = 0xff;
        auVar67[0xd] = 0xff;
        auVar67[0xe] = 0xff;
        auVar67[0xf] = 0xff;
        auVar67 = auVar67 & auVar63;
        if ((ushort)((ushort)(SUB161(auVar67 >> 7,0) & 1) |
                     (ushort)(SUB161(auVar67 >> 0xf,0) & 1) << 1 |
                     (ushort)(SUB161(auVar67 >> 0x17,0) & 1) << 2 |
                     (ushort)(SUB161(auVar67 >> 0x1f,0) & 1) << 3 |
                     (ushort)(SUB161(auVar67 >> 0x27,0) & 1) << 4 |
                     (ushort)(SUB161(auVar67 >> 0x2f,0) & 1) << 5 |
                     (ushort)(SUB161(auVar67 >> 0x37,0) & 1) << 6 |
                     (ushort)(SUB161(auVar67 >> 0x3f,0) & 1) << 7 |
                     (ushort)(SUB161(auVar67 >> 0x47,0) & 1) << 8 |
                     (ushort)(SUB161(auVar67 >> 0x4f,0) & 1) << 9 |
                     (ushort)(SUB161(auVar67 >> 0x57,0) & 1) << 10 |
                     (ushort)(SUB161(auVar67 >> 0x5f,0) & 1) << 0xb |
                     (ushort)(SUB161(auVar67 >> 0x67,0) & 1) << 0xc |
                     (ushort)(SUB161(auVar67 >> 0x6f,0) & 1) << 0xd |
                     (ushort)(SUB161(auVar67 >> 0x77,0) & 1) << 0xe |
                    (ushort)(byte)(auVar67[0xf] >> 7) << 0xf) != 0xffff) break;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a170;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
        plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1b28);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a188;
        memcpy(plVar43,param_2 + 0x200,400);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
             *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
             *(undefined8 *)(param_2 + 0x3a0);
        pvVar22 = (void *)((longlong)register0x00000020 + lVar18 + 0xa18);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a1bd;
        memcpy(pvVar22,param_2,0x200);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a1d3;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x568),param_2 + 0x200,400);
        puVar20 = (undefined8 *)(&uStack00000000000000e0 + lVar18);
        *(undefined8 *)(&uStack00000000000000f0 + lVar18) = *(undefined8 *)(param_2 + 0x3a0);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *puVar20 = *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)(&uStack00000000000000e8 + lVar18) = uVar34;
        *(undefined8 *)(&uStack00000000000001b0 + lVar18) = 0;
        *(undefined **)(&uStack0000000000000180 + lVar18) = &DAT_1403f5e99;
        *(undefined8 *)(&uStack0000000000000188 + lVar18) = 0x12;
        *(char **)(&uStack0000000000000190 + lVar18) = "kindInva";
        *(undefined8 *)(&uStack0000000000000198 + lVar18) = 4;
        *(void **)(&uStack00000000000001a0 + lVar18) = pvVar22;
        *(undefined8 **)(&uStack00000000000001a8 + lVar18) = puVar20;
        pcVar24 = (char *)((longlong)auStackX_10 + lVar18 + 0x50);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a241;
        FUN_1400dc48f(pcVar24);
        puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        if (*pcVar24 != -1) {
          uVar34 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50);
          uVar45 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58);
          uVar54 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60);
          uVar70 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68);
          goto LAB_14019a546;
        }
        uVar34 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58);
        uVar45 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60);
        uVar54 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68);
        *(undefined8 *)(&uStack00000000000001b0 + lVar18) = 0;
        *(undefined **)(&uStack0000000000000180 + lVar18) = &DAT_1403f5e99;
        *(undefined8 *)(&uStack0000000000000188 + lVar18) = 0x12;
        *(char **)(&uStack0000000000000190 + lVar18) = "state";
        *(undefined8 *)(&uStack0000000000000198 + lVar18) = 5;
        *(void **)(&uStack00000000000001a0 + lVar18) = pvVar22;
        *(undefined8 **)(&uStack00000000000001a8 + lVar18) = puVar20;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b6c7;
        FUN_14019d9f4((char *)((longlong)register0x00000020 + lVar18 + 0x388));
        if (*(char *)((longlong)register0x00000020 + lVar18 + 0x388) != -1) {
          uVar54 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x388);
          uVar70 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x390);
          uVar11 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3a0);
          *(undefined8 *)(&uStack0000000000000198 + lVar18) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x398);
          *(undefined8 *)(&uStack00000000000001a0 + lVar18) = uVar11;
          *(undefined8 *)(&uStack0000000000000188 + lVar18) = uVar54;
          *(undefined8 *)(&uStack0000000000000190 + lVar18) = uVar70;
          uVar54 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x6e8);
          *(undefined8 *)(&uStack0000000000000180 + lVar18) = 1;
          uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f0);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
               *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f4);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b722;
          FUN_14004b9b3(plVar43,uVar54);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b739;
          FUN_140257206(uVar34,uVar45,1,1);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          goto LAB_14019c0ac;
        }
        plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x520);
        lVar56 = *(longlong *)((longlong)register0x00000020 + lVar18 + 0x390);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c912;
        FUN_14019ef45(&uStack0000000000000180 + lVar18,uVar45,uVar54);
        lVar50 = *(longlong *)(&uStack0000000000000180 + lVar18);
        if (lVar50 == -1) {
          *(undefined1 *)(lVar56 + 0x1d6) = 1;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ced7;
          FUN_140125059((longlong *)((longlong)register0x00000020 + lVar18 + 0x518));
          lVar56 = *(longlong *)((longlong)register0x00000020 + lVar18 + 0x518);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019cef1;
          FUN_140257206(uVar34,uVar45,1,1);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          if (lVar56 == -1) goto LAB_14019c950;
          *(longlong *)(&uStack0000000000000188 + lVar18) = lVar56;
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x528);
          *(longlong *)(&uStack0000000000000190 + lVar18) = *plVar43;
          *(undefined8 *)(&uStack0000000000000198 + lVar18) = uVar34;
          *(undefined8 *)(&uStack00000000000001a0 + lVar18) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x530);
          *(undefined8 *)(&uStack0000000000000180 + lVar18) = 0;
        }
        else {
          uVar54 = *(undefined8 *)(&uStack0000000000000190 + lVar18);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x528) =
               *(undefined8 *)(&uStack0000000000000188 + lVar18);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x530) = uVar54;
          *(longlong *)((longlong)register0x00000020 + lVar18 + 0x520) = lVar50;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c950;
          FUN_140257206(uVar34,uVar45,1,1);
          puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
LAB_14019c950:
          puVar41 = puVar28;
          *(undefined8 *)(puVar41 + -8) = 0x14019c963;
          FUN_14004b888(puVar41 + 0x3c8,plVar43);
          cVar14 = puVar41[0x3c8];
          if (cVar14 == -1) {
            *(undefined8 *)(puVar41 + 0x100) = *(undefined8 *)(puVar41 + 0x3d0);
            *(undefined8 *)(puVar41 + 0xa0) = 0;
            *(undefined8 *)(puVar41 + 0xa8) = 1;
            *(undefined8 *)(puVar41 + 0xb0) = 0;
            *(undefined8 *)(puVar41 + 0x3d8) = 0x60000020;
            *(char **)(puVar41 + 0x3c8) = pcVar24;
            *(undefined ***)(puVar41 + 0x3d0) = &PTR_DAT_140476280;
            *(undefined8 *)(puVar41 + -8) = 0x14019d051;
            cVar14 = FUN_1402b1ef6();
            if (cVar14 != '\0') goto LAB_14019d5a5;
            plVar43 = *(longlong **)(puVar41 + 0xa0);
            *(undefined8 *)(puVar41 + 0x40) = *(undefined8 *)(puVar41 + 0xa8);
            *(undefined8 *)(puVar41 + 0x48) = *(undefined8 *)(puVar41 + 0xb0);
            *(undefined8 *)(puVar41 + -8) = 0x14019d07a;
            FUN_14002e71d(puVar41 + 0x100);
            cVar14 = '\x03';
          }
          else {
            *(undefined4 *)(puVar41 + 0xa3) = *(undefined4 *)(puVar41 + 0x3cc);
            *(undefined4 *)(puVar41 + 0xa0) = *(undefined4 *)(puVar41 + 0x3c9);
            plVar43 = *(longlong **)(puVar41 + 0x3d0);
            *(undefined8 *)(puVar41 + 0x40) = *(undefined8 *)(puVar41 + 0x3d8);
            *(undefined8 *)(puVar41 + 0x48) = *(undefined8 *)(puVar41 + 0x3e0);
          }
          puVar41[0x1c8] = cVar14;
          *(undefined4 *)(puVar41 + 0x1c9) = *(undefined4 *)(puVar41 + 0xa0);
          *(undefined4 *)(puVar41 + 0x1cc) = *(undefined4 *)(puVar41 + 0xa3);
          *(longlong **)(puVar41 + 0x1d0) = plVar43;
          *(undefined8 *)(puVar41 + 0x1d8) = *(undefined8 *)(puVar41 + 0x40);
          *(undefined8 *)(puVar41 + 0x1e0) = *(undefined8 *)(puVar41 + 0x48);
          *(undefined8 *)(puVar41 + 0x1c0) = 1;
        }
        *(undefined8 *)(puVar41 + -8) = 0x14019d0d7;
        FUN_14019efe9(puVar41 + 0x5a8,puVar41 + 0x1c0);
LAB_14019c0ac:
        puVar28 = puVar41 + 0x120;
        puVar40 = puVar41;
        goto LAB_14019d572;
      }
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ad70;
      memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ad88;
      memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1b28),param_2 + 0x200,400);
      uVar34 = *(undefined8 *)(param_2 + 0x398);
      *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
           *(undefined8 *)(param_2 + 0x390);
      *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
      *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
           *(undefined8 *)(param_2 + 0x3a0);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019adbd;
      memcpy((void *)((longlong)register0x00000020 + lVar18 + 0xa18),param_2,0x200);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019add3;
      memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x568),param_2 + 0x200,400);
      *(undefined8 *)(&uStack00000000000000d0 + lVar18) = *(undefined8 *)(param_2 + 0x3a0);
      uVar34 = *(undefined8 *)(param_2 + 0x398);
      *(undefined8 *)(&uStack00000000000000c0 + lVar18) = *(undefined8 *)(param_2 + 0x390);
      *(undefined8 *)(&uStack00000000000000c8 + lVar18) = uVar34;
      *(undefined8 *)(&uStack00000000000001b0 + lVar18) = 0;
      *(undefined **)(&uStack0000000000000180 + lVar18) = &DAT_1403f5e87;
      *(undefined8 *)(&uStack0000000000000188 + lVar18) = 0x12;
      *(char **)(&uStack0000000000000190 + lVar18) = "state";
      *(undefined8 *)(&uStack0000000000000198 + lVar18) = 5;
      *(void **)(&uStack00000000000001a0 + lVar18) =
           (void *)((longlong)register0x00000020 + lVar18 + 0xa18);
      *(undefined1 **)(&uStack00000000000001a8 + lVar18) = &uStack00000000000000c0 + lVar18;
      plVar43 = (longlong *)(&uStack00000000000000e0 + lVar18);
      *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ae3f;
      FUN_14019d9f4(plVar43);
      if ((char)*plVar43 == -1) {
        lVar56 = *(longlong *)(&uStack00000000000000e8 + lVar18);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b3da;
        FUN_140293273((int *)((longlong)register0x00000020 + lVar18 + 0x388),lVar56 + 0x20);
        lVar50 = *(longlong *)((longlong)register0x00000020 + lVar18 + 0x390);
        uVar19 = CONCAT71(uVar47,*(undefined1 *)((longlong)register0x00000020 + lVar18 + 0x398));
        if (*(int *)((longlong)register0x00000020 + lVar18 + 0x388) == 1) {
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b3f5;
          FUN_14024ca22(lVar50,uVar19 & 0xffffffff);
          uVar34 = 0x18;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b407;
          puVar20 = (undefined8 *)FUN_1402c74e0(0,0x18);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          if (puVar20 == (undefined8 *)0x0) goto LAB_14019d885;
          *puVar20 = 0x73676e6974746553;
          puVar20[1] = 0x616e752065726120;
          puVar20[2] = 0x656c62616c696176;
          uVar45 = 0x18;
LAB_14019c4f4:
          *(undefined8 *)(puVar41 + 0x40) = uVar34;
          *(undefined8 **)(puVar41 + 0x48) = puVar20;
          *(undefined8 *)(puVar41 + 0x50) = uVar45;
          *(undefined8 *)(puVar41 + -8) = 0x14019c514;
          FUN_14004b888(puVar41 + 0xa0);
          cVar14 = puVar41[0xa0];
          if (cVar14 == -1) {
            *(undefined8 *)(puVar41 + 0x180) = *(undefined8 *)(puVar41 + 0xa8);
            *(undefined8 *)(puVar41 + 0x120) = 0;
            *(undefined8 *)(puVar41 + 0x128) = 1;
            *(undefined8 *)(puVar41 + 0x130) = 0;
            *(undefined8 *)(puVar41 + 0xb0) = 0x60000020;
            *(longlong **)(puVar41 + 0xa0) = plVar43;
            *(undefined ***)(puVar41 + 0xa8) = &PTR_DAT_140476280;
            *(undefined8 *)(puVar41 + -8) = 0x14019c59d;
            cVar14 = FUN_1402b1ef6();
            if (cVar14 != '\0') goto LAB_14019d5a5;
            plVar43 = *(longlong **)(puVar41 + 0x120);
            *(undefined8 *)(puVar41 + 0x160) = *(undefined8 *)(puVar41 + 0x128);
            *(undefined8 *)(puVar41 + 0x168) = *(undefined8 *)(puVar41 + 0x130);
            *(undefined8 *)(puVar41 + -8) = 0x14019c5c9;
            FUN_14002e71d(puVar41 + 0x180);
            cVar14 = '\x03';
          }
          else {
            *(undefined4 *)(puVar41 + 0x123) = *(undefined4 *)(puVar41 + 0xa4);
            *(undefined4 *)(puVar41 + 0x120) = *(undefined4 *)(puVar41 + 0xa1);
            plVar43 = *(longlong **)(puVar41 + 0xa8);
            *(undefined8 *)(puVar41 + 0x160) = *(undefined8 *)(puVar41 + 0xb0);
            *(undefined8 *)(puVar41 + 0x168) = *(undefined8 *)(puVar41 + 0xb8);
          }
          puVar41[0x1c8] = cVar14;
          *(undefined4 *)(puVar41 + 0x1c9) = *(undefined4 *)(puVar41 + 0x120);
          *(undefined4 *)(puVar41 + 0x1cc) = *(undefined4 *)(puVar41 + 0x123);
          *(longlong **)(puVar41 + 0x1d0) = plVar43;
          *(undefined8 *)(puVar41 + 0x1d8) = *(undefined8 *)(puVar41 + 0x160);
          *(undefined8 *)(puVar41 + 0x1e0) = *(undefined8 *)(puVar41 + 0x168);
          *(undefined8 *)(puVar41 + 0x1c0) = 0xffffffffffffffff;
          puVar40 = puVar41;
        }
        else {
          uVar48 = *(undefined4 *)(lVar50 + 0x2a);
          uVar6 = *(undefined2 *)(lVar50 + 0x2e);
          uVar51 = *(undefined1 *)(lVar50 + 0x30);
          uVar7 = *(undefined2 *)(lVar50 + 0x28);
          uVar34 = *(undefined8 *)(lVar50 + 8);
          *(undefined4 *)(&uStack00000000000000b8 + lVar18) = *(undefined4 *)(lVar50 + 0x31);
          *(undefined2 *)((longlong)auStackX_10 + lVar18 + -0x14) = *(undefined2 *)(lVar50 + 0x35);
          *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x38) = *(undefined1 *)(lVar50 + 0x37);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b970;
          FUN_1401ee530(&uStack0000000000000188 + lVar18,lVar50 + 0x10);
          *(undefined4 *)(&uStack00000000000001a2 + lVar18) = uVar48;
          *(undefined2 *)(&uStack00000000000001a6 + lVar18) = uVar6;
          (&uStack00000000000001a8)[lVar18] = uVar51;
          *(undefined2 *)(&uStack00000000000001a0 + lVar18) = uVar7;
          *(undefined8 *)(&uStack0000000000000180 + lVar18) = uVar34;
          *(undefined4 *)(&uStack00000000000001a9 + lVar18) =
               *(undefined4 *)(&uStack00000000000000b8 + lVar18);
          *(undefined2 *)(&uStack00000000000001ad + lVar18) =
               *(undefined2 *)((longlong)auStackX_10 + lVar18 + -0x14);
          (&uStack00000000000001af)[lVar18] = *(undefined1 *)((longlong)auStackX_10 + lVar18 + 0x38)
          ;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b9ad;
          FUN_14024ca22(lVar50,uVar19 & 0xffffffff);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b9c7;
          FUN_140293273((int *)((longlong)register0x00000020 + lVar18 + 0x388),lVar56 + 0xf8);
          lVar56 = *(longlong *)((longlong)register0x00000020 + lVar18 + 0x390);
          uVar19 = CONCAT71(uVar47,*(undefined1 *)((longlong)register0x00000020 + lVar18 + 0x398));
          if (*(int *)((longlong)register0x00000020 + lVar18 + 0x388) == 1) {
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b9e3;
            FUN_14024ca22(lVar56,uVar19 & 0xffffffff);
            uVar34 = 0x1a;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b9f5;
            puVar20 = (undefined8 *)FUN_1402c74e0(0,0x1a);
            puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            if (puVar20 == (undefined8 *)0x0) goto LAB_14019d8ac;
            *(undefined8 *)((longlong)puVar20 + 10) = 0x616e752073692065;
            *(undefined8 *)((longlong)puVar20 + 0x12) = 0x656c62616c696176;
            *puVar20 = 0x7473207475706e49;
            puVar20[1] = 0x7520736920657461;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ba20;
            FUN_1402b242b(&uStack0000000000000188 + lVar18);
            puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            uVar45 = 0x1a;
LAB_14019c4ec:
            plVar43 = (longlong *)(puVar41 + 0x120);
            goto LAB_14019c4f4;
          }
          uVar34 = *(undefined8 *)(&uStack0000000000000188 + lVar18);
          uVar45 = *(undefined8 *)(&uStack0000000000000190 + lVar18);
          uVar54 = *(undefined8 *)(&uStack0000000000000198 + lVar18);
          uVar70 = *(undefined8 *)(&uStack00000000000001a0 + lVar18);
          uVar11 = *(undefined8 *)(&uStack00000000000001a8 + lVar18);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x38e) =
               *(undefined8 *)(&uStack0000000000000180 + lVar18);
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x396) = uVar34;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x39e) = uVar45;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3a6) = uVar54;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3ae) = uVar70;
          *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3b6) = uVar11;
          uVar48 = *(undefined4 *)(lVar56 + 0x68);
          uVar34 = *(undefined8 *)(lVar56 + 0x58);
          uVar45 = *(undefined8 *)(lVar56 + 0x60);
          plVar33 = (longlong *)((longlong)auStackX_10 + lVar18 + 0x50);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c441;
          FUN_140005a00(plVar33,uVar34,uVar45);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + 0x68) = uVar48;
          uVar51 = *(undefined1 *)(lVar56 + 0x89);
          plVar43 = (longlong *)(ulonglong)CONCAT31((int3)((uint)uVar48 >> 8),uVar51);
          uVar26 = *(undefined1 *)(lVar56 + 0x8b);
          lVar50 = *plVar33;
          uVar34 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58);
          puVar20 = *(undefined8 **)((longlong)auStackX_10 + lVar18 + 0x60);
          uVar45 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c46b;
          FUN_14024ca22(lVar56,uVar19 & 0xffffffff);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          puVar40 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          if (lVar50 == -1) goto LAB_14019c4ec;
          *(longlong *)(&uStack0000000000000180 + lVar18) = lVar50;
          *(undefined8 *)(&uStack0000000000000188 + lVar18) = uVar34;
          *(undefined8 **)(&uStack0000000000000190 + lVar18) = puVar20;
          *(undefined8 *)(&uStack0000000000000198 + lVar18) = uVar45;
          (&uStack00000000000001a0)[lVar18] = uVar26;
          (&uStack00000000000001a1)[lVar18] = uVar51;
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x390);
          uVar45 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x398);
          uVar54 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3a0);
          uVar70 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3a8);
          uVar11 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3b0);
          *(undefined8 *)(&uStack00000000000001a2 + lVar18) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x388);
          *(undefined8 *)(&uStack00000000000001aa + lVar18) = uVar34;
          *(undefined8 *)(&uStack00000000000001b2 + lVar18) = uVar45;
          *(undefined8 *)(&uStack00000000000001ba + lVar18) = uVar54;
          *(undefined8 *)(&uStack00000000000001c2 + lVar18) = uVar70;
          *(undefined8 *)(&uStack00000000000001ca + lVar18) = uVar11;
          *(undefined8 *)(&uStack00000000000001d0 + lVar18) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3b6);
        }
        *(undefined8 *)(puVar40 + -8) = 0x14019c629;
        FUN_14019ec11(puVar40 + 0x5a8,puVar40 + 0x1c0);
      }
      else {
        *(undefined8 *)(&uStack0000000000000198 + lVar18) =
             *(undefined8 *)(&uStack00000000000000f0 + lVar18);
        *(undefined8 *)(&uStack00000000000001a0 + lVar18) =
             *(undefined8 *)(&uStack00000000000000f8 + lVar18);
        *(undefined8 *)(&uStack0000000000000188 + lVar18) =
             *(undefined8 *)(&uStack00000000000000e0 + lVar18);
        *(undefined8 *)(&uStack0000000000000190 + lVar18) =
             *(undefined8 *)(&uStack00000000000000e8 + lVar18);
        uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x6e8);
        *(undefined8 *)(&uStack0000000000000180 + lVar18) = 1;
        uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f0);
        *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
             *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x6f4);
        *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ae99;
        FUN_14004b9b3((void *)((longlong)register0x00000020 + lVar18 + 0x1b28),uVar34);
        puVar40 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
      }
      puVar28 = puVar40 + 0x100;
      goto LAB_14019d572;
    case 0x13:
      auVar69[0] = -(*(char *)((longlong)plVar43 + 3) == 'e');
      auVar69[1] = -(*(char *)((longlong)plVar43 + 4) == 't');
      auVar69[2] = -(*(char *)((longlong)plVar43 + 5) == '_');
      auVar69[3] = -(*(char *)((longlong)plVar43 + 6) == 'w');
      auVar69[4] = -(*(char *)((longlong)plVar43 + 7) == 'i');
      auVar69[5] = -((char)plVar43[1] == 'n');
      auVar69[6] = -(*(char *)((longlong)plVar43 + 9) == 'd');
      auVar69[7] = -(*(char *)((longlong)plVar43 + 10) == 'o');
      auVar69[8] = -(*(char *)((longlong)plVar43 + 0xb) == 'w');
      auVar69[9] = -(*(char *)((longlong)plVar43 + 0xc) == '_');
      auVar69[10] = -(*(char *)((longlong)plVar43 + 0xd) == 'b');
      auVar69[0xb] = -(*(char *)((longlong)plVar43 + 0xe) == 'o');
      auVar69[0xc] = -(*(char *)((longlong)plVar43 + 0xf) == 'u');
      auVar69[0xd] = -((char)plVar43[2] == 'n');
      auVar69[0xe] = -(*(char *)((longlong)plVar43 + 0x11) == 'd');
      auVar69[0xf] = -(*(char *)((longlong)plVar43 + 0x12) == 's');
      auVar65[0] = -((char)*plVar43 == 'r');
      auVar65[1] = -(*(char *)((longlong)plVar43 + 1) == 'e');
      auVar65[2] = -(*(char *)((longlong)plVar43 + 2) == 's');
      auVar65[3] = -(*(char *)((longlong)plVar43 + 3) == 'e');
      auVar65[4] = -(*(char *)((longlong)plVar43 + 4) == 't');
      auVar65[5] = -(*(char *)((longlong)plVar43 + 5) == '_');
      auVar65[6] = -(*(char *)((longlong)plVar43 + 6) == 'w');
      auVar65[7] = -(*(char *)((longlong)plVar43 + 7) == 'i');
      auVar65[8] = -((char)plVar43[1] == 'n');
      auVar65[9] = -(*(char *)((longlong)plVar43 + 9) == 'd');
      auVar65[10] = -(*(char *)((longlong)plVar43 + 10) == 'o');
      auVar65[0xb] = -(*(char *)((longlong)plVar43 + 0xb) == 'w');
      auVar65[0xc] = -(*(char *)((longlong)plVar43 + 0xc) == '_');
      auVar65[0xd] = -(*(char *)((longlong)plVar43 + 0xd) == 'b');
      auVar65[0xe] = -(*(char *)((longlong)plVar43 + 0xe) == 'o');
      auVar65[0xf] = -(*(char *)((longlong)plVar43 + 0xf) == 'u');
      auVar65 = auVar65 & auVar69;
      if ((ushort)((ushort)(SUB161(auVar65 >> 7,0) & 1) |
                   (ushort)(SUB161(auVar65 >> 0xf,0) & 1) << 1 |
                   (ushort)(SUB161(auVar65 >> 0x17,0) & 1) << 2 |
                   (ushort)(SUB161(auVar65 >> 0x1f,0) & 1) << 3 |
                   (ushort)(SUB161(auVar65 >> 0x27,0) & 1) << 4 |
                   (ushort)(SUB161(auVar65 >> 0x2f,0) & 1) << 5 |
                   (ushort)(SUB161(auVar65 >> 0x37,0) & 1) << 6 |
                   (ushort)(SUB161(auVar65 >> 0x3f,0) & 1) << 7 |
                   (ushort)(SUB161(auVar65 >> 0x47,0) & 1) << 8 |
                   (ushort)(SUB161(auVar65 >> 0x4f,0) & 1) << 9 |
                   (ushort)(SUB161(auVar65 >> 0x57,0) & 1) << 10 |
                   (ushort)(SUB161(auVar65 >> 0x5f,0) & 1) << 0xb |
                   (ushort)(SUB161(auVar65 >> 0x67,0) & 1) << 0xc |
                   (ushort)(SUB161(auVar65 >> 0x6f,0) & 1) << 0xd |
                   (ushort)(SUB161(auVar65 >> 0x77,0) & 1) << 0xe |
                  (ushort)(byte)(auVar65[0xf] >> 7) << 0xf) == 0xffff) {
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019aebc;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
        plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1b28);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019aed4;
        memcpy(plVar43,param_2 + 0x200,400);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
             *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
             *(undefined8 *)(param_2 + 0x3a0);
        puVar28 = &uStack0000000000000180 + lVar18;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019af09;
        memcpy(puVar28,param_2,0x200);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019af1f;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x388),param_2 + 0x200,400);
        *(undefined8 *)(&uStack0000000000000130 + lVar18) = *(undefined8 *)(param_2 + 0x3a0);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)(&uStack0000000000000120 + lVar18) = *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)(&uStack0000000000000128 + lVar18) = uVar34;
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019af50;
        FUN_14019f90b((int *)((longlong)register0x00000020 + lVar18 + 0xa18),param_2);
        if (*(int *)((longlong)register0x00000020 + lVar18 + 0xa18) == -1) {
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa20);
          uVar45 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa28);
          uVar54 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa38);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68) =
               *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa30);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x70) = uVar54;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = uVar34;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x60) = uVar45;
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x508);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x50) = 1;
          uVar48 = *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x510);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x28) =
               *(undefined4 *)((longlong)register0x00000020 + lVar18 + 0x514);
          *(undefined4 *)((longlong)auStackX_10 + lVar18 + -0x30) = uVar48;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b4d5;
          FUN_14004b9b3(plVar43,uVar34);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        }
        else {
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019af75;
          memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x568),
                 (void *)((longlong)register0x00000020 + lVar18 + 0xa18),0x380);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x80) = 0;
          *(undefined **)((longlong)auStackX_10 + lVar18 + 0x50) = &DAT_1403f5eca;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = 0x13;
          *(char **)((longlong)auStackX_10 + lVar18 + 0x60) = "width";
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68) = 5;
          *(undefined1 **)((longlong)auStackX_10 + lVar18 + 0x70) = puVar28;
          *(undefined1 **)((longlong)auStackX_10 + lVar18 + 0x78) = &uStack0000000000000120 + lVar18
          ;
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019afca;
          FUN_14019faac(&uStack00000000000000c0 + lVar18);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          if ((&uStack00000000000000c0)[lVar18] == -1) {
            uVar45 = *(undefined8 *)(&uStack00000000000000c8 + lVar18);
            uVar34 = *(undefined8 *)(&uStack00000000000000d0 + lVar18);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x80) = 0;
            *(undefined **)((longlong)auStackX_10 + lVar18 + 0x50) = &DAT_1403f5eca;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x58) = 0x13;
            *(char **)((longlong)auStackX_10 + lVar18 + 0x60) = "height";
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + 0x68) = 6;
            *(undefined1 **)((longlong)auStackX_10 + lVar18 + 0x70) = puVar28;
            *(undefined1 **)((longlong)auStackX_10 + lVar18 + 0x78) =
                 &uStack0000000000000120 + lVar18;
            pcVar24 = (char *)((longlong)auStackX_10 + lVar18 + -0x10);
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b792;
            FUN_14019faac(pcVar24);
            puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            if (*pcVar24 == -1) {
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x28) =
                   *(undefined8 *)((longlong)auStackX_10 + lVar18);
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x30) =
                   *(undefined8 *)((longlong)auStackX_10 + lVar18 + -8);
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c9d8;
              FUN_14019fc42(&uStack00000000000000e8 + lVar18,
                            (longlong)register0x00000020 + lVar18 + 0x568,uVar45,uVar34);
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c9e8;
              FUN_14002df4c((undefined1 *)((longlong)register0x00000020 + lVar18 + 0xa18));
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019c9f5;
              FUN_14002e28b((longlong)register0x00000020 + lVar18 + 0x780);
              *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa30) =
                   *(undefined8 *)(&uStack00000000000000f8 + lVar18);
              uVar34 = *(undefined8 *)(&uStack00000000000000f0 + lVar18);
              *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa20) =
                   *(undefined8 *)(&uStack00000000000000e8 + lVar18);
              *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0xa28) = uVar34;
              *(undefined1 *)((longlong)register0x00000020 + lVar18 + 0xa18) = 0xff;
              *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019ca19;
              FUN_14014af8a(plVar43,(longlong)register0x00000020 + lVar18 + 0xa18);
              puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
              goto LAB_14019b800;
            }
            puVar20 = (undefined8 *)((longlong)auStackX_10 + lVar18 + -0x10);
            uVar34 = *puVar20;
            uVar45 = puVar20[1];
            uVar54 = *(undefined8 *)((longlong)auStackX_10 + lVar18);
            uVar70 = *(undefined8 *)((longlong)auStackX_10 + lVar18 + 8);
          }
          else {
            uVar34 = *(undefined8 *)(&uStack00000000000000c0 + lVar18);
            uVar45 = *(undefined8 *)(&uStack00000000000000c8 + lVar18);
            uVar54 = *(undefined8 *)(&uStack00000000000000d0 + lVar18);
            uVar70 = *(undefined8 *)(&uStack00000000000000d8 + lVar18);
          }
          *(undefined8 *)(puVar41 + 0xb8) = uVar54;
          *(undefined8 *)(puVar41 + 0xc0) = uVar70;
          *(undefined8 *)(puVar41 + 0xa8) = uVar34;
          *(undefined8 *)(puVar41 + 0xb0) = uVar45;
          *(undefined8 *)(puVar41 + 0xa0) = 1;
          *(undefined4 *)(puVar41 + 0x28) = *(undefined4 *)(puVar41 + 0x554);
          *(undefined4 *)(puVar41 + 0x20) = *(undefined4 *)(puVar41 + 0x550);
          *(undefined8 *)(puVar41 + -8) = 0x14019b7e6;
          FUN_14004b9b3(plVar43,*(undefined8 *)(puVar41 + 0x548));
          *(undefined8 *)(puVar41 + -8) = 0x14019b7f3;
          FUN_14002df4c(puVar41 + 0xa58);
          *(undefined8 *)(puVar41 + -8) = 0x14019b800;
          FUN_14002e28b(puVar41 + 0x7c0);
        }
LAB_14019b800:
        puVar28 = puVar41 + 0x160;
        goto LAB_14019cd96;
      }
      break;
    case 0x15:
      auVar68[0] = -(*(char *)((longlong)plVar43 + 5) == 'p');
      auVar68[1] = -(*(char *)((longlong)plVar43 + 6) == 'r');
      auVar68[2] = -(*(char *)((longlong)plVar43 + 7) == 'i');
      auVar68[3] = -((char)plVar43[1] == 'v');
      auVar68[4] = -(*(char *)((longlong)plVar43 + 9) == 'a');
      auVar68[5] = -(*(char *)((longlong)plVar43 + 10) == 'c');
      auVar68[6] = -(*(char *)((longlong)plVar43 + 0xb) == 'y');
      auVar68[7] = -(*(char *)((longlong)plVar43 + 0xc) == '_');
      auVar68[8] = -(*(char *)((longlong)plVar43 + 0xd) == 's');
      auVar68[9] = -(*(char *)((longlong)plVar43 + 0xe) == 'e');
      auVar68[10] = -(*(char *)((longlong)plVar43 + 0xf) == 't');
      auVar68[0xb] = -((char)plVar43[2] == 't');
      auVar68[0xc] = -(*(char *)((longlong)plVar43 + 0x11) == 'i');
      auVar68[0xd] = -(*(char *)((longlong)plVar43 + 0x12) == 'n');
      auVar68[0xe] = -(*(char *)((longlong)plVar43 + 0x13) == 'g');
      auVar68[0xf] = -(*(char *)((longlong)plVar43 + 0x14) == 's');
      auVar64[0] = -((char)*plVar43 == 'o');
      auVar64[1] = -(*(char *)((longlong)plVar43 + 1) == 'p');
      auVar64[2] = -(*(char *)((longlong)plVar43 + 2) == 'e');
      auVar64[3] = -(*(char *)((longlong)plVar43 + 3) == 'n');
      auVar64[4] = -(*(char *)((longlong)plVar43 + 4) == '_');
      auVar64[5] = -(*(char *)((longlong)plVar43 + 5) == 'p');
      auVar64[6] = -(*(char *)((longlong)plVar43 + 6) == 'r');
      auVar64[7] = -(*(char *)((longlong)plVar43 + 7) == 'i');
      auVar64[8] = -((char)plVar43[1] == 'v');
      auVar64[9] = -(*(char *)((longlong)plVar43 + 9) == 'a');
      auVar64[10] = -(*(char *)((longlong)plVar43 + 10) == 'c');
      auVar64[0xb] = -(*(char *)((longlong)plVar43 + 0xb) == 'y');
      auVar64[0xc] = -(*(char *)((longlong)plVar43 + 0xc) == '_');
      auVar64[0xd] = -(*(char *)((longlong)plVar43 + 0xd) == 's');
      auVar64[0xe] = -(*(char *)((longlong)plVar43 + 0xe) == 'e');
      auVar64[0xf] = -(*(char *)((longlong)plVar43 + 0xf) == 't');
      auVar64 = auVar64 & auVar68;
      if ((ushort)((ushort)(SUB161(auVar64 >> 7,0) & 1) |
                   (ushort)(SUB161(auVar64 >> 0xf,0) & 1) << 1 |
                   (ushort)(SUB161(auVar64 >> 0x17,0) & 1) << 2 |
                   (ushort)(SUB161(auVar64 >> 0x1f,0) & 1) << 3 |
                   (ushort)(SUB161(auVar64 >> 0x27,0) & 1) << 4 |
                   (ushort)(SUB161(auVar64 >> 0x2f,0) & 1) << 5 |
                   (ushort)(SUB161(auVar64 >> 0x37,0) & 1) << 6 |
                   (ushort)(SUB161(auVar64 >> 0x3f,0) & 1) << 7 |
                   (ushort)(SUB161(auVar64 >> 0x47,0) & 1) << 8 |
                   (ushort)(SUB161(auVar64 >> 0x4f,0) & 1) << 9 |
                   (ushort)(SUB161(auVar64 >> 0x57,0) & 1) << 10 |
                   (ushort)(SUB161(auVar64 >> 0x5f,0) & 1) << 0xb |
                   (ushort)(SUB161(auVar64 >> 0x67,0) & 1) << 0xc |
                   (ushort)(SUB161(auVar64 >> 0x6f,0) & 1) << 0xd |
                   (ushort)(SUB161(auVar64 >> 0x77,0) & 1) << 0xe |
                  (ushort)(byte)(auVar64[0xf] >> 7) << 0xf) == 0xffff) {
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a45c;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x1928),param_2,0x200);
        plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1b28);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a474;
        memcpy(plVar43,param_2 + 0x200,400);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cb8) =
             *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc0) = uVar34;
        *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x1cc8) =
             *(undefined8 *)(param_2 + 0x3a0);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a4a9;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0xa18),param_2,0x200);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a4bf;
        memcpy((void *)((longlong)register0x00000020 + lVar18 + 0x568),param_2 + 0x200,400);
        *(undefined8 *)(&uStack00000000000000f0 + lVar18) = *(undefined8 *)(param_2 + 0x3a0);
        uVar34 = *(undefined8 *)(param_2 + 0x398);
        *(undefined8 *)(&uStack00000000000000e0 + lVar18) = *(undefined8 *)(param_2 + 0x390);
        *(undefined8 *)(&uStack00000000000000e8 + lVar18) = uVar34;
        *(undefined8 *)(&uStack00000000000001b0 + lVar18) = 0;
        *(undefined **)(&uStack0000000000000180 + lVar18) = &DAT_1403f5eab;
        *(undefined8 *)(&uStack0000000000000188 + lVar18) = 0x15;
        *(char **)(&uStack0000000000000190 + lVar18) = "kindInva";
        *(undefined8 *)(&uStack0000000000000198 + lVar18) = 4;
        *(void **)(&uStack00000000000001a0 + lVar18) =
             (void *)((longlong)register0x00000020 + lVar18 + 0xa18);
        *(undefined1 **)(&uStack00000000000001a8 + lVar18) = &uStack00000000000000e0 + lVar18;
        pcVar24 = (char *)((longlong)register0x00000020 + lVar18 + 0x388);
        *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a52b;
        FUN_1400dc48f(pcVar24);
        puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
        if (*pcVar24 == -1) {
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x390);
          uVar45 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x398);
          uVar54 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3a0);
          *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019b462;
          FUN_14019ef45(&uStack0000000000000180 + lVar18,uVar45,uVar54);
          puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
          lVar56 = *(longlong *)(&uStack0000000000000180 + lVar18);
          if (lVar56 == -1) {
            uVar54 = 0x5c;
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bf65;
            pvVar22 = (void *)FUN_1402c74e0(0,0x5c);
            puVar28 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            if (pvVar22 == (void *)0x0) {
              uVar34 = 0x5c;
              goto LAB_14019d92e;
            }
            *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019bf86;
            memcpy(pvVar22,&DAT_140475ecc,0x5c);
            puVar41 = (undefined1 *)((longlong)auStackX_10 + lVar18 + -0x50);
            lVar56 = 0x5c;
          }
          else {
            pvVar22 = *(void **)(&uStack0000000000000188 + lVar18);
            uVar54 = *(undefined8 *)(&uStack0000000000000190 + lVar18);
          }
          *(undefined8 *)(puVar41 + -8) = 0x14019bfa3;
          FUN_140257206(uVar34,uVar45,1,1);
          *(longlong *)(puVar41 + 0xa0) = lVar56;
          *(void **)(puVar41 + 0xa8) = pvVar22;
          *(undefined8 *)(puVar41 + 0xb0) = uVar54;
          *(undefined8 *)(puVar41 + -8) = 0x14019bfc6;
          FUN_14004b888(puVar41 + 0x1c0);
          cVar14 = puVar41[0x1c0];
          if (cVar14 == -1) {
            *(undefined8 *)(puVar41 + 0x100) = *(undefined8 *)(puVar41 + 0x1c8);
            *(undefined8 *)(puVar41 + 0x3c8) = 0;
            *(undefined8 *)(puVar41 + 0x3d0) = 1;
            *(undefined8 *)(puVar41 + 0x3d8) = 0;
            *(undefined8 *)(puVar41 + 0x1d0) = 0x60000020;
            *(char **)(puVar41 + 0x1c0) = pcVar24;
            *(undefined ***)(puVar41 + 0x1c8) = &PTR_DAT_140476280;
            *(undefined8 *)(puVar41 + -8) = 0x14019c04c;
            cVar14 = FUN_1402b1ef6();
            if (cVar14 != '\0') goto LAB_14019d5a5;
            uVar34 = *(undefined8 *)(puVar41 + 0x3c8);
            *(undefined8 *)(puVar41 + 0x40) = *(undefined8 *)(puVar41 + 0x3d0);
            *(undefined8 *)(puVar41 + 0x48) = *(undefined8 *)(puVar41 + 0x3d8);
            *(undefined8 *)(puVar41 + -8) = 0x14019c075;
            FUN_14002e71d(puVar41 + 0x100);
            cVar14 = '\x03';
          }
          else {
            *(undefined4 *)(puVar41 + 0x3cb) = *(undefined4 *)(puVar41 + 0x1c4);
            *(undefined4 *)(puVar41 + 0x3c8) = *(undefined4 *)(puVar41 + 0x1c1);
            uVar34 = *(undefined8 *)(puVar41 + 0x1c8);
            *(undefined8 *)(puVar41 + 0x40) = *(undefined8 *)(puVar41 + 0x1d0);
            *(undefined8 *)(puVar41 + 0x48) = *(undefined8 *)(puVar41 + 0x1d8);
          }
          puVar41[0x1c0] = cVar14;
          *(undefined4 *)(puVar41 + 0x1c1) = *(undefined4 *)(puVar41 + 0x3c8);
          *(undefined4 *)(puVar41 + 0x1c4) = *(undefined4 *)(puVar41 + 0x3cb);
          *(undefined8 *)(puVar41 + 0x1c8) = uVar34;
          *(undefined8 *)(puVar41 + 0x1d0) = *(undefined8 *)(puVar41 + 0x40);
          *(undefined8 *)(puVar41 + 0x1d8) = *(undefined8 *)(puVar41 + 0x48);
          *(undefined8 *)(puVar41 + -8) = 0x14019c0ac;
          FUN_14014b116(plVar43);
        }
        else {
          uVar34 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x388);
          uVar45 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x390);
          uVar54 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x398);
          uVar70 = *(undefined8 *)((longlong)register0x00000020 + lVar18 + 0x3a0);
LAB_14019a546:
          plVar43 = (longlong *)((longlong)register0x00000020 + lVar18 + 0x1b28);
          *(undefined8 *)(puVar41 + 0x1d8) = uVar54;
          *(undefined8 *)(puVar41 + 0x1e0) = uVar70;
          *(undefined8 *)(puVar41 + 0x1c8) = uVar34;
          *(undefined8 *)(puVar41 + 0x1d0) = uVar45;
          *(undefined8 *)(puVar41 + 0x1c0) = 1;
          *(undefined4 *)(puVar41 + 0x28) = *(undefined4 *)(puVar41 + 0x734);
          *(undefined4 *)(puVar41 + 0x20) = *(undefined4 *)(puVar41 + 0x730);
          *(undefined8 *)(puVar41 + -8) = 0x14019a585;
          FUN_14004b9b3(plVar43,*(undefined8 *)(puVar41 + 0x728));
        }
        goto LAB_14019c0ac;
      }
    }
  }
  *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a5be;
  FUN_14002ebfd(param_2);
  *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a5ca;
  FUN_14002ec49(param_2 + 0x200);
  *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019a5d9;
  FUN_14002ec8c(param_2 + 0x390);
  uVar19 = 0;
  goto LAB_14019d587;
LAB_14019b5b6:
  lVar56 = lVar56 + 0x10;
  goto LAB_14019b58e;
switchD_14019a987_default:
  uVar34 = *(undefined8 *)(&uStack0000000000000178 + lVar18);
  cVar14 = *(char *)((longlong)auStackX_10 + lVar18 + -0x18);
  param_4 = -1;
  if (cVar14 != -2) {
    param_4 = cVar14;
  }
  cVar35 = *(char *)((longlong)auStackX_10 + lVar18 + -0x15);
  if (cVar35 == -1) {
    cVar35 = '\x02';
  }
  cVar14 = *(char *)((longlong)auStackX_10 + lVar18 + 0x20);
  if (cVar14 == -1) {
    cVar14 = '\x02';
  }
  bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + -0x14);
  uVar52 = (uint)bVar55;
  if (bVar55 == 0xff) {
    uVar52 = 2;
  }
  uVar30 = (uint)(byte)(&uStack00000000000000b8)[lVar18];
  if ((&uStack00000000000000b8)[lVar18] == 0xff) {
    uVar30 = 2;
  }
  *(uint *)((longlong)auStackX_10 + lVar18 + 0x20) = uVar30;
  bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + -0x17);
  uVar30 = (uint)bVar55;
  if (bVar55 == 0xff) {
    uVar30 = 2;
  }
  *(uint *)(&uStack00000000000000b8 + lVar18) = uVar30;
  bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + -0x16);
  uVar30 = (uint)bVar55;
  if (bVar55 == 0xff) {
    uVar30 = 2;
  }
  *(uint *)((longlong)auStackX_10 + lVar18 + -0x14) = uVar30;
  bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x38);
  uVar30 = (uint)bVar55;
  if (bVar55 == 2) {
    uVar30 = 0;
  }
  *(uint *)((longlong)auStackX_10 + lVar18 + 0x38) = uVar30;
  bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x34);
  uVar30 = (uint)bVar55;
  if (bVar55 == 2) {
    uVar30 = 0;
  }
  *(uint *)((longlong)auStackX_10 + lVar18 + 0x34) = uVar30;
  lVar56 = 0;
  if (lVar50 != 2) {
    lVar56 = lVar50;
  }
  bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x30);
  uVar30 = (uint)bVar55;
  if (bVar55 == 0xff) {
    uVar30 = 2;
  }
  *(uint *)((longlong)auStackX_10 + lVar18 + 0x30) = uVar30;
  bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x2c);
  uVar30 = (uint)bVar55;
  if (bVar55 == 0xff) {
    uVar30 = 2;
  }
  *(uint *)((longlong)auStackX_10 + lVar18 + 0x2c) = uVar30;
  bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x28);
  uVar30 = (uint)bVar55;
  if (bVar55 == 0xff) {
    uVar30 = 2;
  }
  *(uint *)((longlong)auStackX_10 + lVar18 + 0x28) = uVar30;
  bVar55 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x24);
  if (bVar55 == 0xff) {
    bVar55 = 2;
  }
  bVar57 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x44);
  if (bVar57 == 0xff) {
    bVar57 = 2;
  }
  bVar59 = *(byte *)((longlong)auStackX_10 + lVar18 + 0x48);
  if (bVar59 == 0xff) {
    bVar59 = 2;
  }
  cVar53 = *(char *)((longlong)auStackX_10 + lVar18 + 0x4c);
  if (cVar53 == -1) {
    cVar53 = '\x02';
  }
  if (*(longlong *)((longlong)auStackX_10 + lVar18 + 0x90) != 0) {
    *(uint *)((longlong)auStackX_10 + lVar18 + 0x24) = uVar52;
    *(undefined8 *)((longlong)auStackX_10 + lVar18 + -0x58) = 0x14019d7c2;
    pcVar25 = (char *)FUN_14034872d(uVar34,&PTR_s_fewer_elements_in_map_1403f0a40,&DAT_1403e8e38);
    uVar52 = *(uint *)((longlong)auStackX_10 + lVar18 + 0x24);
    lVar56 = 2;
  }
  uVar51 = (undefined1)uVar52;
  uVar15 = *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x19);
  uVar26 = *(undefined1 *)((longlong)auStackX_10 + lVar18 + -0x1a);
LAB_14019ccbe:
  cVar29 = (char)*(undefined4 *)(puVar42 + 0x70);
  puVar41 = puVar42;
LAB_14019d1fc:
  if (lVar56 == 2) {
LAB_14019d214:
    *(undefined **)(puVar41 + 0xa8) = &DAT_1403f5ef5;
    *(undefined8 *)(puVar41 + 0xb0) = 0xf;
    *(undefined **)(puVar41 + 0xb8) = &DAT_1403f5f04;
    *(undefined8 *)(puVar41 + 0xc0) = 5;
    *(char **)(puVar41 + 200) = pcVar25;
    *(undefined8 *)(puVar41 + 0xa0) = 0x8000000000000012;
    *(undefined8 *)(puVar41 + 0x160) = 0;
    *(undefined8 *)(puVar41 + 0x168) = 1;
    *(undefined8 *)(puVar41 + 0x170) = 0;
    *(undefined8 *)(puVar41 + 0x50) = 0x60000020;
    *(undefined1 **)(puVar41 + 0x40) = puVar41 + 0x160;
    *(undefined ***)(puVar41 + 0x48) = &PTR_DAT_140476280;
    *(undefined8 *)(puVar41 + -8) = 0x14019d282;
    cVar14 = FUN_1403405a6();
    if (cVar14 != '\0') goto LAB_14019d5a5;
    *(undefined8 *)(puVar41 + 0x107) = *(undefined8 *)(puVar41 + 0x160);
    *(undefined8 *)(puVar41 + 0x10f) = *(undefined8 *)(puVar41 + 0x168);
    *(undefined8 *)(puVar41 + 0x117) = *(undefined8 *)(puVar41 + 0x170);
    *(undefined8 *)(puVar41 + -8) = 0x14019d2ba;
    FUN_14002dce5(puVar41 + 0xa0);
    puVar41[0x48] = 3;
    *(undefined8 *)(puVar41 + 0x49) = *(undefined8 *)(puVar41 + 0x100);
    *(undefined8 *)(puVar41 + 0x51) = *(undefined8 *)(puVar41 + 0x108);
    *(undefined8 *)(puVar41 + 0x58) = *(undefined8 *)(puVar41 + 0x10f);
    *(undefined8 *)(puVar41 + 0x60) = *(undefined8 *)(puVar41 + 0x117);
    *(undefined8 *)(puVar41 + 0xb8) = *(undefined8 *)(puVar41 + 0x58);
    *(undefined8 *)(puVar41 + 0xc0) = *(undefined8 *)(puVar41 + 0x60);
    puVar41[0xa8] = puVar41[0x48];
    *(undefined8 *)(puVar41 + 0xa9) = *(undefined8 *)(puVar41 + 0x49);
    *(undefined4 *)(puVar41 + 0xb1) = *(undefined4 *)(puVar41 + 0x51);
    *(undefined2 *)(puVar41 + 0xb5) = *(undefined2 *)(puVar41 + 0x55);
    puVar41[0xb7] = puVar41[0x57];
    *(undefined8 *)(puVar41 + 0xa0) = 1;
    *(undefined4 *)(puVar41 + 0x28) = *(undefined4 *)(puVar41 + 0x734);
    *(undefined4 *)(puVar41 + 0x20) = *(undefined4 *)(puVar41 + 0x730);
    *(undefined8 *)(puVar41 + -8) = 0x14019d340;
    FUN_14004b9b3(plVar43,*(undefined8 *)(puVar41 + 0x728),puVar41 + 0xa0);
    *(undefined8 *)(puVar41 + -8) = 0x14019d34d;
    FUN_14002d3cf(puVar41 + 0x3c8);
  }
  else {
    *(longlong *)(puVar41 + 0x40) = lVar56;
    *(char **)(puVar41 + 0x48) = pcVar25;
    puVar41[0x50] = (char)*(undefined4 *)(puVar41 + 0x88);
    puVar41[0x51] = uVar15;
    puVar41[0x52] = (char)*(undefined4 *)(puVar41 + 0x84);
    puVar41[0x53] = uVar26;
    puVar41[0x54] = cVar35;
    puVar41[0x55] = cVar14;
    puVar41[0x56] = uVar51;
    puVar41[0x57] = cVar29;
    puVar41[0x58] = (char)*(undefined4 *)(puVar41 + 0xf8);
    puVar41[0x59] = (char)*(undefined4 *)(puVar41 + 0x3c);
    puVar41[0x5a] = (char)*(undefined4 *)(puVar41 + 0x80);
    puVar41[0x5b] = (char)*(undefined4 *)(puVar41 + 0x7c);
    puVar41[0x5c] = (char)*(undefined4 *)(puVar41 + 0x78);
    puVar41[0x5d] = bVar55;
    puVar41[0x5e] = bVar57;
    puVar41[0x5f] = bVar59;
    puVar41[0x60] = cVar53;
    puVar41[0x61] = param_4;
    plVar43 = (longlong *)(puVar41 + 0x3c8);
    *(undefined8 *)(puVar41 + -8) = 0x14019d3ed;
    FUN_140195f2f(puVar41 + 0x578,*(undefined8 *)(puVar41 + 0x450));
    *(undefined8 *)(puVar41 + -8) = 0x14019d3f5;
    FUN_14002d3cf(plVar43);
    if (puVar41[0x5a7] == '\x02') {
      *(undefined8 *)(puVar41 + -8) = 0x14019d414;
      FUN_14004b888(puVar41 + 0x1c0,puVar41 + 0x578);
      cVar14 = puVar41[0x1c0];
      if (cVar14 == -1) {
        *(undefined8 *)(puVar41 + 0x120) = *(undefined8 *)(puVar41 + 0x1c8);
        *(undefined8 *)(puVar41 + 0x3c8) = 0;
        *(undefined8 *)(puVar41 + 0x3d0) = 1;
        *(undefined8 *)(puVar41 + 0x3d8) = 0;
        *(undefined8 *)(puVar41 + 0x1d0) = 0x60000020;
        *(longlong **)(puVar41 + 0x1c0) = plVar43;
        *(undefined ***)(puVar41 + 0x1c8) = &PTR_DAT_140476280;
        *(undefined8 *)(puVar41 + -8) = 0x14019d4e2;
        cVar14 = FUN_1402b1ef6();
        if (cVar14 != '\0') goto LAB_14019d5a5;
        plVar43 = *(longlong **)(puVar41 + 0x3c8);
        *(undefined8 *)(puVar41 + 0xa0) = *(undefined8 *)(puVar41 + 0x3d0);
        *(undefined8 *)(puVar41 + 0xa8) = *(undefined8 *)(puVar41 + 0x3d8);
        *(undefined8 *)(puVar41 + -8) = 0x14019d50e;
        FUN_14002e71d(puVar41 + 0x120);
        cVar14 = '\x03';
      }
      else {
        *(undefined4 *)(puVar41 + 0x3cb) = *(undefined4 *)(puVar41 + 0x1c4);
        *(undefined4 *)(puVar41 + 0x3c8) = *(undefined4 *)(puVar41 + 0x1c1);
        plVar43 = *(longlong **)(puVar41 + 0x1c8);
        *(undefined8 *)(puVar41 + 0xa0) = *(undefined8 *)(puVar41 + 0x1d0);
        *(undefined8 *)(puVar41 + 0xa8) = *(undefined8 *)(puVar41 + 0x1d8);
      }
      puVar41[0x1c0] = cVar14;
      *(undefined4 *)(puVar41 + 0x1c1) = *(undefined4 *)(puVar41 + 0x3c8);
      *(undefined4 *)(puVar41 + 0x1c4) = *(undefined4 *)(puVar41 + 0x3cb);
      *(longlong **)(puVar41 + 0x1c8) = plVar43;
      *(undefined8 *)(puVar41 + 0x1d0) = *(undefined8 *)(puVar41 + 0xa0);
      *(undefined8 *)(puVar41 + 0x1d8) = *(undefined8 *)(puVar41 + 0xa8);
      puVar41[0x1ef] = 2;
    }
    else {
      *(undefined8 *)(puVar41 + 0x1df) = *(undefined8 *)(puVar41 + 0x597);
      *(undefined8 *)(puVar41 + 0x1e7) = *(undefined8 *)(puVar41 + 0x59f);
      *(undefined8 *)(puVar41 + 0x1d0) = *(undefined8 *)(puVar41 + 0x588);
      *(undefined8 *)(puVar41 + 0x1d8) = *(undefined8 *)(puVar41 + 0x590);
      *(undefined8 *)(puVar41 + 0x1c0) = *(undefined8 *)(puVar41 + 0x578);
      *(undefined8 *)(puVar41 + 0x1c8) = *(undefined8 *)(puVar41 + 0x580);
      puVar41[0x1ef] = puVar41[0x5a7];
    }
    *(undefined8 *)(puVar41 + -8) = 0x14019d56a;
    FUN_14019ddd5(puVar41 + 0x5a8,puVar41 + 0x1c0);
  }
LAB_14019d56a:
  puVar28 = puVar41 + 0x180;
  puVar40 = puVar41;
LAB_14019d572:
  *(undefined8 *)(puVar40 + -8) = 0x14019d577;
  FUN_14002ec8c(puVar28);
  param_2 = puVar40 + 0xa58;
  puVar41 = puVar40;
LAB_14019d57f:
  *(undefined8 *)(puVar41 + -8) = 0x14019d584;
  FUN_14002ebfd(param_2);
LAB_14019d584:
  uVar19 = CONCAT71((int7)((ulonglong)plVar43 >> 8),1);
LAB_14019d587:
  return uVar19 & 0xffffffff;
}

