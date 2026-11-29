// 设置面板:简洁原生桌面风格,五个分区(通用/动画/声音/隐私/关于)
// 数据流:控件变更 → invoke update_settings → Rust 校验持久化 → pet-settings 广播 → 回填归一化值

import type { PanelStatus, Settings } from "../types/protocol";
import { APP_VERSION } from "../types/protocol";

interface PanelCallbacks {
  update(patch: Record<string, unknown>): Promise<Settings>;
  quit(): void;
  resetPosition?(): Promise<void>;
  close?(): void;
}

const SWITCHES: Record<"general" | "animation", { key: keyof Settings; label: string; note: string }[]> = {
  general: [
    { key: "alwaysOnTop", label: "窗口置顶", note: "让桌宠显示在其他窗口上方" },
    { key: "clickThrough", label: "鼠标穿透", note: "鼠标可操作桌宠身后的窗口,通过悬浮的恢复按钮找回" },
  ],
  animation: [
    { key: "animationEnabled", label: "动画启用", note: "关闭后仅渲染静态姿态,降低资源占用" },
    { key: "reducedMotion", label: "减少动态效果", note: "减轻身体晃动与回弹,保留敲击反馈" },
    { key: "showKeyLabels", label: "键帽刻字", note: "在虚拟键盘上显示按键字符" },
    { key: "showKeyBubbles", label: "按键气泡", note: "按下键盘时在键盘上方显示键名" },
    { key: "idleSleepEnabled", label: "空闲入睡", note: "长时间无操作后小猪会打瞌睡" },
  ],
};

const TOGGLE_HTML = (key: string, label: string, note: string): string => `
  <div class="pref-row">
    <div class="pref-text"><span class="pref-label">${label}</span><p>${note}</p></div>
    <button class="switch" type="button" role="switch" aria-checked="false" data-setting="${key}" aria-labelledby="label-${key}"><span></span></button>
  </div>`;

export class SettingsPanel {
  private root: HTMLElement;
  private current: Settings = {} as Settings;
  private pendingId = 0;
  private toastTimer: number | null = null;

  constructor(root: HTMLElement, private cb: PanelCallbacks) {
    this.root = root;
    this.render();
  }

  private render(): void {
    this.root.innerHTML = `
    <div class="panel">
      <aside class="side">
        <h2>设置</h2>
        <nav>
          <button data-page="general" aria-current="page">通用</button>
          <button data-page="animation">动画</button>
          <button data-page="sound">声音</button>
          <button data-page="privacy">隐私</button>
          <button data-page="about">关于</button>
        </nav>
        <footer>
          <div><strong>REA Clack Pet</strong><span>v${APP_VERSION}</span></div>
          <button id="quit" title="退出应用">退出</button>
        </footer>
      </aside>
      <div class="scroll">
        <section id="page-general">
          <h1>通用</h1>
          <div class="group">
            <div class="pref-row"><div class="pref-text"><span class="pref-label">显示与隐藏</span><p>通过系统托盘菜单随时显示或隐藏桌宠</p></div></div>
            ${TOGGLE_HTML("alwaysOnTop", SWITCHES.general[0]!.label, SWITCHES.general[0]!.note)}
            ${TOGGLE_HTML("clickThrough", SWITCHES.general[1]!.label, SWITCHES.general[1]!.note)}
            <div class="pref-row">
              <div class="pref-text"><span class="pref-label">桌宠缩放</span><p>调整桌宠的整体大小</p></div>
              <div class="scale"><input id="scale" type="range" min="65" max="140" step="5" /><output id="scale-val">100%</output></div>
            </div>
            <div class="pref-row"><div class="pref-text"><span class="pref-label">位置</span><p>将桌宠移回屏幕可见区域</p></div>
              <button class="btn" id="reset-pos">重置位置</button></div>
          </div>
        </section>
        <section id="page-animation" hidden>
          <h1>动画</h1>
          <div class="group">
            ${SWITCHES.animation.map((s) => TOGGLE_HTML(s.key, s.label, s.note)).join("")}
          </div>
        </section>
        <section id="page-sound" hidden>
          <h1>声音</h1>
          <div class="group">
            <div class="pref-row"><div class="pref-text"><span class="pref-label">键盘音效</span><p>按下键盘时播放(长按不重复)</p></div>
              <button class="switch" type="button" role="switch" data-setting="keyboardSound"><span></span></button></div>
            <div class="pref-row"><div class="pref-text"><span class="pref-label">键盘音色与音量</span></div>
              <div class="sound"><select id="kb-tone"><option value="mx-clear">MX Clear · 段落感</option><option value="mx-blue">MX Blue · 清脆</option></select>
              <input id="kb-vol" type="range" min="0" max="100" /><output id="kb-vol-val">50</output></div></div>
            <div class="pref-row"><div class="pref-text"><span class="pref-label">鼠标音效</span><p>点击鼠标键时播放</p></div>
              <button class="switch" type="button" role="switch" data-setting="mouseSound"><span></span></button></div>
            <div class="pref-row"><div class="pref-text"><span class="pref-label">鼠标音色与音量</span></div>
              <div class="sound"><select id="ms-tone"><option value="crisp">清脆点击</option><option value="g502">低沉点击</option></select>
              <input id="ms-vol" type="range" min="0" max="100" /><output id="ms-vol-val">50</output></div></div>
          </div>
          <p class="note">全部音效由 Web Audio 程序化合成,不含任何外部音频资源。</p>
        </section>
        <section id="page-privacy" hidden>
          <h1>隐私</h1>
          <div class="group">
            <div class="pref-row">
              <div class="pref-text"><span class="pref-label">全局输入同步</span><p>默认关闭。开启后桌宠跟随全系统键盘与鼠标活动;状态仅在本机内存中短暂存在,不保存、不上传</p></div>
              <button class="switch danger" type="button" role="switch" data-setting="inputSyncEnabled"><span></span></button>
            </div>
            <div class="pref-row">
              <div class="pref-text"><span class="pref-label">暂停同步</span><p>暂停期间桌宠停止跟随键盘和鼠标</p></div>
              <button class="switch" type="button" role="switch" data-setting="paused"><span></span></button>
            </div>
            <div class="pref-row">
              <div class="pref-text"><span class="pref-label">隐私模式</span><p>只显示匿名活动动画,不展示具体键位</p></div>
              <button class="switch" type="button" role="switch" data-setting="privacyMode"><span></span></button>
            </div>
            <div class="pref-row"><div class="pref-text"><span class="pref-label">当前状态</span></div>
              <span class="badge" id="perm-badge">检测中</span></div>
          </div>
          <p class="note">应用不记录按键历史、不读取输入文本与剪贴板、不发起任何网络请求。全局同步由你主动开启,可随时在托盘菜单暂停或在此完全关闭。聚焦密码输入框时键盘反馈会自动暂停(平台能力有限,不能作为唯一保障)。</p>
        </section>
        <section id="page-about" hidden>
          <h1>关于</h1>
          <div class="group">
            <div class="pref-row"><div class="pref-text"><span class="pref-label">REA Clack Pet</span><p>独立重建的键鼠同步桌宠 · v${APP_VERSION}</p></div></div>
            <div class="pref-row"><div class="pref-text"><span class="pref-label">技术栈</span><p>Tauri 2 · Rust · TypeScript · Canvas 2D · Web Audio</p></div></div>
            <div class="pref-row"><div class="pref-text"><span class="pref-label">项目</span><p>github.com/XMFTAHER/REA-Clack</p></div></div>
            <div class="pref-row"><div class="pref-text"><span class="pref-label">角色说明</span><p>当前为程序化几何占位小猪;正式角色模型可通过独立渲染接口接入</p></div></div>
          </div>
        </section>
        <div class="toast" id="toast" hidden></div>
      </div>
    </div>`;

    // 分区切换
    for (const btn of this.root.querySelectorAll<HTMLButtonElement>("[data-page]")) {
      btn.addEventListener("click", () => this.showPage(btn.dataset.page!));
    }
    // 开关
    for (const btn of this.root.querySelectorAll<HTMLButtonElement>("[data-setting]")) {
      btn.addEventListener("click", () => {
  
      });
    }
    // 缩放(防抖 150ms)
    const scale = this.root.querySelector<HTMLInputElement>("#scale")!;
    scale.addEventListener("input", () => {
      (this.root.querySelector("#scale-val") as HTMLOutputElement).textContent = `${scale.value}%`;
      if (this.scaleTimer !== null) clearTimeout(this.scaleTimer);
      this.scaleTimer = setTimeout(() => void this.patch({ scale: Number(scale.value) / 100 }), 150);
    });
    // 重置位置
    this.root.querySelector("#reset-pos")?.addEventListener("click", () => {
      void this.cb.resetPosition?.();
    });
    // 音色/音量
    const kbTone = this.root.querySelector<HTMLSelectElement>("#kb-tone")!;
    kbTone.addEventListener("change", () => void this.patch({ keyboardTone: kbTone.value }));
    const msTone = this.root.querySelector<HTMLSelectElement>("#ms-tone")!;
    msTone.addEventListener("change", () => void this.patch({ mouseTone: msTone.value }));
    const kbVol = this.root.querySelector<HTMLInputElement>("#kb-vol")!;
    kbVol.addEventListener("change", () => void this.patch({ keyboardVolume: Number(kbVol.value) }));
    kbVol.addEventListener("input", () => ((this.root.querySelector("#kb-vol-val") as HTMLOutputElement).textContent = kbVol.value));
    const msVol = this.root.querySelector<HTMLInputElement>("#ms-vol")!;
    msVol.addEventListener("change", () => void this.patch({ mouseVolume: Number(msVol.value) }));
    msVol.addEventListener("input", () => ((this.root.querySelector("#ms-vol-val") as HTMLOutputElement).textContent = msVol.value));
    // 退出
    this.root.querySelector("#quit")?.addEventListener("click", () => this.cb.quit());
    // Escape 关闭(隐藏窗口)
    this.root.addEventListener("keydown", (e) => {
      if ((e as KeyboardEvent).key === "Escape") this.cb.close?.();
    });
    this.root.tabIndex = -1;
  }

  private scaleTimer: number | null = null;

  showPage(id: string): void {
    for (const btn of this.root.querySelectorAll<HTMLButtonElement>("[data-page]")) {
      const on = btn.dataset.page === id;
      if (on) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    }
    for (const sec of this.root.querySelectorAll<HTMLElement>("section[id^=page-]")) {
      sec.hidden = sec.id !== `page-${id}`;
    }
  }

  /** 回填归一化设置(以 Rust 返回值为准) */
  setSettings(s: Settings): void {
    this.current = s;
    for (const btn of this.root.querySelectorAll<HTMLButtonElement>("[data-setting]")) {
      const key = btn.dataset.setting as keyof Settings;
      btn.setAttribute("aria-checked", String(Boolean(s[key])));
    }
    const scale = this.root.querySelector<HTMLInputElement>("#scale");
    if (scale) {
      const v = Math.round(s.scale * 100);
      scale.value = String(v);
      (this.root.querySelector("#scale-val") as HTMLOutputElement).textContent = `${v}%`;
    }
    (this.root.querySelector("#kb-tone") as HTMLSelectElement).value = s.keyboardTone;
    (this.root.querySelector("#ms-tone") as HTMLSelectElement).value = s.mouseTone;
    (this.root.querySelector("#kb-vol") as HTMLInputElement).value = String(s.keyboardVolume);
    (this.root.querySelector("#ms-vol") as HTMLInputElement).value = String(s.mouseVolume);
    (this.root.querySelector("#kb-vol-val") as HTMLOutputElement).textContent = String(s.keyboardVolume);
    (this.root.querySelector("#ms-vol-val") as HTMLOutputElement).textContent = String(s.mouseVolume);
  }

  /** 状态徽章 */
  setStatus(st: PanelStatus): void {
    const badge = this.root.querySelector("#perm-badge");
    if (!badge) return;
    const perm = st.permissions;
    let text: string;
    if (!perm.supported) text = "当前系统不支持全局监听";
    else if (perm.listenerRunning) text = st.paused ? "已暂停 · 小猫歇一会" : "运行中 · 仅处理活动状态";
    else if (perm.inputMonitoring) text = "连接中";
    else text = "未授权";
    badge.className = `badge ${perm.listenerRunning && !st.paused ? "is-ready" : ""} ${st.systemPrivacy ? "privacy" : ""}`;
    badge.textContent = text;
  }

  toast(msg: string): void {
    const el = this.root.querySelector("#toast");
    if (!el) return;
    el.textContent = msg;
    el.removeAttribute("hidden");
    if (this.toastTimer !== null) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.setAttribute("hidden", ""), 4500);
  }

  /** 提交补丁:以 Rust 归一化结果回填;失败回滚当前值并提示 */
  private async patch(p: Record<string, unknown>): Promise<void> {
    const id = ++this.pendingId;
    try {
      const normalized = await this.cb.update(p);
      if (id === this.pendingId) this.setSettings(normalized);
    } catch (err) {
      console.error(err);
      this.toast(typeof err === "string" ? err : "操作未完成,请重试");
      this.setSettings(this.current);
    }
  }
}
