// 奶蛙色板 —— 还原奶蛙 3D 渐变质感（经典黄奶蛙 + 抹茶奶蛙 + 草莓奶蛙），支持自定义 .reapet 色板

export interface NaiwaPalette {
  bodyTop: string; // 头顶/肩部受光高光
  bodyMid: string; // 主体饱和色
  bodyLow: string; // 下腹/背影阴影
  edge: string; // 柔和立体轮廓线
  bellyInner: string; // 肚皮高光奶白
  bellyOuter: string; // 肚皮边缘暖米色
  limbTip: string; // 手掌/脚掌暗灰橄榄色
  limbDark: string; // 指尖/趾尖深棕灰
  iris: string; // 眼眶浅色
  irisRim: string; // 眼眶外圈深色
  pupil: string; // 瞳孔/闭眼线深黑
  blush: string; // 抚摸腮红
  mouthDark: string; // 张嘴大笑口腔深处
  tongue: string; // 舌头暗红
}

export const NAIWA_REQUIRED_COLOR_KEYS: readonly (keyof NaiwaPalette)[] = [
  "bodyTop",
  "bodyMid",
  "bodyLow",
  "edge",
  "bellyInner",
  "bellyOuter",
  "limbTip",
  "limbDark",
  "iris",
  "irisRim",
  "pupil",
  "blush",
  "mouthDark",
  "tongue",
] as const;

export const NAIWA_BREEDS: Record<"naiwa" | "naiwa-matcha" | "naiwa-pink", NaiwaPalette> = {
  naiwa: {
    bodyTop: "#ffe36e",
    bodyMid: "#ffd147",
    bodyLow: "#e8a423",
    edge: "#bd8015",
    bellyInner: "#fff3dc",
    bellyOuter: "#ecd3ae",
    limbTip: "#787059",
    limbDark: "#554e3c",
    iris: "#82db7e",
    irisRim: "#5bb557",
    pupil: "#0e1013",
    blush: "#ff8c7a",
    mouthDark: "#24080d",
    tongue: "#b53f4e",
  },
  "naiwa-matcha": {
    bodyTop: "#b3e68e",
    bodyMid: "#8fd164",
    bodyLow: "#65ab40",
    edge: "#47802b",
    bellyInner: "#f5fae6",
    bellyOuter: "#dce8bf",
    limbTip: "#556348",
    limbDark: "#3b4731",
    iris: "#ffe169",
    irisRim: "#d9a926",
    pupil: "#101410",
    blush: "#ff9b8a",
    mouthDark: "#24080d",
    tongue: "#bd4654",
  },
  "naiwa-pink": {
    bodyTop: "#ffc7d6",
    bodyMid: "#ff9fb8",
    bodyLow: "#e27290",
    edge: "#b54f6c",
    bellyInner: "#fff5f8",
    bellyOuter: "#f2d3dc",
    limbTip: "#82646b",
    limbDark: "#5e454b",
    iris: "#82db7e",
    irisRim: "#5bb557",
    pupil: "#161013",
    blush: "#ff6b8b",
    mouthDark: "#260810",
    tongue: "#c7485c",
  },
};

export const NAIWA_BREED_NAMES: Record<string, string> = {
  naiwa: "经典黄奶蛙",
  "naiwa-matcha": "抹茶奶蛙",
  "naiwa-pink": "草莓奶蛙",
  classic: "经典黄奶蛙",
  matcha: "抹茶奶蛙",
  pink: "草莓奶蛙",
};

/** 解析奶蛙色板（支持内置 ID 及 classic/matcha/pink 别名；未知回退经典黄奶蛙） */
export function naiwaPaletteOf(breed: string): NaiwaPalette {
  if (breed === "naiwa-matcha" || breed === "matcha") return NAIWA_BREEDS["naiwa-matcha"];
  if (breed === "naiwa-pink" || breed === "pink") return NAIWA_BREEDS["naiwa-pink"];
  return NAIWA_BREEDS.naiwa;
}

/** 校验并构造完整 `NaiwaPalette`，缺失任一必填颜色字段时返回 null */
export function parseNaiwaPaletteJson(raw: unknown): NaiwaPalette | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const out = {} as NaiwaPalette;
  for (const key of NAIWA_REQUIRED_COLOR_KEYS) {
    const val = obj[key];
    if (typeof val !== "string" || val.trim().length === 0) {
      return null;
    }
    out[key] = val;
  }
  return out;
}
