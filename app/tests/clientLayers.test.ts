import { afterEach, describe, expect, it, vi } from "vitest";
import { BingoController } from "../src/abilities/bingo/controller";
import type { BingoMeshRenderer } from "../src/abilities/bingo/meshRenderer";
import { CharacterStage } from "../src/abilities/character/characterStage";
import { PoseEngine } from "../src/abilities/pose/engine";
import type { Renderer } from "../src/abilities/scene/renderer";
import { PetSessionActivity } from "../src/activities/petSessionActivity";
import { SettingsActivity, formatActionError } from "../src/activities/settingsActivity";
import { SettingsView, derivePrivacyBannerPresentation } from "../src/presentation/settingsView";
import type {
  InputProviderPort,
  PetGateway,
  SettingsGateway,
  SoundPort,
  WindowDragPort,
} from "../src/ports";
import type { PanelStatus, PartialSettings, PetInputFrame, Settings } from "../src/types/protocol";
import { APP_VERSION } from "../src/types/protocol";
import { DEFAULT_SETTINGS, mergeSettings } from "../src/types/settings";

function mockMeshRenderer(): BingoMeshRenderer {
  return {
    backend: "canvas2d",
    setDebugWireframe: () => {},
    getDebugWireframe: () => false,
    setAtlasImage: () => {},
    drawPass: () => {},
    dispose: () => {},
  } as unknown as BingoMeshRenderer;
}

function emptyInput(over: Partial<PetInputFrame> = {}): PetInputFrame {
  return {
    seq: 0,
    keys: [],
    buttons: [],
    cursor: { x: -10000, y: -10000 },
    pulses: [],
    privacy: false,
    systemPrivacy: false,
    typingActive: false,
    paused: false,
    permissions: {
      inputMonitoring: true,
      accessibility: true,
      supported: true,
      listenerRunning: true,
      message: "",
    },
    ...over,
  };
}

describe("CharacterStage 独立实例生命周期", () => {
  it("多个 CharacterStage 实例状态完全隔离，互不污染", () => {
    const stageA = new CharacterStage(new BingoController(mockMeshRenderer()));
    const stageB = new CharacterStage(new BingoController(mockMeshRenderer()));

    stageA.selectBreed("black", true, 1000);
    expect(stageA.getBreed()).toBe("black");
    expect(stageA.isUsingBingo()).toBe(false);
    expect(stageA.isHandoverActive()).toBe(true);

    // stageB 保持默认 Bingo 且不受 stageA 交接影响
    expect(stageB.getBreed()).toBe("bingo");
    expect(stageB.isUsingBingo()).toBe(true);
    expect(stageB.isHandoverActive()).toBe(false);

    stageA.dispose();
    expect(stageA.isDisposed()).toBe(true);
    expect(stageA.isHandoverActive()).toBe(false);

    // stageB 仍正常独立运行
    stageB.selectBreed("siamese", false, 1500);
    expect(stageB.getBreed()).toBe("siamese");
    stageB.dispose();
    expect(stageB.isDisposed()).toBe(true);
  });
});

describe("SettingsActivity 任务流", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function createMockSettingsGateway(opts: { isNative?: boolean } = {}) {
    let settings: Settings = { ...DEFAULT_SETTINGS };
    const status: PanelStatus = {
      permissions: {
        inputMonitoring: false,
        accessibility: false,
        supported: true,
        listenerRunning: false,
        message: "",
      },
      systemPrivacy: false,
      paused: false,
      typingActive: false,
    };
    let settingsCb: ((s: Settings) => void) | null = null;
    let statusCb: ((st: PanelStatus) => void) | null = null;

    const gateway: SettingsGateway = {
      isNative: opts.isNative ?? true,
      getSettingsState: vi.fn(async () => ({ settings: { ...settings }, input: emptyInput(status) })),
      updateSettings: vi.fn(async (patch: PartialSettings) => {
        settings = mergeSettings(settings, patch);
        return { ...settings };
      }),
      onSettings: vi.fn(async (cb) => {
        settingsCb = cb;
        return () => {
          settingsCb = null;
        };
      }),
      onStatus: vi.fn(async (cb) => {
        statusCb = cb;
        return () => {
          statusCb = null;
        };
      }),
      resetPosition: vi.fn(async () => {}),
      requestInputPermission: vi.fn(async () =>
        (opts.isNative ?? true)
          ? {
              ...status,
              permissions: { ...status.permissions, inputMonitoring: true, listenerRunning: true },
            }
          : null,
      ),
      openPrivacySettings: vi.fn(async () => {}),
      restartApp: vi.fn(async () => {}),
      quitApp: vi.fn(async () => {}),
      closeWindow: vi.fn(async () => {}),
      dispose: vi.fn(() => {}),
    };

    return {
      gateway,
      emitExternalSettings: (s: Settings) => settingsCb?.(s),
      emitExternalStatus: (st: PanelStatus) => statusCb?.(st),
    };
  }

  it("加载初始设置与权限状态，并支持外部事件实时同步", async () => {
    const { gateway, emitExternalStatus } = createMockSettingsGateway();
    const activity = new SettingsActivity(gateway);
    const seenStatuses: PanelStatus[] = [];
    activity.subscribe({
      onStatus: (st) => seenStatuses.push(st),
    });

    await activity.load();
    expect(activity.getSettings().breed).toBe("bingo");
    expect(seenStatuses.length).toBe(1);

    const updated: PanelStatus = {
      permissions: {
        inputMonitoring: true,
        accessibility: true,
        supported: true,
        listenerRunning: true,
        message: "",
      },
      systemPrivacy: false,
      paused: false,
      typingActive: true,
    };
    emitExternalStatus(updated);
    expect(activity.getStatus()?.permissions.listenerRunning).toBe(true);
    expect(seenStatuses).toHaveLength(2);

    activity.dispose();
    expect(gateway.dispose).toHaveBeenCalledTimes(1);
  });

  it("补丁并发按最新意图胜出，失败时回滚当前值并提示错误", async () => {
    const { gateway } = createMockSettingsGateway();
    let resolveFirst!: (s: Settings) => void;
    let callCount = 0;
    gateway.updateSettings = vi.fn(async (patch: PartialSettings) => {
      callCount += 1;
      if (callCount === 1) {
        return new Promise<Settings>((r) => {
          resolveFirst = r;
        });
      }
      if (callCount === 2) {
        return { ...DEFAULT_SETTINGS, ...patch, breed: "siamese" as const };
      }
      throw "写入失败";
    });

    const activity = new SettingsActivity(gateway);
    const toasts: string[] = [];
    activity.subscribe({ onToast: (msg) => toasts.push(msg) });

    // 先发起慢请求 1，再发起快请求 2
    const p1 = activity.updatePatch({ breed: "black" });
    const p2 = activity.updatePatch({ breed: "siamese" });
    await p2;
    resolveFirst({ ...DEFAULT_SETTINGS, breed: "black" });
    await p1;

    // 过期响应 1 不能覆盖最新结果 2
    expect(activity.getSettings().breed).toBe("siamese");

    // 未知/越界字段清洗并在第 3 次失败时回滚
    await activity.updatePatch({ scale: 9, unknownKey: true });
    expect(activity.getSettings().breed).toBe("siamese");
    expect(toasts).toContain("写入失败");

    activity.dispose();
  });

  it("防抖缩放 140ms 提交，resetScale 取消挂起定时器并立即重置", async () => {
    vi.useFakeTimers();
    const { gateway } = createMockSettingsGateway();
    const activity = new SettingsActivity(gateway);

    activity.scheduleScale(125);
    await vi.advanceTimersByTimeAsync(100);
    expect(gateway.updateSettings).not.toHaveBeenCalled();

    await activity.resetScale();
    expect(gateway.updateSettings).toHaveBeenCalledTimes(1);
    expect(gateway.updateSettings).toHaveBeenCalledWith({ scale: 1 });

    // 原 140ms 定时器已被取消，不再重复发旧值 1.25
    await vi.advanceTimersByTimeAsync(200);
    expect(gateway.updateSettings).toHaveBeenCalledTimes(1);

    activity.dispose();
  });

  it("预览模式下正确发出中文反馈提示且不退出桌面应用", async () => {
    const { gateway } = createMockSettingsGateway({ isNative: false });
    const activity = new SettingsActivity(gateway);
    const toasts: string[] = [];
    activity.subscribe({ onToast: (m) => toasts.push(m) });

    await activity.resetPosition();
    await activity.requestInputPermission();
    await activity.openPrivacySettings();
    await activity.restartApp();
    await activity.quitApp();

    expect(gateway.quitApp).not.toHaveBeenCalled();
    expect(toasts).toEqual([
      "桌宠位置已重置（预览模式）",
      "已在系统层面触发输入监控授权（预览模式）",
      "正在打开系统设置 → 输入监控（预览模式）",
      "已触发重启应用（预览模式）",
      "浏览器预览模式下无法退出桌面应用",
    ]);

    activity.dispose();
  });
});

describe("PetSessionActivity 会话编排", () => {
  it("按 seq 单调过滤帧、按 200ms 新鲜度与非滚轮规则播放音效、并在原生穿透切换时通知恢复按钮", async () => {
    const played: Array<"keyboard" | "mouse"> = [];
    const recoveryChanges: boolean[] = [];

    const gateway: PetGateway = {
      isNative: true,
      getState: async () => ({ settings: { ...DEFAULT_SETTINGS, keyboardSound: true, mouseSound: true }, input: emptyInput(), version: APP_VERSION }),
      updateSettings: async (p) => ({ ...DEFAULT_SETTINGS, ...p }),
      onInput: async () => () => {},
      onSettings: async () => () => {},
      onAction: async () => () => {},
      setHitRegions: async () => {},
      resetWindowBounds: async () => "ok",
      setTrayStatus: async () => {},
      quitApp: async () => {},
      dispose: vi.fn(),
    };
    const dragPort: WindowDragPort = {
      beginDrag: async () => {},
      onWindowMoved: async () => () => {},
    };
    const inputProvider: InputProviderPort = {
      name: "mock",
      start: async () => {},
      stop: vi.fn(),
      heldKeys: () => new Set(),
      heldButtons: () => new Set(),
      drainPulses: () => [],
      cursor: () => null,
    };
    const sound: SoundPort = {
      play: (ch) => {
        played.push(ch);
        return true;
      },
      stopAll: vi.fn(),
      dispose: vi.fn(),
    };
    const renderer = {
      setOptions: vi.fn(),
      setRecoveryRect: vi.fn(),
      resize: vi.fn(),
      hitRegions: () => [],
      draw: vi.fn(),
    } as unknown as Renderer;
    const engine = new PoseEngine({
      privacyMode: false,
      paused: false,
      reducedMotion: false,
      scale: 1,
      showKeyBubbles: true,
      idleSleepEnabled: true,
    });
    const stage = new CharacterStage(new BingoController(mockMeshRenderer()));

    const activity = new PetSessionActivity({
      gateway,
      dragPort,
      inputProvider,
      sound,
      renderer,
      engine,
      characterStage: stage,
      onRecoveryChange: (v) => recoveryChanges.push(v),
    });

    await activity.start();
    const now = Date.now();
    activity.applyFrame(
      emptyInput({
        seq: 10,
        pulses: [
          { id: 1, code: "KeyA", atMs: now },
          { id: 2, code: "MouseLeft", atMs: now },
          { id: 3, code: "WheelDown", atMs: now },
          { id: 4, code: "KeyB", atMs: now - 500 },
        ],
      }),
    );
    // 旧 seq 被丢弃，不会重复触发音效
    activity.applyFrame(
      emptyInput({
        seq: 9,
        pulses: [{ id: 5, code: "KeyC", atMs: now }],
      }),
    );

    expect(played).toEqual(["keyboard", "mouse"]);

    activity.applySettings({ ...DEFAULT_SETTINGS, clickThrough: true });
    activity.applySettings({ ...DEFAULT_SETTINGS, clickThrough: false });
    expect(recoveryChanges).toEqual([true, false]);

    activity.dispose();
    expect(inputProvider.stop).toHaveBeenCalledTimes(1);
    expect(sound.dispose).toHaveBeenCalledTimes(1);
    expect(gateway.dispose).toHaveBeenCalledTimes(1);
    expect(stage.isDisposed()).toBe(true);
  });
});

describe("客户端四层与 Adapter 边界隔离", () => {
  const rawSources = (
    import.meta as unknown as {
      glob: (pattern: string, opts: { query: string; import: string; eager: boolean }) => Record<string, string>;
    }
  ).glob("../src/**/*.ts", { query: "?raw", import: "default", eager: true });

  function filesInLayer(layer: string): Array<[string, string]> {
    const prefix = `../src/${layer}/`;
    return Object.entries(rawSources).filter(([k]) => k.startsWith(prefix));
  }

  it("仅 adapters/ 允许导入 @tauri-apps/*，且非装配根严禁直连 adapters/", () => {
    const layersToCheck = ["types", "ports", "abilities", "activities", "presentation"];
    for (const layer of layersToCheck) {
      const files = filesInLayer(layer);
      expect(files.length).toBeGreaterThan(0);
      for (const [file, text] of files) {
        expect(text, `${file} 不应导入 @tauri-apps/*`).not.toMatch(/(?:from\s+["']|import\s*\(\s*["'])@tauri-apps\//);
        expect(text, `${file} 不应导入 adapters/`).not.toMatch(/from\s+["'][^"']*\/adapters\//);
      }
    }
  });

  it("abilities/activities/presentation 不包含 navigator.platform OS 嗅探判断", () => {
    for (const layer of ["abilities", "activities", "presentation"]) {
      for (const [file, text] of filesInLayer(layer)) {
        expect(text, `${file} 不应编写 navigator.platform`).not.toContain("navigator.platform");
      }
    }
  });
});

describe("SettingsView 隐私状态卡片投影", () => {
  it("当开启同步但未运行且返回超长排障指引时，徽章保持短状态且警示态，完整文本落入 detail", () => {
    const longMsg =
      "需要 macOS「输入监控」权限；请打开系统设置 → 隐私与安全性 → 输入监控，勾选 REA Clack Pet 后重新启动应用以生效";
    expect(longMsg.length).toBeGreaterThan(40);

    const unauthVm = derivePrivacyBannerPresentation(
      { ...DEFAULT_SETTINGS, inputSyncEnabled: true, paused: false },
      {
        permissions: {
          inputMonitoring: false,
          accessibility: false,
          supported: true,
          listenerRunning: false,
          message: longMsg,
        },
        systemPrivacy: false,
        paused: false,
        typingActive: false,
      },
    );
    expect(unauthVm.badgeText.length).toBeLessThanOrEqual(12);
    expect(unauthVm.badgeText).toBe("待授权输入监控");
    expect(unauthVm.tone).toBe("warning");
    expect(unauthVm.showActions).toBe(true);
    expect(unauthVm.detailText).toBe(longMsg);

    const staleTapVm = derivePrivacyBannerPresentation(
      { ...DEFAULT_SETTINGS, inputSyncEnabled: true, paused: false },
      {
        permissions: {
          inputMonitoring: true,
          accessibility: false,
          supported: true,
          listenerRunning: false,
          message: longMsg,
        },
        systemPrivacy: false,
        paused: false,
        typingActive: false,
      },
    );
    expect(staleTapVm.badgeText).toBe("监听未启动");
    expect(staleTapVm.badgeText.length).toBeLessThanOrEqual(12);
    expect(staleTapVm.tone).toBe("warning");
    expect(staleTapVm.showActions).toBe(true);
    expect(staleTapVm.detailText).toBe(longMsg);
  });

  it("覆盖关闭、运行中、暂停、安全输入保护与不支持等全部状态标签", () => {
    const offVm = derivePrivacyBannerPresentation(
      { ...DEFAULT_SETTINGS, inputSyncEnabled: false },
      {
        permissions: {
          inputMonitoring: true,
          accessibility: true,
          supported: true,
          listenerRunning: false,
          message: "",
        },
        systemPrivacy: false,
        paused: false,
        typingActive: false,
      },
    );
    expect(offVm.badgeText).toBe("已关闭");
    expect(offVm.showActions).toBe(false);

    const readyVm = derivePrivacyBannerPresentation(
      { ...DEFAULT_SETTINGS, inputSyncEnabled: true },
      {
        permissions: {
          inputMonitoring: true,
          accessibility: true,
          supported: true,
          listenerRunning: true,
          message: "",
        },
        systemPrivacy: false,
        paused: false,
        typingActive: false,
      },
    );
    expect(readyVm.badgeText).toBe("运行中");
    expect(readyVm.tone).toBe("ready");

    const privacyVm = derivePrivacyBannerPresentation(
      { ...DEFAULT_SETTINGS, inputSyncEnabled: true },
      {
        permissions: {
          inputMonitoring: true,
          accessibility: true,
          supported: true,
          listenerRunning: true,
          message: "",
        },
        systemPrivacy: true,
        paused: false,
        typingActive: false,
      },
    );
    expect(privacyVm.badgeText).toBe("安全输入保护");
    expect(privacyVm.tone).toBe("privacy");

    const pausedVm = derivePrivacyBannerPresentation(
      { ...DEFAULT_SETTINGS, inputSyncEnabled: true, paused: true },
      {
        permissions: {
          inputMonitoring: true,
          accessibility: true,
          supported: true,
          listenerRunning: true,
          message: "",
        },
        systemPrivacy: false,
        paused: true,
        typingActive: false,
      },
    );
    expect(pausedVm.badgeText).toBe("已暂停");
    expect(pausedVm.showActions).toBe(false);

    const unsupportedVm = derivePrivacyBannerPresentation(
      { ...DEFAULT_SETTINGS, inputSyncEnabled: true },
      {
        permissions: {
          inputMonitoring: false,
          accessibility: false,
          supported: false,
          listenerRunning: false,
          message: "",
        },
        systemPrivacy: false,
        paused: false,
        typingActive: false,
      },
    );
    expect(unsupportedVm.badgeText).toBe("系统不支持");
    expect(unsupportedVm.showActions).toBe(false);
  });
});

describe("SettingsView 隐私操作按钮、原生 Toast 与报错透传", () => {
  interface StubElement {
    id: string;
    innerHTML: string;
    textContent: string;
    value: string;
    hidden: boolean;
    className: string;
    tabIndex: number;
    dataset: Record<string, string>;
    classList: { toggle: (name: string, force?: boolean) => void };
    addEventListener: (ev: string, fn: (e?: unknown) => void) => void;
    setAttribute: (k: string, v: string) => void;
    removeAttribute: (k: string) => void;
    querySelector: (sel: string) => StubElement | null;
    querySelectorAll: (sel: string) => StubElement[];
    click: () => void;
  }

  function createStubElement(id = ""): StubElement {
    const handlers = new Map<string, Array<(e?: unknown) => void>>();
    const attrs = new Map<string, string>();
    const el: StubElement = {
      id,
      innerHTML: "",
      textContent: "",
      value: "100",
      hidden: false,
      className: "",
      tabIndex: 0,
      dataset: {},
      classList: {
        toggle: () => {},
      },
      addEventListener: (ev, fn) => {
        const list = handlers.get(ev) ?? [];
        list.push(fn);
        handlers.set(ev, list);
      },
      setAttribute: (k, v) => {
        attrs.set(k, v);
      },
      removeAttribute: (k) => {
        attrs.delete(k);
        if (k === "hidden") el.hidden = false;
      },
      querySelector: () => null,
      querySelectorAll: () => [],
      click: () => {
        for (const fn of handlers.get("click") ?? []) fn({});
      },
    };
    return el;
  }

  function createSettingsViewHost() {
    const byId = new Map<string, StubElement>();
    for (const id of [
      "scale",
      "scale-val",
      "reset-scale",
      "reset-pos",
      "btn-req-perm",
      "btn-open-privacy",
      "btn-restart-app",
      "kb-vol",
      "kb-vol-val",
      "ms-vol",
      "ms-vol-val",
      "quit",
      "perm-banner",
      "perm-badge",
      "perm-detail",
      "perm-actions",
      "kb-controls",
      "ms-controls",
      "toast",
    ]) {
      byId.set(id, createStubElement(id));
    }
    const root = createStubElement("app");
    root.querySelector = (sel: string) => (sel.startsWith("#") ? (byId.get(sel.slice(1)) ?? null) : null);
    root.querySelectorAll = () => [];
    return {
      root: root as unknown as HTMLElement,
      click: (id: string) => byId.get(id)?.click(),
      toastEl: byId.get("toast")!,
      badgeEl: byId.get("perm-badge")!,
    };
  }

  function createNativeGateway(overrides: Partial<SettingsGateway> = {}): SettingsGateway {
    return {
      isNative: true,
      getSettingsState: vi.fn(async () => ({
        settings: { ...DEFAULT_SETTINGS, inputSyncEnabled: true },
        input: emptyInput({
          permissions: {
            inputMonitoring: false,
            accessibility: false,
            supported: true,
            listenerRunning: false,
            message: "未授权",
          },
        }),
      })),
      updateSettings: vi.fn(async (p) => ({ ...DEFAULT_SETTINGS, ...p })),
      onSettings: vi.fn(async () => () => {}),
      onStatus: vi.fn(async () => () => {}),
      resetPosition: vi.fn(async () => {}),
      requestInputPermission: vi.fn(async () => ({
        permissions: {
          inputMonitoring: true,
          accessibility: true,
          supported: true,
          listenerRunning: true,
          message: "",
        },
        systemPrivacy: false,
        paused: false,
        typingActive: false,
      })),
      openPrivacySettings: vi.fn(async () => {}),
      restartApp: vi.fn(async () => {}),
      quitApp: vi.fn(async () => {}),
      closeWindow: vi.fn(async () => {}),
      dispose: vi.fn(),
      ...overrides,
    };
  }

  it("点击隐私页 3 个操作按钮分别触发 SettingsGateway 并渲染准确中文 Toast", async () => {
    const gateway = createNativeGateway();
    const activity = new SettingsActivity(gateway);
    const host = createSettingsViewHost();
    const view = new SettingsView(host.root, activity);

    host.click("btn-req-perm");
    await vi.waitFor(() => expect(gateway.requestInputPermission).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(host.toastEl.textContent).toBe("输入监控权限已生效"));

    host.click("btn-open-privacy");
    await vi.waitFor(() => expect(gateway.openPrivacySettings).toHaveBeenCalledTimes(1));
    await vi.waitFor(() =>
      expect(host.toastEl.textContent).toBe("已打开系统「输入监控」设置，勾选授权后请点击「重启应用」"),
    );

    host.click("btn-restart-app");
    await vi.waitFor(() => expect(gateway.restartApp).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(host.toastEl.textContent).toBe("正在重启应用…"));

    view.dispose();
    activity.dispose();
  });

  it("requestInputPermission 在已生效、待重启和未授权 3 种原生状态下输出对应 Toast 且具备防重锁", async () => {
    let resolvePending!: (st: PanelStatus) => void;
    const slowReq = vi.fn(
      () =>
        new Promise<PanelStatus>((r) => {
          resolvePending = r;
        }),
    );
    const gateway = createNativeGateway({ requestInputPermission: slowReq });
    const activity = new SettingsActivity(gateway);
    const toasts: string[] = [];
    activity.subscribe({ onToast: (m) => toasts.push(m) });

    // 1) 防重锁：连续触发两次只发一次 IPC
    const first = activity.requestInputPermission();
    const second = activity.requestInputPermission();
    expect(slowReq).toHaveBeenCalledTimes(1);
    resolvePending({
      permissions: {
        inputMonitoring: true,
        accessibility: false,
        supported: true,
        listenerRunning: false,
        message: "",
      },
      systemPrivacy: false,
      paused: false,
      typingActive: false,
    });
    await Promise.all([first, second]);

    // 2) listenerRunning=true
    gateway.requestInputPermission = vi.fn(async () => ({
      permissions: {
        inputMonitoring: true,
        accessibility: true,
        supported: true,
        listenerRunning: true,
        message: "",
      },
      systemPrivacy: false,
      paused: false,
      typingActive: false,
    }));
    await activity.requestInputPermission();

    // 3) 完全未授权
    gateway.requestInputPermission = vi.fn(async () => ({
      permissions: {
        inputMonitoring: false,
        accessibility: false,
        supported: true,
        listenerRunning: false,
        message: "未授权",
      },
      systemPrivacy: false,
      paused: false,
      typingActive: false,
    }));
    await activity.requestInputPermission();

    expect(toasts).toEqual([
      "已检测到系统授权，请点击「重启应用」使监听生效",
      "输入监控权限已生效",
      "已触发系统授权并尝试打开「输入监控」；若未弹窗，请移除旧项后重新勾选并重启",
    ]);

    activity.dispose();
  });

  it("openPrivacySettings 与 restartApp 抛出字符串或 Error 时透传具体错误原因", async () => {
    expect(formatActionError("  ")).toBe("操作未完成，请重试");
    expect(formatActionError(new Error("打开系统设置失败: exit 1"))).toBe("打开系统设置失败: exit 1");

    const gateway = createNativeGateway({
      openPrivacySettings: vi.fn(async () => {
        throw "无法打开输入监控设置：exit status 1";
      }),
      restartApp: vi.fn(async () => {
        throw new Error("拉起新进程失败");
      }),
    });
    const activity = new SettingsActivity(gateway);
    const toasts: string[] = [];
    activity.subscribe({ onToast: (m) => toasts.push(m) });

    await activity.openPrivacySettings();
    await activity.restartApp();

    expect(toasts).toEqual(["无法打开输入监控设置：exit status 1", "拉起新进程失败"]);

    activity.dispose();
  });
});
