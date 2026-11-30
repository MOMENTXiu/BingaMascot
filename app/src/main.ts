// 入口:native(Tauri)与 preview(浏览器)双模式装配

import { ipc } from "./services/ipc";
import { PetApp } from "./core/app";
import { getBingoController, isUsingBingo, setBingoDebugWireframe } from "./renderer/character";
import type { BingoStateName } from "./bingo/types";
import type { Breed } from "./types/protocol";
import "./style.css";

const root = document.querySelector("#app");
if (!root) throw new Error("#app 不存在");

if (ipc.isNative) {
  // 桌面模式:全屏画布,透明背景由窗口提供
  document.body.classList.add("native");
  const canvas = document.createElement("canvas");
  canvas.id = "pet";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "REA 桌宠");
  root.appendChild(canvas);
  const app = new PetApp(canvas, "browser");
  app.start().catch((err) => console.error("启动失败", err));
  window.addEventListener("beforeunload", () => app.dispose());
} else {
  // 浏览器预览模式:带角色切换 + 透明棋盘格舞台 + 状态机演示 + 骨骼网格调试开关
  document.body.classList.add("preview");
  root.innerHTML = `
    <div class="preview-shell">
      <h1>REA Clack Pet <small>Bingo & 原版双猫预览</small></h1>
      <div class="stage bg-checker" id="stage">
        <canvas id="pet" width="564" height="480"></canvas>
      </div>
      <div class="demo-bar">
        <span class="demo-label">切换角色:</span>
        <button data-breed="bingo" class="is-active">Bingo（冰狗）</button>
        <button data-breed="black">黑猫</button>
        <button data-breed="siamese">暹罗猫</button>
      </div>
      <div class="demo-bar" id="bingo-state-bar">
        <span class="demo-label">Bingo 状态:</span>
        <button data-state="idle">Idle</button>
        <button data-state="happy">Happy</button>
        <button data-state="wave">Wave</button>
        <button data-state="thinking">Thinking</button>
        <button data-state="talking">Talking</button>
        <button data-state="surprised">Surprised</button>
        <button data-state="sleep">Sleep</button>
      </div>
      <div class="demo-bar">
        <span class="demo-label">输入与背景:</span>
        <button data-demo="typing">试试打字</button>
        <button data-demo="hold">长按演示</button>
        <button data-bg="checker">透明棋盘格</button>
        <button data-bg="dark">深色背景</button>
        <button data-bg="light">浅色背景</button>
        <label class="wire-toggle"><input type="checkbox" id="toggle-wireframe" /> 骨骼网格调试</label>
      </div>
      <p class="note">Bingo 与猫咪切换播放伸爪推走抢座动画，黑猫与暹罗猫保留对峙交接演出，以及在控制台调用 window.Bingo API。</p>
    </div>`;
  const canvas = document.querySelector<HTMLCanvasElement>("#pet")!;
  const stage = document.querySelector<HTMLElement>("#stage")!;
  const bingoBar = document.querySelector<HTMLElement>("#bingo-state-bar")!;
  const wireCheck = document.querySelector<HTMLInputElement>("#toggle-wireframe")!;
  const app = new PetApp(canvas, "browser");
  app.start().catch((err) => console.error("启动失败", err));

  const syncCharacterUi = (breed: Breed) => {
    for (const b of document.querySelectorAll<HTMLButtonElement>("[data-breed]")) {
      b.classList.toggle("is-active", b.dataset.breed === breed);
    }
    const onBingo = breed === "bingo";
    bingoBar.classList.toggle("is-disabled", !onBingo);
    for (const b of bingoBar.querySelectorAll<HTMLButtonElement>("button")) {
      b.disabled = !onBingo;
    }
    wireCheck.disabled = !onBingo;
  };

  for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-breed]")) {
    btn.addEventListener("click", () => {
      const breed = btn.dataset.breed as Breed;
      app.selectBreed(breed, true);
      syncCharacterUi(breed);
    });
  }
  for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-state]")) {
    btn.addEventListener("click", () => {
      if (!isUsingBingo()) return;
      const state = btn.dataset.state as BingoStateName;
      getBingoController().setState(state);
    });
  }
  for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-demo]")) {
    btn.addEventListener("click", () => {
      app.providerDemo(btn.dataset.demo!);
    });
  }
  for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-bg]")) {
    btn.addEventListener("click", () => {
      stage.classList.remove("bg-checker", "bg-dark", "bg-light");
      stage.classList.add(`bg-${btn.dataset.bg!}`);
    });
  }
  wireCheck.addEventListener("change", (e) => {
    setBingoDebugWireframe((e.target as HTMLInputElement).checked);
  });
}
