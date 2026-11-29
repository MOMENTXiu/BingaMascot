// 入口:native(Tauri)与 preview(浏览器)双模式装配
// M1:主窗 Canvas + 占位角色静态渲染;设置窗口/输入同步在 M3/M4 接入。

import { ipc } from "./services/ipc";
import { PetApp } from "./core/app";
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
  const app = new PetApp(canvas, "browser"); // M1:页面内输入演示;M3 接 DesktopInputProvider
  app.start().catch((err) => console.error("启动失败", err));
  window.addEventListener("beforeunload", () => app.dispose());
} else {
  // 浏览器预览模式:带边框舞台 + 说明栏 + 演示按钮
  document.body.classList.add("preview");
  root.innerHTML = `
    <div class="preview-shell">
      <h1>REA Clack Pet <small>浏览器预览</small></h1>
      <div class="stage">
        <canvas id="pet" width="564" height="480"></canvas>
      </div>
      <div class="demo-bar">
        <button data-demo="typing">试试打字</button>
        <button data-demo="hold">长按演示</button>
        <button id="demo-switch-cat">换只猫(交接动画)</button>
        <span>直接在页面上打字 / 点击 / 滚动同样生效</span>
      </div>
      <p class="note">全局键鼠同步需要桌面版,并默认关闭、由用户在设置中主动开启。</p>
    </div>`;
  const canvas = document.querySelector<HTMLCanvasElement>("#pet")!;
  const app = new PetApp(canvas, "browser");
  app.start().catch((err) => console.error("启动失败", err));
  for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-demo]")) {
    btn.addEventListener("click", () => {
      app.providerDemo(btn.dataset.demo!);
    });
  }
  document.querySelector<HTMLButtonElement>("#demo-switch-cat")?.addEventListener("click", () => {
    app.switchBreedDemo();
  });
}
