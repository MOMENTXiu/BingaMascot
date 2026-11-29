# ANIMATION_ENGINE — 动画引擎完整还原

> 来源:嵌入前端 `assets/index-BEkGk2zB.js`(brotli 解压后 58,561 B,美化后 2,367 行)。
> 所有引用行号指 `E:\rea-clack\work\pretty\index-BEkGk2zB.pretty.js`。
> 权威:shipped-artifact(代码即行为);浏览器侧仅静态验证。

## 0. 总体架构(事实)

整个动画引擎是**纯程序化 Canvas 2D 渲染**——没有任何位图/帧序列/Spine/Lottie 资源。猫、键盘、鼠标、阴影全部由贝塞尔曲线+椭圆实时绘制,配合弹簧-阻尼物理与缓动函数。资源仅有 5 个 .wav 音效。

```
Rust 输入帧(seq 节流)
   │ Tauri 事件 pet-input
   ▼
Je 类(状态机/姿态求解) ──► Ts 类(Canvas 渲染器)
   ▲                            │
   │                    os 类(交接动画编排)+ Ss 类(对峙配音调度)
   ▼                            ▼
An 类(浏览器预览/演示输入源)   hitRegions(命中区域回传 Rust)
```

## 1. 坐标系统与变换(事实)

- 世界坐标系:画布锚点 `C.anchorX=230, C.anchorY=405`(settings-panel `F`),场景设计宽 `it=520`;
- 渲染变换:`ctx.translate(anchorX, anchorY); ctx.scale(scale*ut); ctx.translate(-230, -405)`,`ut=0.84` 为全局缩放系数(index:1999);
- 用户缩放设置 `scale`(0.65–1.40,设置面板滑条 65%–140%,step 5%)与之相乘;
- Canvas 物理像素 = 逻辑尺寸 × `min(devicePixelRatio, 2.5)`(index:1993);
- 键盘透视投影 `Q(x,y,n)`(index:26):以视点距 `it=520` 做简单透视除法,`Ge=0.68` 为纵深压缩比,`Fe=340` 为灭点 y;`dt()` 把键盘矩形四角投影成梯形(index:44),`Wn()` 为逆投影(鼠标世界坐标, index:35)。

## 2. 虚拟键盘与键位表(事实)

- 5 行 QWERTY 布局常量 `In`(index:47-81):Escape/数字行、Tab+QWERTYUIOP、Caps+ASDF、Shift+ZXCVBNM、Ctrl/Alt/Meta/Space/方向键;每键带宽度倍率(Backspace 1.8、Tab 1.35、Enter 2.1、Shift 2.15/2.65、Space 5.5…);
- `Ue` 展开生成每个键的几何 `{code,label,x,y,width,height,side}`(right half → side "left",即猫用哪只爪),方向键区把 ArrowDown 拆成上下两半(index:97-106);
- 键矩形 D={x:118,y:331,w:276,h:72};键帽绘制 `Ce()` 生成 skirt/front/top 三个面(index:739),按下时整体换到 `down` 几何并染黄绿色 `#d8ea82`(Escape/Enter 常态为橙色 `#f6bf60`,其余米白 `#faf8f1`)(index:789-792);
- 键名中文映射 `qn()`:Space→空格、MouseLeft→左键、MouseRight→右键、MouseMiddle→中键、WheelUp→↑ 滚动、WheelDown→↓ 滚动(index:115-123)。

## 3. 猫咪品种(事实)

`Dt`(index:909-930):

```js
{
  black:       { fur:"#19171b", edge:"#333036", iris:"#e5f672", whisker:"#b4aead" },
  huangzongzi: { fur:"#d79754", edge:"#8c603d", iris:"#b7be73", whisker:"#fff5df", tabby:true },
  siamese:     { fur:"#eee2cf", edge:"#6c594a", iris:"#69d1ff", whisker:"#675044", point:"#3d2c22" }
}
```

显示名 `se`:black=黑猫、siamese=暹罗猫、huangzongzi=黄粽子(settings-panel:132)。
差异绘制:tabby(虎斑)有 `je()/jn()/Ze()/re()` 生成的条纹族;siamese 有 `point` 暗色重点色(脸罩/耳/爪尖渐变, index:1047-1064, 1663-1667)。

## 4. 姿态状态机 `Je`(事实,index:412-708)

### 4.1 姿态向量 pose(index:413-461)

```js
{ mouse:{x,y}, mouseReach, headYaw, headPitch,
  left:{x,y,vx,vy}, right:{x,y,vx,vy},        // 双爪带速度(弹簧物理)
  trunk:{x,y}, headLean:{x,y}, keyboardReady, gaze:{x,y},
  turn, breath, closed, petting, tail, tailTip, earLeft, earRight,
  time, active, sleeping, privacy, paused, anonymousTyping,
  pressed:Set<code>, buttons:Set, flashes:Map<code,atMs>, bubbles:[] }
```

### 4.2 输入帧协议 `receive(frame, now)`(index:493-529)

- 帧:{seq, keys[], buttons[], cursor{x,y}, pulses[{id,code,atMs}], privacy, systemPrivacy, typingActive, paused, permissions};
- `seq <= lastSeq` 直接丢弃(乱序/重复保护);
- `privacy || systemPrivacy || paused`(自身设置同样触发)→ `resetInput(true)`:清空 pressed/buttons/flashes/bubbles,姿态归零(但保留 keyboardReady 衰减锁 `readyUntil`);
- 每个新 pulse(id 递增)驱动:`flashes.set(code, atMs)`、`latestPress`、`lastAction=now`;
- 键名气泡:仅当 `showKeyBubbles` 且 pulse 延迟 <1s;滚轮合并为单个 `scrollBubble`(800ms 窗口内合并,光标移动>6px 取消);气泡最多保留 7 个。

### 4.3 主更新 `update(dt, now)`(index:570-645)

1. dt 钳制 ≤0.06s;`anonymousTyping = 隐私模式 && typingActive && !paused`;
2. **抚摸检测**:世界光标落在猫身命中椭圆族 `Pe()`(index:331)内、位移 0.15–110px → `petting += dist*0.014`(上限 1),按 `-0.6/s` 衰减;petting 驱动耳尖抖动幅度 `3*petting`(index:703);
3. **睡眠**:`now - lastAction > 25000` → sleeping;呼吸频率 2→1.25 Hz、尾摆 2→0.72 Hz、尾巴幅度 7→2、耳朵下垂 5;
4. **眨眼**:间隔从 [4.1,5.7,3.3] 循环取值,闭合窗口 0.29s,闭眼系数 `closed` 以 `1-exp(-32dt)` 追踪;隐私/睡眠时恒为闭眼 1(匿名姿态眼睛闭合);`reducedMotion` 时 0;
5. **按键→爪目标**:对每个 pressed 键取投影位置 `_t(code)`,按 `side` 分到 left/right,最近按下的生效;`flashes` 在 120ms 内作为补充目标;`readyUntil = now+440`;`keyDirection = clamp((两爪平均目标x - 235)/115, -1, 1)`;
6. **鼠标抓握 `mouseReach`**:buttons 非空 / 180ms 内有 Mouse* flash / now<gripUntil(450ms 内拖动过)→ 目标 1,以 `1-exp(-18dt)` 追踪;
7. 隐私模式拍手位置固定:`left=(201, 348+sin(t*14)*3)`、`right=(272, 350+sin(t*14)*3)`(index:634-643)——即 README 所述"双爪轻拍";
8. **爪子弹簧物理 `ke()`**(index:280):固定子步 1/120s,刚度 k=330 / 阻尼 c=29;`reducedMotion` 或暂停时直接吸附目标;抓握时 `moveToGrip()` 用 0.12s smoothstep + 5px 抬升弧(index:646-661);
9. 气泡生命周期:滚轮 800ms、按键 1150ms(`Ne()`, index:213)。

### 4.4 姿态求解 `updatePosture`(index:662-691)

- `keyboardReady` 追踪按键态(速率 λ=14,空闲 5);
- 躯干目标 = 鼠标偏移×0.53×mouseReach×(1-0.48·keyboardReady) + 23×keyDirection×keyboardReady×(1-0.65·mouseReach);躯干 y 目标 = 13·mouseReach + 24·keyboardReady − 10·乘积(压低身体);
- 头部追随躯干(λ=14),躯干追随目标(λ=7.4);
- 头 yaw/pitch 目标 = 0.44/0.23 × 注视系数 P × tanh(光标相对头部位置 /165),P = `1-0.82·keyboardReady·(1-mouseReach)`(键盘就绪时少看光标);抓握时改为看鼠标方向;
- gaze 追踪(λ=13),turn 追踪 gaze.x×0.7(λ=6)——身体转向光标。

### 4.5 空闲动作 `updateIdleMotion`(index:692-707)

- 呼吸:`breath = sin(phase)·1.35`,phase += dt×2(睡 1.25);
- 尾巴二阶追踪:`tail` → `amp·sin(tailPhase)`(amp=活跃 7/普通 5/睡 2,频率 2.35/1.45/0.72),`tailTip` 再追 `tail×1.85`(λ=5/3);
- 耳朵:每 7.6s 抽动一次(`(t+4.3)%7.6 < 0.42` 时 sin² 包络 ×9°),叠加 petting 抖动与 gaze 偏移。

## 5. 交接(换猫)动画 `Tt` 时间线 + `Le()` 编排(事实,index:1243-1337)

```
0 ──────────── 1550 ──────── 2420 ──────────── 5420 ── 6000 ──────── 7920 ── 8150 ──── 9250 ──── 10200 ── 10580
  approachEnd           braceEnd              duelEnd  turnEnd    exitEnd  watchEnd  walkEnd   sitEnd    end
  访问猫从屏幕左         两猫额头对峙           对峙保持3s  老猫转身   老猫走出   访问猫停步  走向键盘   蹲坐      就位
  外走入(tension                        (猫叫声 dueling.wav
  渐增,身体拉直)                        在 braceEnd 时刻起播,长 3s)
```

- 访问猫 x 轨迹:`lerp(leftEdge-140 → 54 → 115+lead → 231)`,三段 smoothstep(index:1292);猫叫调度起点 `duelStart = play.start + braceEnd`(`os.duelStart`, index:1344-1346);
- 对峙前倾 `lean = 1.55·smoothstep(duel前16%) + 0.3·sin(4πT)`(T∈brace..duel)——顶撞+微颤(index:1293-1294);
- 老猫离场:duelEnd+100 起目光回落,`heading: -1→1`(转身),x 从 231 加速移至 `rightEdge+136`,`u<0.16` 时按 `u²/0.32` 缓入(index:1313-1315);
- 四足步态 `Lt()`:stride 正弦摆动 ±24px,抬腿只取 cos 正半周 ×19px,四腿相位 fore/hind 差 π,同侧 far 差 π(index:1403-1409);
- 身体轮廓形变:14 锚点贝塞尔轮廓三态 `lt.seated / lt.walking / lt.braced`,各锚点按 `tension/stand/heading` 插值(index:1436-1501);
- 交接期间两猫命中区域由 `ms()` 生成(头/躯干/四肢/尾的椭圆并,index:1890-1944),渲染 clip 限制在两猫走位区间内(index:2001-2018)。

## 6. 交接控制器 `os`(事实,index:1338-1363)

- `select(newBreed, now, animate)`:换品种时,若开启交接动画且窗口可见 → 记录 `{from, to, start}`;否则即时切换;
- `frame(now)`:10580ms 内返回 `Le(from, to, t-start, scale)` 双猫姿态;超时后若用户在播放期间又换了品种 → 自动从 `s.to` 链式补播到新目标(index:1357-1361);
- `an()` 把访问猫姿态与运行时 pose 混合:`working=1` 时完全交给实时姿态(坐下后开始打字)(index:1366-1401)。

## 7. 音效系统(事实)

### 7.1 对峙配音 `Ss`(index:2063-2098)

- 唯一音频:`/assets/duel-X4pZSTD1.wav`(576,044 B,~3s);
- `sync(duelStart, now)`:若 now ∈ [duelStart, duelStart+3000] 则调度 WebAudio **精确时刻播放**:`source.start(ctx.currentTime + (duelStart-now)/1000, offset, remaining)`——提前调度保证与画面同步;rev 号防止旧调度覆盖;
- `duelVoice` 设置为 false 时传 null,不播放。

### 7.2 键鼠音效 `W/Ce`(settings-panel:432-489)

- 音色文件:键盘 `mx-clear(MX Clear·段落轴)/mx-blue(MX Blue·青轴)`,鼠标 `crisp(清脆点击)/g502(罗技 G502)`;
- 触发条件(全部满足):pulse 未处理过、窗口可见、非 privacy/systemPrivacy/paused、pulse 延迟 ≤200ms、**非 Wheel**(滚轮不响)、对应 `keyboardSound/mouseSound` 开启;
- 长按不重复(pulse 仅在按下沿产生);音量 `gain = volume/100`(0–100);
- 设置变更/暂停/隐私时 `stop()` 全部声源。

## 8. 渲染器 `Ts`(事实,index:1983-2062)

- 双缓冲节流:姿态摘要 `xn(pose)`(各分量取整/index:2140-2143)与上次相同则跳过 hitRegions 上传;
- 绘制顺序:地面阴影 → (交接)双猫剪影/正常模式:尾→身→**虚拟键盘→鼠标**→双臂→头;气泡与睡字最后;
- 睡觉:两帧 "z" 字浮动(`fillText`,绿色 `#6d9475`,α=0.5±0.2sin)(index:2058-2061);
- 气泡:白底圆角矩形+键名,浮升 65px/s,水平漂移 `sin(id·2.4)·t·9`(index:2044-2057)。

## 9. 主循环(事实,index:2283-2291)

- `requestAnimationFrame`;活跃姿态或交接播放中 → 目标间隔 1000/60 ms,否则 1000/24 ms;
- 窗口隐藏(桌宠隐藏 `pt=false`)时跳帧但保持 rAF;
- 每帧:Je.update → os/he(交接)→ Ts.draw → hitRegions 节流上传(交接播放期 ≥33ms 一次)。

## 10. 命中区域回传(事实,index:2199-2242 + 835)

前端每帧把以下形状序列化为 JSON 发给 Rust 命令 `set_hit_regions`:
1. 猫身椭圆族(头/耳/躯干/尾根,含交接双猫);
2. 键盘的 6 个横条投影矩形(446ms 内有按键时);
3. "恢复交互"按钮的屏幕矩形(穿透模式下,`recovery:true`)。
用途由 Rust 侧决定(推断:全窗穿透时,仅这些区域接收点击——见 WINDOW_SYSTEM.md)。
