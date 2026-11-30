import path from "node:path";
import { fileURLToPath } from "node:url";
import js from "@eslint/js";
import tseslint from "typescript-eslint";

const APP_ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC_ROOT = path.resolve(APP_ROOT, "src");

const TAURI_PATTERN = {
  regex: "^@tauri-apps(/|$)",
  message:
    "Only src/adapters/** and composition entries (src/main.ts, src/settings/main.ts) may import @tauri-apps/*.",
};

const LAYER_PATTERNS = {
  adapters: {
    regex: "(^|/)adapters(/|$)",
    message: "Only src/adapters/** and composition entries may import from adapters.",
  },
  ports: {
    regex: "(^|/)ports(/|$)",
    message: "Layer boundary violation: cannot import from ports.",
  },
  abilities: {
    regex: "(^|/)abilities(/|$)",
    message: "Layer boundary violation: cannot import from abilities.",
  },
  activities: {
    regex: "(^|/)activities(/|$)",
    message: "Layer boundary violation: cannot import from activities.",
  },
  presentation: {
    regex: "(^|/)presentation(/|$)",
    message: "Layer boundary violation: cannot import from presentation.",
  },
  entrypoints: {
    regex: "^(?:\\.{1,2}/|@/|/src/)+(?:main(?:\\.[cm]?[jt]sx?)?|settings(?:/main)?(?:\\.[cm]?[jt]sx?)?)(?:[?#].*)?$",
    message: "Business layers must not reverse-import composition entrypoints.",
  },
};

const ALLOWED_LAYER_TARGETS = {
  types: new Set(["types"]),
  ports: new Set(["types", "ports"]),
  abilities: new Set(["types", "ports", "abilities"]),
  activities: new Set(["types", "ports", "abilities", "activities"]),
  presentation: new Set(["types", "ports", "abilities", "activities", "presentation"]),
  adapters: new Set(["types", "ports", "abilities", "adapters"]),
  entrypoint: null,
  other: null,
};

const ENTRYPOINT_STEMS = new Set(["main", "settings/main", "settings"]);

function toPosix(p) {
  return p.split(path.sep).join("/");
}

function isEntrypointRelPath(relPosix) {
  const cleaned = relPosix.replace(/\/+$/, "");
  const stem = cleaned.replace(/\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/, "");
  return ENTRYPOINT_STEMS.has(stem);
}

function classifyLayer(relPosix) {
  if (isEntrypointRelPath(relPosix)) return "entrypoint";
  const seg = relPosix.split("/")[0];
  return Object.hasOwn(ALLOWED_LAYER_TARGETS, seg) ? seg : "other";
}

function stripQueryAndHash(specifier) {
  const idx = specifier.search(/[?#]/);
  return idx === -1 ? specifier : specifier.slice(0, idx);
}

function resolveGlobBaseDir(fileAbs, baseStr) {
  const cleanBase = stripQueryAndHash(baseStr);
  if (
    cleanBase.startsWith("./") ||
    cleanBase.startsWith("../") ||
    cleanBase === "." ||
    cleanBase === ".."
  ) {
    return path.resolve(path.dirname(fileAbs), cleanBase);
  }
  if (cleanBase.startsWith("@/")) {
    return path.resolve(SRC_ROOT, cleanBase.slice(2));
  }
  if (cleanBase.startsWith("/src/")) {
    return path.resolve(SRC_ROOT, cleanBase.slice("/src/".length));
  }
  if (cleanBase === "/src") {
    return SRC_ROOT;
  }
  return path.resolve(path.dirname(fileAbs), cleanBase);
}

function resolveRelFromSrc(fileAbs, specifier, baseDirAbs = null) {
  const clean = stripQueryAndHash(specifier.replace(/^!+/, ""));
  const wildcardIdx = clean.search(/[*?[{]/);
  const staticPart = wildcardIdx === -1 ? clean : clean.slice(0, wildcardIdx);

  let targetAbs = null;
  if (
    staticPart.startsWith("./") ||
    staticPart.startsWith("../") ||
    staticPart === "." ||
    staticPart === ".."
  ) {
    targetAbs = path.resolve(baseDirAbs ?? path.dirname(fileAbs), staticPart);
  } else if (staticPart.startsWith("@/")) {
    targetAbs = path.resolve(SRC_ROOT, staticPart.slice(2));
  } else if (staticPart.startsWith("/src/")) {
    targetAbs = path.resolve(SRC_ROOT, staticPart.slice("/src/".length));
  } else if (staticPart === "/src") {
    targetAbs = SRC_ROOT;
  } else if (baseDirAbs) {
    targetAbs = path.resolve(baseDirAbs, staticPart || ".");
  } else {
    return { rel: null, hasWildcard: wildcardIdx !== -1 };
  }

  const rel = toPosix(path.relative(SRC_ROOT, targetAbs));
  return { rel: rel.startsWith("../") ? null : rel, hasWildcard: wildcardIdx !== -1 };
}

function inspectGlobOptions(optionsNode) {
  if (!optionsNode) return { status: "none", base: null };
  if (optionsNode.type !== "ObjectExpression") {
    return { status: "unsafe", base: null };
  }
  for (const prop of optionsNode.properties) {
    if (prop.type === "SpreadElement") {
      return { status: "unsafe", base: null };
    }
    const keyName =
      prop.key?.type === "Identifier"
        ? prop.key.name
        : prop.key?.type === "Literal"
          ? String(prop.key.value)
          : null;
    if (keyName === "base") {
      if (prop.shorthand) return { status: "unsafe", base: null };
      if (prop.value?.type === "Literal" && typeof prop.value.value === "string") {
        return { status: "static", base: prop.value.value };
      }
      if (
        prop.value?.type === "TemplateLiteral" &&
        prop.value.expressions.length === 0
      ) {
        const text =
          prop.value.quasis[0]?.value.cooked ?? prop.value.quasis[0]?.value.raw ?? "";
        return { status: "static", base: text };
      }
      return { status: "unsafe", base: null };
    }
  }
  return { status: "none", base: null };
}

function extractExprFragments(node) {
  if (!node) return [];
  if (node.type === "Literal" && typeof node.value === "string") {
    return [node.value];
  }
  if (node.type === "TemplateLiteral") {
    return node.quasis.map((q) => q.value.cooked ?? q.value.raw ?? "");
  }
  if (node.type === "BinaryExpression" && node.operator === "+") {
    return [...extractExprFragments(node.left), ...extractExprFragments(node.right)];
  }
  return [];
}

function extractLeadingPrefix(node) {
  if (!node) return "";
  if (node.type === "Literal" && typeof node.value === "string") {
    return node.value;
  }
  if (node.type === "TemplateLiteral") {
    return node.quasis[0]?.value.cooked ?? node.quasis[0]?.value.raw ?? "";
  }
  if (node.type === "BinaryExpression" && node.operator === "+") {
    return extractLeadingPrefix(node.left);
  }
  return "";
}

const archBoundariesPlugin = {
  rules: {
    "layer-boundaries": {
      meta: {
        type: "problem",
        docs: {
          description:
            "Enforce 4-layer boundaries for static/dynamic imports, import.meta.glob, and entrypoint reverse imports.",
        },
        schema: [],
      },
      create(context) {
        const rawFilename = context.filename ?? "";
        const fileAbs = path.isAbsolute(rawFilename)
          ? rawFilename
          : path.resolve(APP_ROOT, rawFilename);
        const relFile = toPosix(path.relative(SRC_ROOT, fileAbs));
        if (relFile.startsWith("../")) {
          return {};
        }

        const sourceLayer = classifyLayer(relFile);

        function checkSpecifier(node, specifier, kind, baseDirAbs = null) {
          const clean = stripQueryAndHash(specifier.replace(/^!+/, ""));
          if (clean === "@tauri-apps" || clean.startsWith("@tauri-apps/")) {
            if (sourceLayer !== "adapters" && sourceLayer !== "entrypoint") {
              context.report({
                node,
                message: `Layer '${sourceLayer}' (${kind}) must not import '@tauri-apps/*'.`,
              });
            }
            return true;
          }

          const { rel: targetRel, hasWildcard } = resolveRelFromSrc(fileAbs, specifier, baseDirAbs);
          if (targetRel === null) {
            if (kind === "glob" && sourceLayer !== "entrypoint") {
              context.report({
                node,
                message: `Glob pattern '${specifier}' outside src/ cannot be verified against layer boundaries.`,
              });
              return true;
            }
            return false;
          }

          if (targetRel === "" && hasWildcard) {
            if (sourceLayer !== "entrypoint") {
              context.report({
                node,
                message: `Layer '${sourceLayer}' cannot use root-level import.meta.glob('${specifier}').`,
              });
              return true;
            }
            return false;
          }

          const targetLayer = classifyLayer(targetRel);
          if (targetLayer === "entrypoint" && sourceLayer !== "entrypoint") {
            context.report({
              node,
              message: `Layer '${sourceLayer}' (${kind}) must not reverse-import composition entrypoint '${targetRel}'.`,
            });
            return true;
          }

          if (sourceLayer === "other" && targetLayer === "adapters") {
            context.report({
              node,
              message: `Non-adapter module (${kind}) must not import from 'adapters/'.`,
            });
            return true;
          }

          const allowed = ALLOWED_LAYER_TARGETS[sourceLayer];
          if (
            allowed &&
            targetLayer !== "other" &&
            targetLayer !== "entrypoint" &&
            !allowed.has(targetLayer)
          ) {
            context.report({
              node,
              message: `Layer '${sourceLayer}' (${kind}) cannot import from '${targetLayer}' ('${targetRel}').`,
            });
            return true;
          }

          return false;
        }

        function checkDynamicExpr(node, expr, kind, baseDirAbs = null) {
          if (!expr) return;
          if (expr.type === "ArrayExpression") {
            for (const el of expr.elements) {
              if (el) checkDynamicExpr(el, el, kind, baseDirAbs);
            }
            return;
          }
          if (expr.type === "Literal" && typeof expr.value === "string") {
            checkSpecifier(node, expr.value, kind, baseDirAbs);
            return;
          }
          if (expr.type === "TemplateLiteral" && expr.expressions.length === 0) {
            const text = expr.quasis[0]?.value.cooked ?? expr.quasis[0]?.value.raw ?? "";
            checkSpecifier(node, text, kind, baseDirAbs);
            return;
          }

          const fragments = extractExprFragments(expr);
          const prefix = extractLeadingPrefix(expr);
          if (
            prefix.startsWith("@tauri-apps") ||
            fragments.some((f) => f.includes("@tauri-apps")) ||
            fragments.join("").includes("@tauri-apps")
          ) {
            if (sourceLayer !== "adapters" && sourceLayer !== "entrypoint") {
              context.report({
                node,
                message: `Layer '${sourceLayer}' (${kind}) must not dynamically import '@tauri-apps/*'.`,
              });
            }
            return;
          }

          if (prefix) {
            const { rel } = resolveRelFromSrc(fileAbs, prefix, baseDirAbs);
            if (rel !== null && rel !== "") {
              if (checkSpecifier(node, prefix, kind, baseDirAbs)) {
                return;
              }
              const targetLayer = classifyLayer(rel);
              if (targetLayer === sourceLayer && !isEntrypointRelPath(rel)) {
                return;
              }
            }
          }

          if (sourceLayer !== "entrypoint") {
            context.report({
              node,
              message: `Non-literal ${kind} in layer '${sourceLayer}' cannot be statically verified against layer boundaries.`,
            });
          }
        }

        return {
          ImportDeclaration(node) {
            if (typeof node.source?.value === "string") {
              checkSpecifier(node.source, node.source.value, "static import");
            }
          },
          ExportNamedDeclaration(node) {
            if (typeof node.source?.value === "string") {
              checkSpecifier(node.source, node.source.value, "re-export");
            }
          },
          ExportAllDeclaration(node) {
            if (typeof node.source?.value === "string") {
              checkSpecifier(node.source, node.source.value, "re-export");
            }
          },
          TSImportEqualsDeclaration(node) {
            const expr = node.moduleReference?.expression;
            if (expr?.type === "Literal" && typeof expr.value === "string") {
              checkSpecifier(expr, expr.value, "import =");
            }
          },
          TSImportType(node) {
            const lit = node.argument?.literal;
            if (lit?.type === "Literal" && typeof lit.value === "string") {
              checkSpecifier(node.argument, lit.value, "type import()");
            }
          },
          ImportExpression(node) {
            checkDynamicExpr(node, node.source, "dynamic import()");
          },
          CallExpression(node) {
            if (
              node.callee?.type === "MemberExpression" &&
              node.callee.object?.type === "MetaProperty" &&
              node.callee.object.meta?.name === "import" &&
              node.callee.object.property?.name === "meta" &&
              node.callee.property?.name === "glob"
            ) {
              const globOpts = inspectGlobOptions(node.arguments[1]);
              if (globOpts.status === "unsafe") {
                if (sourceLayer !== "entrypoint") {
                  context.report({
                    node: node.arguments[1] ?? node,
                    message: `import.meta.glob options in layer '${sourceLayer}' contain non-static base or spread options.`,
                  });
                }
                return;
              }
              let baseDirAbs = null;
              if (globOpts.status === "static" && globOpts.base !== null) {
                const cleanBase = stripQueryAndHash(globOpts.base);
                if (cleanBase === "@tauri-apps" || cleanBase.startsWith("@tauri-apps/")) {
                  if (sourceLayer !== "adapters" && sourceLayer !== "entrypoint") {
                    context.report({
                      node: node.arguments[1] ?? node,
                      message: `Layer '${sourceLayer}' (glob) must not target '@tauri-apps/*' via base option.`,
                    });
                  }
                  return;
                }
                baseDirAbs = resolveGlobBaseDir(fileAbs, globOpts.base);
                const baseRel = toPosix(path.relative(SRC_ROOT, baseDirAbs));
                if (baseRel.startsWith("../")) {
                  if (sourceLayer !== "entrypoint") {
                    context.report({
                      node: node.arguments[1] ?? node,
                      message: `import.meta.glob 'base' in layer '${sourceLayer}' resolves outside src/.`,
                    });
                  }
                  return;
                }
              }
              checkDynamicExpr(node, node.arguments[0], "glob", baseDirAbs);
            }
          },
        };
      },
    },
  },
};

export default tseslint.config(
  { ignores: ["dist/", "src-tauri/target/", "tools/"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    files: ["src/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}"],
    plugins: {
      arch: archBoundariesPlugin,
    },
    rules: {
      "arch/layer-boundaries": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}"],
    ignores: ["src/adapters/**", "src/main.ts", "src/settings/main.ts", "src/settings.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [TAURI_PATTERN, LAYER_PATTERNS.adapters, LAYER_PATTERNS.entrypoints],
        },
      ],
    },
  },
  {
    files: ["src/types/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            TAURI_PATTERN,
            LAYER_PATTERNS.adapters,
            LAYER_PATTERNS.ports,
            LAYER_PATTERNS.abilities,
            LAYER_PATTERNS.activities,
            LAYER_PATTERNS.presentation,
            LAYER_PATTERNS.entrypoints,
          ],
        },
      ],
    },
  },
  {
    files: ["src/ports/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            TAURI_PATTERN,
            LAYER_PATTERNS.adapters,
            LAYER_PATTERNS.abilities,
            LAYER_PATTERNS.activities,
            LAYER_PATTERNS.presentation,
            LAYER_PATTERNS.entrypoints,
          ],
        },
      ],
    },
  },
  {
    files: ["src/abilities/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            TAURI_PATTERN,
            LAYER_PATTERNS.adapters,
            LAYER_PATTERNS.activities,
            LAYER_PATTERNS.presentation,
            LAYER_PATTERNS.entrypoints,
          ],
        },
      ],
    },
  },
  {
    files: ["src/activities/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            TAURI_PATTERN,
            LAYER_PATTERNS.adapters,
            LAYER_PATTERNS.presentation,
            LAYER_PATTERNS.entrypoints,
          ],
        },
      ],
    },
  },
  {
    files: ["src/presentation/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [TAURI_PATTERN, LAYER_PATTERNS.adapters, LAYER_PATTERNS.entrypoints],
        },
      ],
    },
  },
  {
    files: ["src/adapters/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            LAYER_PATTERNS.activities,
            LAYER_PATTERNS.presentation,
            LAYER_PATTERNS.entrypoints,
          ],
        },
      ],
    },
  },
);
