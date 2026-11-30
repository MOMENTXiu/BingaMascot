// @ts-ignore -- @types/node is not installed in devDependencies
import fsRaw from "node:fs";
// @ts-ignore -- @types/node is not installed in devDependencies
import osRaw from "node:os";
// @ts-ignore -- @types/node is not installed in devDependencies
import pathRaw from "node:path";
import { afterEach, describe, expect, it } from "vitest";
// @ts-ignore -- pure Node ESM gate script has no .d.ts (allowJs is off in tsconfig)
import * as archCheckRaw from "../scripts/arch-check.mjs";

const fs = fsRaw as {
  mkdtempSync(prefix: string): string;
  mkdirSync(p: string, opts?: { recursive?: boolean }): void;
  writeFileSync(p: string, data: string, encoding: string): void;
  rmSync(p: string, opts?: { recursive?: boolean; force?: boolean }): void;
};

const os = osRaw as {
  tmpdir(): string;
};

const path = pathRaw as {
  join(...paths: string[]): string;
  dirname(p: string): string;
};

interface Violation {
  scope: "client" | "backend";
  ruleId: string;
  file: string;
  target?: string;
  reason: string;
  remediation: string;
}

interface ClientCheckResult {
  ok: boolean;
  scope: "client";
  root: string;
  scannedFiles: number;
  layerCounts: Record<string, number>;
  violations: Violation[];
}

interface BackendCheckResult {
  ok: boolean;
  scope: "backend";
  root: string;
  scannedFiles: number;
  layerCounts: Record<string, number>;
  violations: Violation[];
}

interface CombinedCheckResult {
  ok: boolean;
  client: ClientCheckResult;
  backend: BackendCheckResult;
  violations: Violation[];
}

interface ArchCheckModule {
  checkClientArchitecture: (srcRoot: string) => ClientCheckResult;
  checkBackendArchitecture: (
    tauriSrcRoot: string,
    options?: { strict?: boolean },
  ) => BackendCheckResult;
  runArchitectureCheck: (options?: {
    clientRoot?: string;
    backendRoot?: string;
    strict?: boolean;
  }) => CombinedCheckResult;
}

const { checkClientArchitecture, checkBackendArchitecture, runArchitectureCheck } =
  archCheckRaw as unknown as ArchCheckModule;

const tempDirs: string[] = [];

function createFixtureTree(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rea-arch-gate-"));
  tempDirs.push(root);
  for (const [relPath, content] of Object.entries(files)) {
    const absPath = path.join(root, relPath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, "utf8");
  }
  return root;
}

function createEmptyDir(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rea-arch-empty-"));
  tempDirs.push(root);
  return root;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("架构门禁 - 客户端四层边界与环路检查", () => {
  it("合法四层依赖与装配入口例外全部通过", () => {
    const srcRoot = createFixtureTree({
      "types/protocol.ts": `
        export interface Settings { paused: boolean; }
      `,
      "types/index.ts": `
        export type { Settings } from "./protocol";
      `,
      "ports/settingsPort.ts": `
        import type { Settings } from "../types";
        export interface SettingsPort {
          load(): Promise<Settings>;
        }
      `,
      "abilities/sanitize.ts": `
        import type { Settings } from "../types/protocol";
        import type { SettingsPort } from "../ports/settingsPort";
        // 注释里的 @tauri-apps/api/core 与 ../adapters/ipc 不应误报
        export const fakeComment = "import x from '../adapters/ipc'";
        export function sanitize(s: Settings, _p?: SettingsPort): Settings {
          return { paused: Boolean(s.paused) };
        }
      `,
      "activities/session.ts": `
        import type { Settings } from "../types/protocol";
        import type { SettingsPort } from "../ports/settingsPort";
        import { sanitize } from "../abilities/sanitize";
        export async function loadSanitized(port: SettingsPort): Promise<Settings> {
          return sanitize(await port.load());
        }
      `,
      "presentation/view.ts": `
        import type { Settings } from "../types/protocol";
        import { loadSanitized } from "../activities/session";
        export async function renderView(fn: typeof loadSanitized, s: Settings): Promise<void> {
          void fn;
          void s;
        }
      `,
      "adapters/tauriSettings.ts": `
        import { invoke } from "@tauri-apps/api/core";
        import type { Settings } from "../types/protocol";
        import type { SettingsPort } from "../ports/settingsPort";
        import { sanitize } from "../abilities/sanitize";
        export function createTauriSettingsPort(): SettingsPort {
          return {
            async load(): Promise<Settings> {
              const raw = await invoke<Settings>("get_state");
              return sanitize(raw);
            },
          };
        }
      `,
      "main.ts": `
        import { listen } from "@tauri-apps/api/event";
        import { createTauriSettingsPort } from "./adapters/tauriSettings";
        import { loadSanitized } from "./activities/session";
        import { renderView } from "./presentation/view";
        export async function boot() {
          void listen;
          const s = await loadSanitized(createTauriSettingsPort());
          await renderView(loadSanitized, s);
        }
      `,
      "settings/main.ts": `
        import { invoke } from "@tauri-apps/api/core";
        import { createTauriSettingsPort } from "../adapters/tauriSettings";
        export function bootSettings() {
          void invoke;
          return createTauriSettingsPort();
        }
      `,
    });

    const result = checkClientArchitecture(srcRoot);
    expect(result.ok).toBe(true);
    expect(result.violations).toEqual([]);
    expect(result.scannedFiles).toBe(9);
  });

  it("拦截 presentation 直接导入 adapters 或 @tauri-apps/api（含动态 import）", () => {
    const srcRoot = createFixtureTree({
      "adapters/ipc.ts": `export const callIpc = () => {};`,
      "presentation/panel.ts": `
        import { callIpc } from "../adapters/ipc";
        import { invoke } from "@tauri-apps/api/core";
        export async function run() {
          callIpc();
          await invoke("ping");
          return import("@tauri-apps/api/event");
        }
      `,
    });

    const result = checkClientArchitecture(srcRoot);
    expect(result.ok).toBe(false);
    expect(result.violations.some((v) => v.ruleId === "CLIENT_FORBIDDEN_LAYER_IMPORT")).toBe(true);
    expect(
      result.violations.filter((v) => v.ruleId === "CLIENT_FORBIDDEN_TAURI_IMPORT").length,
    ).toBe(2);
  });

  it("拦截反向跨层依赖：abilities -> activities、ports -> abilities、types -> ports、adapters -> presentation", () => {
    const srcRoot = createFixtureTree({
      "types/model.ts": `
        import type { Port } from "../ports/port";
        export type Model = Port;
      `,
      "ports/port.ts": `
        import { helper } from "../abilities/helper";
        export type Port = typeof helper;
      `,
      "abilities/helper.ts": `
        import { runActivity } from "../activities/flow";
        export const helper = () => runActivity();
      `,
      "activities/flow.ts": `
        export const runActivity = () => 1;
      `,
      "presentation/screen.ts": `
        export const screen = () => "ok";
      `,
      "adapters/badAdapter.ts": `
        import { screen } from "../presentation/screen";
        export const bad = () => screen();
      `,
    });

    const result = checkClientArchitecture(srcRoot);
    expect(result.ok).toBe(false);
    const layerViolations = result.violations.filter(
      (v) => v.ruleId === "CLIENT_FORBIDDEN_LAYER_IMPORT",
    );
    expect(layerViolations.length).toBe(4);
    expect(layerViolations.some((v) => v.file.startsWith("types/model.ts"))).toBe(true);
    expect(layerViolations.some((v) => v.file.startsWith("ports/port.ts"))).toBe(true);
    expect(layerViolations.some((v) => v.file.startsWith("abilities/helper.ts"))).toBe(true);
    expect(layerViolations.some((v) => v.file.startsWith("adapters/badAdapter.ts"))).toBe(true);
  });

  it("拦截跨层环路（activities <-> abilities）与同层循环依赖", () => {
    const srcRoot = createFixtureTree({
      "abilities/a.ts": `
        import { b } from "./b";
        import { act } from "../activities/act";
        export const a = () => b() + act();
      `,
      "abilities/b.ts": `
        import { a } from "./a";
        export const b = () => a();
      `,
      "activities/act.ts": `
        import { a } from "../abilities/a";
        export const act = () => a();
      `,
    });

    const result = checkClientArchitecture(srcRoot);
    expect(result.ok).toBe(false);
    const cycles = result.violations.filter(
      (v) => v.ruleId === "CLIENT_CIRCULAR_DEPENDENCY",
    );
    expect(cycles.length).toBeGreaterThanOrEqual(2);
    expect(result.violations.some((v) => v.ruleId === "CLIENT_FORBIDDEN_LAYER_IMPORT")).toBe(
      true,
    );
  });

  it("空目录或不存在目录禁止静默通过（防假绿）", () => {
    const emptyDir = createEmptyDir();
    const emptyRes = checkClientArchitecture(emptyDir);
    expect(emptyRes.ok).toBe(false);
    expect(emptyRes.violations[0]?.ruleId).toBe("CLIENT_ZERO_FILES");

    const missingRes = checkClientArchitecture(path.join(emptyDir, "missing-src"));
    expect(missingRes.ok).toBe(false);
    expect(missingRes.violations[0]?.ruleId).toBe("CLIENT_MISSING_ROOT");
  });
});

describe("架构门禁 - Rust 后端四层边界检查", () => {
  it("合法 domain/providers/application（含 #[cfg(test)] 与注释豁免）通过", () => {
    const tauriSrcRoot = createFixtureTree({
      "domain/mod.rs": `
        // 注释中提到 tauri::AppHandle 与 std::fs 不应拦截
        /* 多行注释 crate::adapters::FsStore */
        pub struct Settings { pub paused: bool }
        pub const DOC: &str = "std::fs::read_to_string";
        pub const QUOTE_CHAR: char = '"';

        #[cfg(test)]
        mod tests {
            use std::fs;
            use tauri::AppHandle;
            use crate::adapters::FakeStore;
            #[test]
            fn ok_in_test_only() {
                let _ = QUOTE_CHAR;
            }
        }
      `,
      "providers/mod.rs": `
        use crate::domain::Settings;
        pub trait SettingsStore {
            fn load(&self) -> Settings;
        }
      `,
      "application/pipelines/valid.rs": `
        use crate::domain::Settings;
        use crate::providers::SettingsStore;
        // 注释里的 #[cfg(target_os = "macos")] 不应拦截
        pub const HINT: &str = "cfg!(target_os = \"macos\")";
        pub fn read_paused(store: &dyn SettingsStore) -> bool {
            store.load().paused
        }

        #[cfg(test)]
        mod tests {
            use crate::adapters::MockStore;
            #[cfg(target_os = "macos")]
            #[test]
            fn mac_only_test() {}
        }
      `,
    });

    const result = checkBackendArchitecture(tauriSrcRoot);
    expect(result.ok).toBe(true);
    expect(result.violations).toEqual([]);
    expect(result.scannedFiles).toBe(3);
  });

  it("拦截 domain/providers/application 嵌套子目录中的 OS 条件编译与 cfg! 判断", () => {
    const tauriSrcRoot = createFixtureTree({
      "domain/models/os_leak.rs": `
        #[cfg(windows)]
        pub fn win_only() {}
      `,
      "providers/input/cap.rs": `
        #[cfg(all(not(unix), target_os = "macos"))]
        pub fn mac_only() {}
      `,
      "application/pipelines/foo.rs": `
        #[cfg(target_os = "macos")]
        pub fn mac_pipeline() {}

        #[cfg(test)]
        mod tests {
            #[cfg(target_os = "macos")]
            fn ok_in_test() {}
        }

        pub fn runtime_branch() -> bool {
            cfg!(target_os = "windows")
        }
      `,
    });

    const result = checkBackendArchitecture(tauriSrcRoot);
    expect(result.ok).toBe(false);
    const osViolations = result.violations.filter((v) => v.ruleId === "BACKEND_FORBIDDEN_OS_CFG");
    expect(osViolations.length).toBe(4);
    expect(osViolations.some((v) => v.file.startsWith("domain/models/os_leak.rs:"))).toBe(true);
    expect(osViolations.some((v) => v.file.startsWith("providers/input/cap.rs:"))).toBe(true);
    expect(
      osViolations.filter((v) => v.file.startsWith("application/pipelines/foo.rs:")).length,
    ).toBe(2);
  });

  it("拦截 domain / application 引用 tauri::AppHandle、std::fs、OS SDK 及 crate::adapters", () => {
    const tauriSrcRoot = createFixtureTree({
      "domain/bad.rs": `
        use std::{fs, io};
        use crate::providers::SettingsStore;
        use crate::application::Pipeline;
        pub fn bad_fn() {
            let _ = fs::read_to_string("x");
            let _ = core_graphics::event::CGEventType::Null;
        }
      `,
      "providers/bad.rs": `
        use tauri_plugin_opener::OpenerExt;
        pub fn bad_provider(h: &tauri::AppHandle) {
            let _ = h;
        }
      `,
      "application/bad.rs": `
        use crate::adapters::FsSettingsStore;
        use entrypoints::commands;

        #[cfg(test)]
        mod tests {
            use std::fs;
        }

        // 测试块之后的生产代码仍必须被严格拦截
        pub fn leaked_prod_io() {
            let _ = std::fs::write("a", "b");
            let _ = crate::entrypoints::commands::ping();
            let _ = adapters::helper();
            let _ = windows::core::HRESULT(0);
            let _ = core_foundation::base::kCFAllocatorDefault;
        }
      `,
    });

    const result = checkBackendArchitecture(tauriSrcRoot);
    expect(result.ok).toBe(false);
    const ruleIds = new Set(result.violations.map((v) => v.ruleId));
    expect(ruleIds.has("BACKEND_FORBIDDEN_STD_FS")).toBe(true);
    expect(ruleIds.has("BACKEND_FORBIDDEN_TAURI")).toBe(true);
    expect(ruleIds.has("BACKEND_FORBIDDEN_OS_SDK")).toBe(true);
    expect(ruleIds.has("BACKEND_FORBIDDEN_ADAPTERS_OR_ENTRYPOINTS")).toBe(true);
    expect(ruleIds.has("BACKEND_DOMAIN_FORBIDDEN_LAYER")).toBe(true);
    expect(
      result.violations.some(
        (v) => v.file.startsWith("application/bad.rs:") && v.ruleId === "BACKEND_FORBIDDEN_STD_FS",
      ),
    ).toBe(true);
  });

  it("缺失四层目录或目录下 0 个 .rs 文件时报错（防假绿）", () => {
    const emptyDir = createEmptyDir();
    const missingRes = checkBackendArchitecture(emptyDir);
    expect(missingRes.ok).toBe(false);
    expect(missingRes.violations.filter((v) => v.ruleId === "BACKEND_MISSING_LAYER").length).toBe(
      3,
    );

    const zeroFilesRoot = createEmptyDir();
    fs.mkdirSync(path.join(zeroFilesRoot, "domain"));
    fs.mkdirSync(path.join(zeroFilesRoot, "providers"));
    fs.mkdirSync(path.join(zeroFilesRoot, "application"));
    const zeroRes = checkBackendArchitecture(zeroFilesRoot);
    expect(zeroRes.ok).toBe(false);
    expect(zeroRes.violations.filter((v) => v.ruleId === "BACKEND_ZERO_FILES").length).toBe(3);
  });

  it("runArchitectureCheck 联合校验合法客户端与合法后端返回 ok=true", () => {
    const workspace = createFixtureTree({
      "src/types/a.ts": `export type A = string;`,
      "src/main.ts": `import type { A } from "./types/a"; export const x: A = "ok";`,
      "src-tauri/src/domain/mod.rs": `pub struct Item;`,
      "src-tauri/src/providers/mod.rs": `use crate::domain::Item; pub trait Repo { fn get(&self) -> Item; }`,
      "src-tauri/src/application/mod.rs": `use crate::providers::Repo; pub fn run(r: &dyn Repo) { let _ = r.get(); }`,
    });

    const combined = runArchitectureCheck({
      clientRoot: path.join(workspace, "src"),
      backendRoot: path.join(workspace, "src-tauri/src"),
    });
    expect(combined.ok).toBe(true);
    expect(combined.violations).toEqual([]);
  });
});
