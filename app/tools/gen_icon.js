// 生成占位图标 PNG(1024×1024):粉底 + 简易猪脸 —— 纯 Node 实现,无外部依赖
// 用法:node tools/gen_icon.js
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;
const px = Buffer.alloc(W * H * 3);

function set(x, y, r, g, b) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = r;
  px[i + 1] = g;
  px[i + 2] = b;
}

function fillEllipse(cx, cy, rx, ry, [r, g, b]) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1) set(x, y, r, g, b);
    }
  }
}

function fillRect(x0, y0, x1, y1, c) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, ...c);
}

function fillTriangle(p1, p2, p3, c) {
  const minX = Math.min(p1[0], p2[0], p3[0]) | 0;
  const maxX = Math.max(p1[0], p2[0], p3[0]) | 0;
  const minY = Math.min(p1[1], p2[1], p3[1]) | 0;
  const maxY = Math.max(p1[1], p2[1], p3[1]) | 0;
  const sign = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const p = [x, y];
      const d1 = sign(p1, p2, p),
        d2 = sign(p2, p3, p),
        d3 = sign(p3, p1, p);
      const neg = d1 < 0 || d2 < 0 || d3 < 0;
      const pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(neg && pos)) set(x, y, ...c);
    }
  }
}

const BG = [32, 30, 36];
const BODY = [242, 184, 198];
const DARK = [201, 114, 135];
const SNOUT = [247, 210, 218];
const EYE = [58, 46, 51];
const HIGHLIGHT = [255, 255, 255];

// 圆角背景
fillRect(0, 0, W, H, BG);
fillEllipse(W / 2, H / 2, 500, 500, BG);

// 耳朵
fillTriangle([300, 300], [420, 180], [460, 330], BODY);
fillTriangle([724, 300], [604, 180], [564, 330], BODY);

// 头
fillEllipse(512, 560, 330, 300, BODY);

// 眼睛
fillEllipse(400, 500, 42, 52, EYE);
fillEllipse(624, 500, 42, 52, EYE);
fillEllipse(415, 482, 13, 16, HIGHLIGHT);
fillEllipse(639, 482, 13, 16, HIGHLIGHT);

// 猪鼻
fillEllipse(512, 660, 110, 76, SNOUT);
fillEllipse(470, 660, 17, 26, DARK);
fillEllipse(554, 660, 17, 26, DARK);

// PNG 编码(3 通道 8bit)
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0; // filter: none
  px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
}
const idat = deflateSync(raw, { level: 9 });
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crcTable = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const byte of body) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  crc = (crc ^ 0xffffffff) >>> 0;
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc);
  return Buffer.concat([len, body, crcBuf]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);
writeFileSync(new URL("../icons/source.png", import.meta.url), png);
console.log("icons/source.png written,", png.length, "bytes");
