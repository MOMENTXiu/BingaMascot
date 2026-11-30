import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const CLIENT_SOURCE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
]);

const CLIENT_RESOLVE_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
];

const JS_TO_TS_EXT_MAP = {
  ".js": [".ts", ".tsx", ".js"],
  ".jsx": [".tsx", ".jsx"],
  ".mjs": [".mts", ".mjs"],
  ".cjs": [".cts", ".cjs"],
};

const CLIENT_LAYERS = new Set([
  "types",
  "ports",
  "abilities",
  "activities",
  "presentation",
  "adapters",
]);

/**
 * Allowed client layer dependency matrix matching app/eslint.config.js.
 * `null` means unrestricted across client layers (used for composition entrypoints).
 */
const CLIENT_ALLOWED_LAYER_TARGETS = {
  types: new Set(["types"]),
  ports: new Set(["types", "ports"]),
  abilities: new Set(["types", "ports", "abilities"]),
  activities: new Set(["types", "ports", "abilities", "activities"]),
  presentation: new Set(["types", "ports", "abilities", "activities", "presentation"]),
  adapters: new Set(["types", "ports", "abilities", "adapters"]),
  entrypoint: null,
  other: null,
};

const CLIENT_ENTRYPOINTS = new Set(["main.ts", "settings/main.ts", "settings.ts"]);
const CLIENT_ENTRYPOINT_STEMS = new Set(["main", "settings/main", "settings"]);

const BACKEND_REQUIRED_LAYERS = ["domain", "providers", "application"];

function toPosix(p) {
  return p.split(path.sep).join("/");
}

function isDirectory(dirPath) {
  try {
    return fs.statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

function isFile(filePath) {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function collectFiles(rootDir, predicate) {
  const results = [];
  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (
        entry.name === "node_modules" ||
        entry.name === "dist" ||
        entry.name === ".git" ||
        entry.name === "target"
      ) {
        continue;
      }
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && predicate(fullPath, entry.name)) {
        results.push(fullPath);
      }
    }
  }
  walk(rootDir);
  return results;
}

function isClientSourceFile(fileName) {
  if (
    fileName.endsWith(".d.ts") ||
    fileName.endsWith(".d.mts") ||
    fileName.endsWith(".d.cts")
  ) {
    return false;
  }
  return CLIENT_SOURCE_EXTENSIONS.has(path.extname(fileName));
}

function isClientEntrypointRelPath(relPosixPath) {
  const normalized = relPosixPath.replace(/\/+$/, "");
  if (CLIENT_ENTRYPOINTS.has(normalized) || CLIENT_ENTRYPOINT_STEMS.has(normalized)) {
    return true;
  }
  const stem = normalized.replace(/\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/, "");
  return CLIENT_ENTRYPOINT_STEMS.has(stem);
}

function classifyClientLayer(relPosixPath) {
  if (isClientEntrypointRelPath(relPosixPath)) {
    return "entrypoint";
  }
  const firstSegment = relPosixPath.split("/")[0];
  if (CLIENT_LAYERS.has(firstSegment)) {
    return firstSegment;
  }
  return "other";
}

function stripSpecifierQueryAndHash(specifier) {
  const idx = specifier.search(/[?#]/);
  return idx === -1 ? specifier : specifier.slice(0, idx);
}

function isTauriPackageSpecifier(specifier) {
  const clean = stripSpecifierQueryAndHash(specifier);
  return clean === "@tauri-apps" || clean.startsWith("@tauri-apps/");
}

function collectExprStringFragments(expr) {
  if (ts.isStringLiteralLike(expr)) {
    return [expr.text];
  }
  if (ts.isTemplateExpression(expr)) {
    return [expr.head.text, ...expr.templateSpans.map((s) => s.literal.text)];
  }
  if (ts.isBinaryExpression(expr) && expr.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    return [
      ...collectExprStringFragments(expr.left),
      ...collectExprStringFragments(expr.right),
    ];
  }
  if (ts.isParenthesizedExpression(expr)) {
    return collectExprStringFragments(expr.expression);
  }
  return [];
}

function extractLeadingStringPrefix(expr) {
  if (ts.isStringLiteralLike(expr)) {
    return expr.text;
  }
  if (ts.isTemplateExpression(expr)) {
    return expr.head.text;
  }
  if (ts.isBinaryExpression(expr) && expr.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    return extractLeadingStringPrefix(expr.left);
  }
  if (ts.isParenthesizedExpression(expr)) {
    return extractLeadingStringPrefix(expr.expression);
  }
  return "";
}

function isImportMetaGlobCall(node) {
  if (!ts.isCallExpression(node)) return false;
  const callee = node.expression;
  if (!ts.isPropertyAccessExpression(callee) || callee.name.text !== "glob") {
    return false;
  }
  return (
    ts.isMetaProperty(callee.expression) &&
    callee.expression.keywordToken === ts.SyntaxKind.ImportKeyword
  );
}

function getScriptKind(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".tsx") return ts.ScriptKind.TSX;
  if (ext === ".jsx") return ts.ScriptKind.JSX;
  if (ext === ".js" || ext === ".mjs" || ext === ".cjs") return ts.ScriptKind.JS;
  return ts.ScriptKind.TS;
}

function getPropertyNameText(propName) {
  if (ts.isIdentifier(propName) || ts.isStringLiteralLike(propName)) {
    return propName.text;
  }
  return null;
}

function inspectGlobOptions(optionsExpr, sourceFile) {
  if (!optionsExpr) {
    return { status: "none", base: null };
  }
  const expr = ts.isParenthesizedExpression(optionsExpr)
    ? optionsExpr.expression
    : optionsExpr;
  if (!ts.isObjectLiteralExpression(expr)) {
    return { status: "unsafe", base: null, raw: expr.getText(sourceFile) };
  }
  for (const prop of expr.properties) {
    if (ts.isSpreadAssignment(prop)) {
      return { status: "unsafe", base: null, raw: prop.getText(sourceFile) };
    }
    if (ts.isPropertyAssignment(prop)) {
      const name = getPropertyNameText(prop.name);
      if (name === "base") {
        const val = ts.isParenthesizedExpression(prop.initializer)
          ? prop.initializer.expression
          : prop.initializer;
        if (ts.isStringLiteralLike(val)) {
          return { status: "static", base: val.text };
        }
        return { status: "unsafe", base: null, raw: prop.getText(sourceFile) };
      }
    } else if (ts.isShorthandPropertyAssignment(prop) && prop.name.text === "base") {
      return { status: "unsafe", base: null, raw: prop.getText(sourceFile) };
    }
  }
  return { status: "none", base: null };
}

/**
 * Extract static imports, re-exports, dynamic `import(...)`, type `import(...)`,
 * and `import.meta.glob(...)` references using the TypeScript Compiler AST.
 */
export function extractTsImports(source, fileName = "module.ts") {
  const sourceFile = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    getScriptKind(fileName),
  );
  const references = [];

  function lineOf(node) {
    return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
  }

  function pushDynamicExpr(expr, line, kind, globOptions = null) {
    if (ts.isParenthesizedExpression(expr)) {
      pushDynamicExpr(expr.expression, line, kind, globOptions);
      return;
    }
    if (ts.isArrayLiteralExpression(expr)) {
      for (const el of expr.elements) {
        if (ts.isSpreadElement(el)) {
          references.push({
            kind,
            dynamic: true,
            prefix: "",
            fragments: [],
            globOptions,
            raw: el.getText(sourceFile),
            line,
          });
        } else {
          pushDynamicExpr(el, line, kind, globOptions);
        }
      }
      return;
    }
    if (ts.isStringLiteralLike(expr)) {
      references.push({
        kind,
        dynamic: false,
        specifier: expr.text,
        globOptions,
        line,
      });
      return;
    }
    const prefix = extractLeadingStringPrefix(expr);
    const fragments = collectExprStringFragments(expr);
    references.push({
      kind,
      dynamic: true,
      prefix,
      fragments,
      globOptions,
      raw: expr.getText(sourceFile),
      line,
    });
  }

  function visit(node) {
    if (ts.isImportDeclaration(node)) {
      if (ts.isStringLiteralLike(node.moduleSpecifier)) {
        references.push({
          kind: "static",
          dynamic: false,
          specifier: node.moduleSpecifier.text,
          line: lineOf(node),
        });
      }
      return;
    }

    if (ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
        references.push({
          kind: "re-export",
          dynamic: false,
          specifier: node.moduleSpecifier.text,
          line: lineOf(node),
        });
      }
      return;
    }

    if (ts.isImportEqualsDeclaration(node)) {
      if (
        ts.isExternalModuleReference(node.moduleReference) &&
        ts.isStringLiteralLike(node.moduleReference.expression)
      ) {
        references.push({
          kind: "static",
          dynamic: false,
          specifier: node.moduleReference.expression.text,
          line: lineOf(node),
        });
      }
      return;
    }

    if (ts.isImportTypeNode(node)) {
      const line = lineOf(node);
      if (ts.isLiteralTypeNode(node.argument) && ts.isStringLiteralLike(node.argument.literal)) {
        references.push({
          kind: "type-import",
          dynamic: false,
          specifier: node.argument.literal.text,
          line,
        });
      } else {
        references.push({
          kind: "type-import",
          dynamic: true,
          prefix: "",
          fragments: [],
          raw: node.argument.getText(sourceFile),
          line,
        });
      }
    }

    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const line = lineOf(node);
      const firstArg = node.arguments[0];
      if (firstArg) {
        pushDynamicExpr(firstArg, line, "dynamic");
      } else {
        references.push({
          kind: "dynamic",
          dynamic: true,
          prefix: "",
          fragments: [],
          raw: node.getText(sourceFile),
          line,
        });
      }
    } else if (isImportMetaGlobCall(node)) {
      const line = lineOf(node);
      const firstArg = node.arguments[0];
      const globOptions = inspectGlobOptions(node.arguments[1], sourceFile);
      if (firstArg) {
        pushDynamicExpr(firstArg, line, "glob", globOptions);
      } else {
        references.push({
          kind: "glob",
          dynamic: true,
          prefix: "",
          fragments: [],
          globOptions,
          raw: node.getText(sourceFile),
          line,
        });
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return references;
}

function resolveClientImport(fromFile, rawSpecifier, srcRoot) {
  const specifier = stripSpecifierQueryAndHash(rawSpecifier);
  let candidateBase = null;
  if (
    specifier.startsWith("./") ||
    specifier.startsWith("../") ||
    specifier === "." ||
    specifier === ".."
  ) {
    candidateBase = path.resolve(path.dirname(fromFile), specifier);
  } else if (specifier.startsWith("@/")) {
    candidateBase = path.resolve(srcRoot, specifier.slice(2));
  } else if (specifier.startsWith("/src/")) {
    candidateBase = path.resolve(srcRoot, specifier.slice("/src/".length));
  } else {
    return { resolvedFile: null, inferredRelPath: null };
  }

  const relFromRoot = toPosix(path.relative(srcRoot, candidateBase));
  const inferredRelPath = relFromRoot.startsWith("../") ? null : relFromRoot;

  if (isFile(candidateBase)) {
    return { resolvedFile: candidateBase, inferredRelPath };
  }

  const ext = path.extname(candidateBase);
  if (ext && JS_TO_TS_EXT_MAP[ext]) {
    const stem = candidateBase.slice(0, -ext.length);
    for (const replacement of JS_TO_TS_EXT_MAP[ext]) {
      if (isFile(stem + replacement)) {
        return { resolvedFile: stem + replacement, inferredRelPath };
      }
    }
  }

  for (const tryExt of CLIENT_RESOLVE_EXTENSIONS) {
    if (isFile(candidateBase + tryExt)) {
      return { resolvedFile: candidateBase + tryExt, inferredRelPath };
    }
  }

  for (const tryExt of CLIENT_RESOLVE_EXTENSIONS) {
    const indexCandidate = path.join(candidateBase, `index${tryExt}`);
    if (isFile(indexCandidate)) {
      return { resolvedFile: indexCandidate, inferredRelPath };
    }
  }

  return { resolvedFile: null, inferredRelPath };
}

function resolveGlobBaseDir(fromFile, baseStr, srcRoot) {
  const cleanBase = stripSpecifierQueryAndHash(baseStr);
  if (
    cleanBase.startsWith("./") ||
    cleanBase.startsWith("../") ||
    cleanBase === "." ||
    cleanBase === ".."
  ) {
    return path.resolve(path.dirname(fromFile), cleanBase);
  }
  if (cleanBase.startsWith("@/")) {
    return path.resolve(srcRoot, cleanBase.slice(2));
  }
  if (cleanBase.startsWith("/src/")) {
    return path.resolve(srcRoot, cleanBase.slice("/src/".length));
  }
  if (cleanBase === "/src") {
    return srcRoot;
  }
  return path.resolve(path.dirname(fromFile), cleanBase);
}

function inferPrefixRelPath(fromFile, prefix, srcRoot, baseDirAbs = null) {
  const cleaned = stripSpecifierQueryAndHash(prefix.replace(/^!+/, ""));
  const wildcardIdx = cleaned.search(/[*?[{]/);
  const staticPart = wildcardIdx === -1 ? cleaned : cleaned.slice(0, wildcardIdx);

  let targetAbs = null;
  if (
    staticPart.startsWith("./") ||
    staticPart.startsWith("../") ||
    staticPart === "." ||
    staticPart === ".."
  ) {
    targetAbs = path.resolve(baseDirAbs ?? path.dirname(fromFile), staticPart);
  } else if (staticPart.startsWith("@/")) {
    targetAbs = path.resolve(srcRoot, staticPart.slice(2));
  } else if (staticPart.startsWith("/src/")) {
    targetAbs = path.resolve(srcRoot, staticPart.slice("/src/".length));
  } else if (staticPart === "/src") {
    targetAbs = srcRoot;
  } else if (baseDirAbs) {
    targetAbs = path.resolve(baseDirAbs, staticPart || ".");
  } else {
    return { relPath: null, hasWildcard: wildcardIdx !== -1 };
  }

  const rel = toPosix(path.relative(srcRoot, targetAbs));
  return {
    relPath: rel.startsWith("../") ? null : rel,
    hasWildcard: wildcardIdx !== -1,
  };
}

function findCycles(graph) {
  const state = new Map(); // 0/undefined = unvisited, 1 = visiting, 2 = visited
  const stack = [];
  const seenKeys = new Set();
  const cycles = [];

  const nodes = Array.from(graph.keys()).sort();

  function dfs(node) {
    state.set(node, 1);
    stack.push(node);

    const neighbors = Array.from(graph.get(node) ?? []).sort();
    for (const next of neighbors) {
      const nextState = state.get(next) ?? 0;
      if (nextState === 1) {
        const idx = stack.indexOf(next);
        const rawCycle = stack.slice(idx);
        let minIdx = 0;
        for (let i = 1; i < rawCycle.length; i += 1) {
          if (rawCycle[i].localeCompare(rawCycle[minIdx]) < 0) {
            minIdx = i;
          }
        }
        const canonical = [...rawCycle.slice(minIdx), ...rawCycle.slice(0, minIdx)];
        const key = canonical.join(" -> ");
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          cycles.push([...canonical, canonical[0]]);
        }
      } else if (nextState === 0 && graph.has(next)) {
        dfs(next);
      }
    }

    stack.pop();
    state.set(node, 2);
  }

  for (const node of nodes) {
    if ((state.get(node) ?? 0) === 0) {
      dfs(node);
    }
  }

  return cycles;
}

function validateClientTargetLayer({
  sourceLayer,
  relPath,
  line,
  kind,
  specifierDisplay,
  targetRelPath,
  violations,
}) {
  const targetLayer = classifyClientLayer(targetRelPath);

  if (targetLayer === "entrypoint") {
    if (sourceLayer !== "entrypoint") {
      violations.push({
        scope: "client",
        ruleId: "CLIENT_FORBIDDEN_ENTRYPOINT_IMPORT",
        file: `${relPath}:${line}`,
        target: `${specifierDisplay} -> ${targetRelPath}`,
        reason: `Layer '${sourceLayer}' (${kind}) must not reverse-import composition entrypoint '${targetRelPath}'.`,
        remediation: "Keep entrypoints (main.ts, settings/main.ts, settings.ts) as top-level composition roots only.",
      });
    }
    return;
  }

  if (targetLayer === "other") {
    return;
  }

  if (sourceLayer === "other") {
    if (targetLayer === "adapters") {
      violations.push({
        scope: "client",
        ruleId: "CLIENT_FORBIDDEN_LAYER_IMPORT",
        file: `${relPath}:${line}`,
        target: `${specifierDisplay} -> ${targetRelPath}`,
        reason: `Non-adapter module must not import from 'adapters/' (${kind}).`,
        remediation:
          "Depend on a port interface in src/ports/** and assemble concrete adapters in src/main.ts or src/settings/main.ts.",
      });
    }
    return;
  }

  const allowedTargets = CLIENT_ALLOWED_LAYER_TARGETS[sourceLayer];
  if (allowedTargets && !allowedTargets.has(targetLayer)) {
    violations.push({
      scope: "client",
      ruleId: "CLIENT_FORBIDDEN_LAYER_IMPORT",
      file: `${relPath}:${line}`,
      target: `${specifierDisplay} -> ${targetRelPath}`,
      reason: `Layer '${sourceLayer}' is forbidden from importing layer '${targetLayer}' (${kind}).`,
      remediation: `Allowed targets for '${sourceLayer}': [${Array.from(allowedTargets).join(", ")}].`,
    });
  }
}

/**
 * Check client 4-layer architecture boundaries and circular dependencies.
 */
export function checkClientArchitecture(srcRoot) {
  const resolvedRoot = path.resolve(srcRoot);
  const violations = [];
  const layerCounts = {
    types: 0,
    ports: 0,
    abilities: 0,
    activities: 0,
    presentation: 0,
    adapters: 0,
    entrypoint: 0,
    other: 0,
  };

  if (!isDirectory(resolvedRoot)) {
    violations.push({
      scope: "client",
      ruleId: "CLIENT_MISSING_ROOT",
      file: toPosix(resolvedRoot),
      target: resolvedRoot,
      reason: "Client source root directory does not exist.",
      remediation: "Provide a valid client src/ directory containing TypeScript/JavaScript sources.",
    });
    return {
      ok: false,
      scope: "client",
      root: resolvedRoot,
      scannedFiles: 0,
      layerCounts,
      violations,
    };
  }

  const files = collectFiles(resolvedRoot, (_, name) => isClientSourceFile(name));
  if (files.length === 0) {
    violations.push({
      scope: "client",
      ruleId: "CLIENT_ZERO_FILES",
      file: toPosix(resolvedRoot),
      target: "0 files",
      reason:
        "Client source directory contains 0 TypeScript/JavaScript source files (anti-false-green guard).",
      remediation: "Ensure client source files exist under src/ before running architecture checks.",
    });
    return {
      ok: false,
      scope: "client",
      root: resolvedRoot,
      scannedFiles: 0,
      layerCounts,
      violations,
    };
  }

  const graph = new Map();

  for (const filePath of files) {
    const relPath = toPosix(path.relative(resolvedRoot, filePath));
    const sourceLayer = classifyClientLayer(relPath);
    layerCounts[sourceLayer] += 1;
    if (!graph.has(relPath)) {
      graph.set(relPath, new Set());
    }

    const source = fs.readFileSync(filePath, "utf8");
    const refs = extractTsImports(source, relPath);

    for (const ref of refs) {
      if (!ref.dynamic) {
        const specifier = ref.specifier;

        if (ref.kind === "glob") {
          const globOpts = ref.globOptions;
          let baseDirAbs = null;

          if (globOpts?.status === "unsafe") {
            if (sourceLayer !== "entrypoint") {
              violations.push({
                scope: "client",
                ruleId: "CLIENT_UNSAFE_DYNAMIC_IMPORT",
                file: `${relPath}:${ref.line}`,
                target: `import.meta.glob(${JSON.stringify(specifier)}, ${globOpts.raw})`,
                reason: "import.meta.glob options contain non-static base or spread options that cannot be statically verified.",
                remediation: "Use a static string literal for `base` or keep import.meta.glob inside allowed layers.",
              });
            }
            continue;
          }

          if (globOpts?.status === "static" && globOpts.base !== null) {
            if (isTauriPackageSpecifier(globOpts.base)) {
              if (sourceLayer !== "adapters" && sourceLayer !== "entrypoint") {
                violations.push({
                  scope: "client",
                  ruleId: "CLIENT_FORBIDDEN_TAURI_IMPORT",
                  file: `${relPath}:${ref.line}`,
                  target: `import.meta.glob(${JSON.stringify(specifier)}, { base: ${JSON.stringify(globOpts.base)} })`,
                  reason: `Layer '${sourceLayer}' must not glob '@tauri-apps/*' via base option.`,
                  remediation: "Move Tauri SDK usage into src/adapters/** or composition entrypoints.",
                });
              }
              continue;
            }
            baseDirAbs = resolveGlobBaseDir(filePath, globOpts.base, resolvedRoot);
            const baseRel = toPosix(path.relative(resolvedRoot, baseDirAbs));
            if (baseRel.startsWith("../")) {
              if (sourceLayer !== "entrypoint") {
                violations.push({
                  scope: "client",
                  ruleId: "CLIENT_UNSAFE_DYNAMIC_IMPORT",
                  file: `${relPath}:${ref.line}`,
                  target: `import.meta.glob(${JSON.stringify(specifier)}, { base: ${JSON.stringify(globOpts.base)} })`,
                  reason: "import.meta.glob `base` resolves outside src/ root.",
                  remediation: "Keep import.meta.glob `base` scoped within allowed src/ layers.",
                });
              }
              continue;
            }
          }

          const rawPattern = stripSpecifierQueryAndHash(specifier.replace(/^!+/, ""));
          if (isTauriPackageSpecifier(rawPattern)) {
            if (sourceLayer !== "adapters" && sourceLayer !== "entrypoint") {
              violations.push({
                scope: "client",
                ruleId: "CLIENT_FORBIDDEN_TAURI_IMPORT",
                file: `${relPath}:${ref.line}`,
                target: `import.meta.glob(${JSON.stringify(specifier)})`,
                reason: `Layer '${sourceLayer}' must not glob '@tauri-apps/*'.`,
                remediation: "Move Tauri SDK usage into src/adapters/** or composition entrypoints.",
              });
            }
            continue;
          }

          const { relPath: targetPrefixRel, hasWildcard } = inferPrefixRelPath(
            filePath,
            specifier,
            resolvedRoot,
            baseDirAbs,
          );
          if (targetPrefixRel === null) {
            if (sourceLayer !== "entrypoint") {
              violations.push({
                scope: "client",
                ruleId: "CLIENT_UNSAFE_DYNAMIC_IMPORT",
                file: `${relPath}:${ref.line}`,
                target: `import.meta.glob(${JSON.stringify(specifier)})`,
                reason: "Glob pattern outside src/ root cannot be statically proven safe.",
                remediation: "Keep import.meta.glob scoped to an allowed layer directory.",
              });
            }
            continue;
          }

          if (targetPrefixRel === "" && hasWildcard) {
            if (sourceLayer !== "entrypoint") {
              violations.push({
                scope: "client",
                ruleId: "CLIENT_FORBIDDEN_LAYER_IMPORT",
                file: `${relPath}:${ref.line}`,
                target: `import.meta.glob(${JSON.stringify(specifier)})`,
                reason: `Layer '${sourceLayer}' cannot use root-level import.meta.glob that may match restricted layers or entrypoints.`,
                remediation: "Scope glob patterns to explicit allowed subdirectories.",
              });
            }
            continue;
          }

          validateClientTargetLayer({
            sourceLayer,
            relPath,
            line: ref.line,
            kind: "glob",
            specifierDisplay: globOpts?.base
              ? `import.meta.glob(${JSON.stringify(specifier)}, { base: ${JSON.stringify(globOpts.base)} })`
              : `import.meta.glob(${JSON.stringify(specifier)})`,
            targetRelPath: targetPrefixRel,
            violations,
          });
          continue;
        }

        if (isTauriPackageSpecifier(specifier)) {
          if (sourceLayer !== "adapters" && sourceLayer !== "entrypoint") {
            violations.push({
              scope: "client",
              ruleId: "CLIENT_FORBIDDEN_TAURI_IMPORT",
              file: `${relPath}:${ref.line}`,
              target: specifier,
              reason: `Layer '${sourceLayer}' (${ref.kind} import) must not depend directly on '@tauri-apps/*'.`,
              remediation:
                "Move Tauri SDK usage into src/adapters/** behind a src/ports/** interface, or wire it in src/main.ts / src/settings/main.ts.",
            });
          }
          continue;
        }

        const { resolvedFile, inferredRelPath } = resolveClientImport(
          filePath,
          specifier,
          resolvedRoot,
        );

        let targetRelPath = null;
        if (resolvedFile) {
          const rel = toPosix(path.relative(resolvedRoot, resolvedFile));
          if (!rel.startsWith("../")) {
            targetRelPath = rel;
            graph.get(relPath).add(targetRelPath);
          }
        } else if (inferredRelPath) {
          targetRelPath = inferredRelPath;
        }

        if (!targetRelPath) continue;

        validateClientTargetLayer({
          sourceLayer,
          relPath,
          line: ref.line,
          kind: `${ref.kind} import`,
          specifierDisplay: specifier,
          targetRelPath,
          violations,
        });
        continue;
      }

      // Dynamic / interpolated import(...) or import.meta.glob(...)
      const { prefix, fragments, raw, line, kind, globOptions } = ref;
      if (kind === "glob" && globOptions?.status === "unsafe" && sourceLayer !== "entrypoint") {
        violations.push({
          scope: "client",
          ruleId: "CLIENT_UNSAFE_DYNAMIC_IMPORT",
          file: `${relPath}:${line}`,
          target: raw,
          reason: "import.meta.glob options contain non-static base or spread options.",
          remediation: "Use static string literals for import.meta.glob patterns and base.",
        });
        continue;
      }
      if (kind === "glob" && globOptions?.status === "static" && globOptions.base !== null) {
        if (isTauriPackageSpecifier(globOptions.base)) {
          if (sourceLayer !== "adapters" && sourceLayer !== "entrypoint") {
            violations.push({
              scope: "client",
              ruleId: "CLIENT_FORBIDDEN_TAURI_IMPORT",
              file: `${relPath}:${line}`,
              target: raw,
              reason: `Layer '${sourceLayer}' must not glob '@tauri-apps/*' via base option.`,
              remediation: "Move Tauri SDK usage into src/adapters/** or composition entrypoints.",
            });
          }
          continue;
        }
        const baseDirAbs = resolveGlobBaseDir(filePath, globOptions.base, resolvedRoot);
        const baseRel = toPosix(path.relative(resolvedRoot, baseDirAbs));
        if (!baseRel.startsWith("../") && baseRel !== "") {
          const prevCount = violations.length;
          validateClientTargetLayer({
            sourceLayer,
            relPath,
            line,
            kind: "dynamic glob",
            specifierDisplay: `${raw} (base: ${globOptions.base})`,
            targetRelPath: baseRel,
            violations,
          });
          if (violations.length > prevCount) {
            continue;
          }
        }
      }
      const joinedFragments = fragments.join("");
      const mentionsTauri =
        isTauriPackageSpecifier(prefix) ||
        fragments.some((f) => f.includes("@tauri-apps")) ||
        joinedFragments.includes("@tauri-apps");

      if (mentionsTauri) {
        if (sourceLayer !== "adapters" && sourceLayer !== "entrypoint") {
          violations.push({
            scope: "client",
            ruleId: "CLIENT_FORBIDDEN_TAURI_IMPORT",
            file: `${relPath}:${line}`,
            target: raw,
            reason: `Layer '${sourceLayer}' (${kind}) must not dynamically import '@tauri-apps/*'.`,
            remediation:
              "Move Tauri SDK usage into src/adapters/** behind a src/ports/** interface.",
          });
        }
        continue;
      }

      const { relPath: prefixRel } = inferPrefixRelPath(filePath, prefix, resolvedRoot);
      if (prefixRel !== null && prefixRel !== "") {
        const prevCount = violations.length;
        validateClientTargetLayer({
          sourceLayer,
          relPath,
          line,
          kind: `dynamic ${kind}`,
          specifierDisplay: raw,
          targetRelPath: prefixRel,
          violations,
        });
        if (violations.length > prevCount) {
          continue;
        }
      }

      // Disallow unverified non-literal dynamic imports outside composition entrypoints
      if (sourceLayer !== "entrypoint") {
        // Allow dynamic template inside the exact same non-restricted layer only when prefix resolves inside sourceLayer
        const prefixTargetLayer = prefixRel ? classifyClientLayer(prefixRel) : "other";
        const staysWithinSafeSubtree =
          prefixRel !== null &&
          prefixRel !== "" &&
          prefixTargetLayer === sourceLayer &&
          !isClientEntrypointRelPath(prefixRel);

        if (!staysWithinSafeSubtree) {
          violations.push({
            scope: "client",
            ruleId: "CLIENT_UNSAFE_DYNAMIC_IMPORT",
            file: `${relPath}:${line}`,
            target: raw,
            reason: `Non-literal ${kind} expression '${raw}' in layer '${sourceLayer}' cannot be statically verified against layer boundaries.`,
            remediation:
              "Use static string-literal imports within allowed layers, or wire dynamic loading inside src/main.ts / src/settings/main.ts.",
          });
        }
      }
    }
  }

  for (const cycle of findCycles(graph)) {
    violations.push({
      scope: "client",
      ruleId: "CLIENT_CIRCULAR_DEPENDENCY",
      file: cycle[0],
      target: cycle.join(" -> "),
      reason: `Circular module dependency detected: ${cycle.join(" -> ")}.`,
      remediation:
        "Break the cycle by extracting shared contracts into src/types/** or src/ports/**, or moving orchestration upward.",
    });
  }

  return {
    ok: violations.length === 0,
    scope: "client",
    root: resolvedRoot,
    scannedFiles: files.length,
    layerCounts,
    violations,
  };
}

/**
 * Strip Rust comments (including nested block comments) and string literal contents
 * while preserving newlines and `#[cfg(test)]` attributes.
 */
function stripRustCommentsAndStrings(source) {
  const out = [];
  const len = source.length;
  let i = 0;

  while (i < len) {
    const ch = source[i];

    // Line comment
    if (ch === "/" && source[i + 1] === "/") {
      out.push("  ");
      i += 2;
      while (i < len && source[i] !== "\n") {
        out.push(" ");
        i += 1;
      }
      continue;
    }

    // Nested block comment
    if (ch === "/" && source[i + 1] === "*") {
      let depth = 1;
      out.push("  ");
      i += 2;
      while (i < len && depth > 0) {
        if (source[i] === "/" && source[i + 1] === "*") {
          depth += 1;
          out.push("  ");
          i += 2;
        } else if (source[i] === "*" && source[i + 1] === "/") {
          depth -= 1;
          out.push("  ");
          i += 2;
        } else {
          out.push(source[i] === "\n" ? "\n" : " ");
          i += 1;
        }
      }
      continue;
    }

    // Raw string literals: r"...", r#"..."#, br#"..."#, cr#"..."#
    const prevCh = i > 0 ? source[i - 1] : "";
    const isRawPrefix =
      !/[A-Za-z0-9_]/.test(prevCh) &&
      ((ch === "r" && (source[i + 1] === '"' || source[i + 1] === "#")) ||
        ((ch === "b" || ch === "c") &&
          source[i + 1] === "r" &&
          (source[i + 2] === '"' || source[i + 2] === "#")));

    if (isRawPrefix) {
      let cursor = ch === "r" ? i + 1 : i + 2;
      let hashes = 0;
      while (cursor < len && source[cursor] === "#") {
        hashes += 1;
        cursor += 1;
      }
      if (source[cursor] === '"') {
        const endMarker = '"' + "#".repeat(hashes);
        out.push('""');
        cursor += 1;
        while (cursor < len) {
          if (source.startsWith(endMarker, cursor)) {
            cursor += endMarker.length;
            break;
          }
          if (source[cursor] === "\n") out.push("\n");
          cursor += 1;
        }
        i = cursor;
        continue;
      }
    }

    // Char or byte char literal ('a', '\n', '\"', b'x') vs lifetime ('a)
    if (ch === "'") {
      if (source[i + 1] === "\\") {
        let j = i + 2;
        while (j < len && j < i + 8 && source[j] !== "\n") {
          if (source[j] === "'") {
            out.push("' '");
            i = j + 1;
            j = -1;
            break;
          }
          j += 1;
        }
        if (j === -1) continue;
      } else if (i + 2 < len && source[i + 1] !== "\n" && source[i + 2] === "'") {
        out.push("' '");
        i += 3;
        continue;
      }
      out.push(ch);
      i += 1;
      continue;
    }

    // Normal string literal "..."
    if (ch === '"') {
      out.push('""');
      i += 1;
      while (i < len) {
        const c = source[i];
        if (c === "\\") {
          if (i + 1 < len) {
            if (source[i + 1] === "\n") out.push("\n");
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        if (c === '"') {
          i += 1;
          break;
        }
        if (c === "\n") out.push("\n");
        i += 1;
      }
      continue;
    }

    out.push(ch);
    i += 1;
  }

  return out.join("");
}

/**
 * Exempt exact `#[cfg(test)]` items (modules/functions/statements) without
 * masking subsequent production code outside their `{ ... }` or `;` span.
 */
function stripRustCfgTestBlocks(code) {
  const chars = code.split("");
  const cfgTestRegex = /#\s*\[\s*cfg\s*\(\s*test\s*\)\s*\]/g;
  let match;

  while ((match = cfgTestRegex.exec(code)) !== null) {
    const startIdx = match.index;
    let cursor = startIdx + match[0].length;
    const len = chars.length;

    // Skip whitespace and stacked attributes #[...]
    while (cursor < len) {
      while (cursor < len && /\s/.test(chars[cursor])) {
        cursor += 1;
      }
      if (chars[cursor] === "#" && chars[cursor + 1] === "[") {
        let bracketDepth = 1;
        cursor += 2;
        while (cursor < len && bracketDepth > 0) {
          if (chars[cursor] === "[") bracketDepth += 1;
          else if (chars[cursor] === "]") bracketDepth -= 1;
          cursor += 1;
        }
        continue;
      }
      break;
    }

    // Scan until item's `;` or matching `{ ... }`
    let braceDepth = 0;
    let enteredBrace = false;
    while (cursor < len) {
      const c = chars[cursor];
      if (!enteredBrace && c === ";") {
        cursor += 1;
        break;
      }
      if (c === "{") {
        enteredBrace = true;
        braceDepth += 1;
      } else if (c === "}" && enteredBrace) {
        braceDepth -= 1;
        if (braceDepth === 0) {
          cursor += 1;
          break;
        }
      }
      cursor += 1;
    }

    for (let k = startIdx; k < cursor; k += 1) {
      if (chars[k] !== "\n") {
        chars[k] = " ";
      }
    }
    cfgTestRegex.lastIndex = cursor;
  }

  return chars.join("");
}

function expandRustUseTree(tree) {
  const cleaned = tree.replace(/\s+/g, " ").replace(/\s*::\s*/g, "::").trim();
  if (!cleaned) return [];

  function splitTopLevelCommas(str) {
    const parts = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < str.length; i += 1) {
      if (str[i] === "{") depth += 1;
      else if (str[i] === "}") depth = Math.max(0, depth - 1);
      else if (str[i] === "," && depth === 0) {
        parts.push(str.slice(start, i).trim());
        start = i + 1;
      }
    }
    parts.push(str.slice(start).trim());
    return parts.filter(Boolean);
  }

  function expand(node) {
    const braceStart = node.indexOf("{");
    if (braceStart === -1) {
      const noAlias = node.split(/\s+as\s+/)[0].trim();
      return noAlias ? [noAlias] : [];
    }

    let depth = 0;
    let braceEnd = -1;
    for (let i = braceStart; i < node.length; i += 1) {
      if (node[i] === "{") depth += 1;
      else if (node[i] === "}") {
        depth -= 1;
        if (depth === 0) {
          braceEnd = i;
          break;
        }
      }
    }
    if (braceEnd === -1) return [node];

    const prefix = node.slice(0, braceStart).replace(/::\s*$/, "").trim();
    const inner = node.slice(braceStart + 1, braceEnd);
    const items = splitTopLevelCommas(inner);
    const expanded = [];

    for (const item of items) {
      for (const sub of expand(item)) {
        if (sub === "self") {
          if (prefix) expanded.push(prefix);
        } else if (prefix) {
          expanded.push(`${prefix}::${sub}`);
        } else {
          expanded.push(sub);
        }
      }
    }
    return expanded;
  }

  return expand(cleaned);
}

function makeForbiddenRustLayerRule(forbiddenLayers, scopeDesc) {
  const layerGroup = forbiddenLayers.join("|");
  const useLayerRegex = new RegExp(`^(::)?(crate::|super::|self::)*(${layerGroup})(::|$)`);
  const modLayerSet = new Set(forbiddenLayers);
  const inlinePatterns = forbiddenLayers.map(
    (layer) =>
      new RegExp(
        `(?<![A-Za-z0-9_:])(?:(?:crate::|self::|(?:super::)+)${layer}(?:\\b|::)|${layer}::)`,
      ),
  );

  return {
    id:
      forbiddenLayers.includes("adapters") || forbiddenLayers.includes("entrypoints")
        ? "BACKEND_FORBIDDEN_LAYER_DEPENDENCY"
        : "BACKEND_DOMAIN_FORBIDDEN_LAYER",
    label: forbiddenLayers.map((l) => `crate::${l}`).join(" / "),
    matchUsePath: (p) => useLayerRegex.test(p),
    matchModName: (m) => modLayerSet.has(m),
    inlinePatterns,
    reason: `${scopeDesc} must not depend on [${forbiddenLayers.join(", ")}].`,
    remediation: `Respect the 5-layer backend dependency direction; keep ${scopeDesc} decoupled from [${forbiddenLayers.join(", ")}].`,
  };
}

const BACKEND_CORE_PLATFORM_RULES = [
  {
    id: "BACKEND_FORBIDDEN_TAURI",
    label: "tauri:: / tauri_plugin_*",
    matchUsePath: (p) =>
      p === "tauri" ||
      p.startsWith("tauri::") ||
      p === "::tauri" ||
      p.startsWith("::tauri::") ||
      /^(:?:)?tauri_plugin_[A-Za-z0-9_]+(::|$)/.test(p),
    inlinePatterns: [/(?<![A-Za-z0-9_:])(?:::)?tauri::/, /\btauri_plugin_[A-Za-z0-9_]+\b/],
    reason:
      "Backend core layers (domain/providers/application) must not depend on Tauri runtime or plugins.",
    remediation:
      "Keep Tauri types/plugins inside adapters/ and entrypoints/, exposed via providers/ traits.",
  },
  {
    id: "BACKEND_FORBIDDEN_OS_SDK",
    label: "core_graphics / core_foundation / windows::",
    matchUsePath: (p) => /^(::)?(core_graphics|core_foundation|windows)(::|$)/.test(p),
    inlinePatterns: [
      /(?<![A-Za-z0-9_:])(?:::)?core_graphics(?:\b|::)/,
      /(?<![A-Za-z0-9_:])(?:::)?core_foundation(?:\b|::)/,
      /(?<![A-Za-z0-9_:])(?:::)?windows::/,
    ],
    reason:
      "Backend core layers must remain OS-SDK agnostic (no core_graphics/core_foundation/windows).",
    remediation: "Move platform-specific OS bindings into adapters/ behind a providers/ trait.",
  },
  {
    id: "BACKEND_FORBIDDEN_STD_FS",
    label: "std::fs",
    matchUsePath: (p) => /^(::)?std::fs(::|$)/.test(p),
    inlinePatterns: [/(?<![A-Za-z0-9_:])(?:::)?std::fs(?:\b|::)/],
    reason: "Backend core layers must not perform direct filesystem I/O via std::fs.",
    remediation: "Abstract persistence behind a providers/ trait implemented in adapters/.",
  },
  {
    id: "BACKEND_FORBIDDEN_OS_CFG",
    label: "#[cfg(...)] / #![cfg(...)] / cfg!(...)",
    matchUsePath: () => false,
    inlinePatterns: [],
    globalPatterns: [
      /#\s*!?\s*\[\s*cfg(?:_attr)?\s*\((?:[^()]*|\((?:[^()]*|\((?:[^()]*|\([^()]*\))*\))*\))*\)/g,
      /\bcfg!\s*\((?:[^()]*|\((?:[^()]*|\((?:[^()]*|\([^()]*\))*\))*\))*\)/g,
    ],
    filterMatch: (text) =>
      /\b(?:target_os|target_family|windows|macos|unix|linux|android|ios|freebsd|netbsd|openbsd|dragonfly|solaris|illumos|emscripten|redox|fuchsia|vxworks)\b/.test(
        text,
      ),
    reason:
      "Backend core layers (domain/providers/application) must contain zero OS/platform conditional compilation or runtime OS branching.",
    remediation:
      "Move OS/platform-specific #[cfg(...)] / #![cfg(...)] / cfg!(...) branches into adapters/ and composition.rs.",
  },
];

const BACKEND_RULES_BY_LAYER = {
  domain: [
    ...BACKEND_CORE_PLATFORM_RULES,
    {
      id: "BACKEND_FORBIDDEN_ADAPTERS_OR_ENTRYPOINTS",
      label: "crate::adapters / crate::entrypoints / crate::composition",
      matchUsePath: (p) =>
        /^(::)?(crate::|super::|self::)*(adapters|entrypoints|composition)(::|$)/.test(p),
      matchModName: (m) => m === "adapters" || m === "entrypoints" || m === "composition",
      inlinePatterns: [
        /(?<![A-Za-z0-9_:])(?:(?:crate::|self::|(?:super::)+)adapters(?:\b|::)|adapters::)/,
        /(?<![A-Za-z0-9_:])(?:(?:crate::|self::|(?:super::)+)entrypoints(?:\b|::)|entrypoints::)/,
        /(?<![A-Za-z0-9_:])(?:(?:crate::|self::|(?:super::)+)composition(?:\b|::)|composition::)/,
      ],
      reason: "Domain layer must never depend on adapters, entrypoints, or composition.",
      remediation: "Keep domain/ completely pure and self-contained.",
    },
    makeForbiddenRustLayerRule(["providers", "application"], "Domain layer"),
  ],
  providers: [
    ...BACKEND_CORE_PLATFORM_RULES,
    makeForbiddenRustLayerRule(
      ["application", "adapters", "composition", "entrypoints"],
      "Providers layer",
    ),
  ],
  application: [
    ...BACKEND_CORE_PLATFORM_RULES,
    {
      id: "BACKEND_FORBIDDEN_ADAPTERS_OR_ENTRYPOINTS",
      label: "crate::adapters / crate::entrypoints / crate::composition",
      matchUsePath: (p) =>
        /^(::)?(crate::|super::|self::)*(adapters|entrypoints|composition)(::|$)/.test(p),
      matchModName: (m) => m === "adapters" || m === "entrypoints" || m === "composition",
      inlinePatterns: [
        /(?<![A-Za-z0-9_:])(?:(?:crate::|self::|(?:super::)+)adapters(?:\b|::)|adapters::)/,
        /(?<![A-Za-z0-9_:])(?:(?:crate::|self::|(?:super::)+)entrypoints(?:\b|::)|entrypoints::)/,
        /(?<![A-Za-z0-9_:])(?:(?:crate::|self::|(?:super::)+)composition(?:\b|::)|composition::)/,
      ],
      reason:
        "Application layer must never depend on adapters, entrypoints, or composition.",
      remediation: "Depend only on domain/ and providers/ contracts; inject adapters from composition.rs.",
    },
  ],
  adapters: [
    makeForbiddenRustLayerRule(
      ["application", "composition", "entrypoints"],
      "Adapters layer",
    ),
  ],
  entrypoints: [
    makeForbiddenRustLayerRule(["adapters"], "Entrypoints layer"),
  ],
  composition: [],
};

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (text[i] === "\n") line += 1;
  }
  return line;
}

function collapseRustPathWhitespaceWithLines(code) {
  let collapsed = "";
  const lineMap = [];
  let line = 1;
  let i = 0;
  const len = code.length;

  while (i < len) {
    if (/\s/.test(code[i])) {
      let j = i;
      let startLine = line;
      while (j < len && /\s/.test(code[j])) {
        if (code[j] === "\n") line += 1;
        j += 1;
      }
      if (code[j] === ":" && code[j + 1] === ":") {
        let k = j + 2;
        while (k < len && /\s/.test(code[k])) {
          if (code[k] === "\n") line += 1;
          k += 1;
        }
        collapsed += "::";
        lineMap.push(startLine, startLine);
        i = k;
        continue;
      }
      for (let m = i; m < j; m += 1) {
        collapsed += code[m];
        lineMap.push(startLine);
        if (code[m] === "\n") startLine += 1;
      }
      i = j;
      continue;
    }

    if (code[i] === ":" && code[i + 1] === ":") {
      const colonLine = line;
      let k = i + 2;
      while (k < len && /\s/.test(code[k])) {
        if (code[k] === "\n") line += 1;
        k += 1;
      }
      collapsed += "::";
      lineMap.push(colonLine, colonLine);
      i = k;
      continue;
    }

    collapsed += code[i];
    lineMap.push(line);
    if (code[i] === "\n") line += 1;
    i += 1;
  }

  return { collapsed, lineMap };
}

function inspectRustFile(source, layer, relPath) {
  const withoutCommentsAndStrings = stripRustCommentsAndStrings(source);
  const prodCode = stripRustCfgTestBlocks(withoutCommentsAndStrings);

  const rules = BACKEND_RULES_BY_LAYER[layer] ?? [];
  if (rules.length === 0) return [];

  const violations = [];
  const seen = new Set();

  function addViolation(rule, line, target) {
    const key = `${line}|${rule.id}|${target}`;
    if (seen.has(key)) return;
    seen.add(key);
    violations.push({
      scope: "backend",
      ruleId: rule.id,
      file: `${relPath}:${line}`,
      target,
      reason: rule.reason,
      remediation: rule.remediation,
    });
  }

  // 1. Check `use ...;` and `pub use ...;` statements (exact `use` keyword line number),
  //    and mask matched statements from `nonUseCode` so Step 4 doesn't duplicate them.
  const nonUseChars = prodCode.split("");
  const useRegex = /(?:^|[;\s{}])(?:pub(?:\s*\([^)]*\))?\s+)?use\s+([\s\S]*?);/g;
  let useMatch;
  while ((useMatch = useRegex.exec(prodCode)) !== null) {
    const maskStartOffset = useMatch[0].search(/(?:pub\b|use\b)/);
    const useKwOffset = useMatch[0].search(/\buse\b/);
    const maskStart = useMatch.index + Math.max(0, maskStartOffset);
    const endOffset = useMatch.index + useMatch[0].length;
    for (let k = maskStart; k < endOffset; k += 1) {
      if (nonUseChars[k] !== "\n") {
        nonUseChars[k] = " ";
      }
    }
    const line = lineNumberAt(prodCode, useMatch.index + Math.max(0, useKwOffset));
    const paths = expandRustUseTree(useMatch[1]);
    for (const p of paths) {
      for (const rule of rules) {
        if (rule.matchUsePath(p)) {
          addViolation(rule, line, `use ${p}`);
        }
      }
    }
  }
  const nonUseCode = nonUseChars.join("");

  // 2. Check `mod <ident>;` / `mod <ident> {` declarations (exact `mod` keyword line number)
  const modRegex = /(?:^|[;\s{}])(?:pub(?:\s*\([^)]*\))?\s+)?mod\s+([A-Za-z0-9_]+)\s*(?:;|\{)/g;
  let modMatch;
  while ((modMatch = modRegex.exec(prodCode)) !== null) {
    const modKwOffset = modMatch[0].search(/\bmod\b/);
    const line = lineNumberAt(prodCode, modMatch.index + Math.max(0, modKwOffset));
    const modName = modMatch[1];
    for (const rule of rules) {
      if (rule.matchModName && rule.matchModName(modName)) {
        addViolation(rule, line, `mod ${modName}`);
      }
    }
  }

  // 3. Check `extern crate ...;`
  const externRegex = /\bextern\s+crate\s+([A-Za-z0-9_]+)/g;
  let externMatch;
  while ((externMatch = externRegex.exec(prodCode)) !== null) {
    const line = lineNumberAt(prodCode, externMatch.index);
    const crateName = externMatch[1];
    for (const rule of rules) {
      if (rule.matchUsePath(crateName)) {
        addViolation(rule, line, `extern crate ${crateName}`);
      }
    }
  }

  // 4. Check inline / statement-level qualified path references with normalized `::` spacing
  const { collapsed: normalizedNonUse, lineMap } = collapseRustPathWhitespaceWithLines(nonUseCode);
  for (const rule of rules) {
    for (const pattern of rule.inlinePatterns) {
      const globalPattern = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
      let m;
      while ((m = globalPattern.exec(normalizedNonUse)) !== null) {
        const lineNum = lineMap[m.index] ?? 1;
        addViolation(rule, lineNum, m[0]);
      }
    }
  }

  // 5. Check multi-line / attribute patterns across production code
  for (const rule of rules) {
    if (!rule.globalPatterns) continue;
    for (const pattern of rule.globalPatterns) {
      pattern.lastIndex = 0;
      let m;
      while ((m = pattern.exec(prodCode)) !== null) {
        if (rule.filterMatch && !rule.filterMatch(m[0])) {
          continue;
        }
        const lineNum = lineNumberAt(prodCode, m.index);
        addViolation(rule, lineNum, m[0].replace(/\s+/g, " ").trim());
      }
    }
  }

  return violations;
}

/**
 * Check Rust backend 5-layer architecture boundaries across domain/, providers/,
 * application/, adapters/, entrypoints/, and composition.
 */
export function checkBackendArchitecture(tauriSrcRoot, options = {}) {
  const strict = options.strict ?? true;
  const resolvedRoot = path.resolve(tauriSrcRoot);
  const violations = [];
  const layerCounts = {
    domain: 0,
    providers: 0,
    application: 0,
    adapters: 0,
    entrypoints: 0,
    composition: 0,
  };

  if (!isDirectory(resolvedRoot)) {
    violations.push({
      scope: "backend",
      ruleId: "BACKEND_MISSING_ROOT",
      file: toPosix(resolvedRoot),
      target: resolvedRoot,
      reason: "Backend src-tauri/src directory does not exist.",
      remediation:
        "Provide a valid app/src-tauri/src directory containing domain/, providers/, and application/.",
    });
    return {
      ok: false,
      scope: "backend",
      root: resolvedRoot,
      scannedFiles: 0,
      layerCounts,
      violations,
    };
  }

  let totalScanned = 0;

  for (const layer of BACKEND_REQUIRED_LAYERS) {
    const layerDir = path.join(resolvedRoot, layer);
    if (!isDirectory(layerDir)) {
      if (strict) {
        violations.push({
          scope: "backend",
          ruleId: "BACKEND_MISSING_LAYER",
          file: layer,
          target: toPosix(layerDir),
          reason: `Required backend architecture directory '${layer}/' is missing under ${toPosix(resolvedRoot)}.`,
          remediation: `Create ${layer}/ with Rust modules according to the backend layer architecture.`,
        });
      }
      continue;
    }

    const rsFiles = collectFiles(layerDir, (_, name) => name.endsWith(".rs"));
    layerCounts[layer] = rsFiles.length;
    totalScanned += rsFiles.length;

    if (rsFiles.length === 0) {
      if (strict) {
        violations.push({
          scope: "backend",
          ruleId: "BACKEND_ZERO_FILES",
          file: layer,
          target: "0 .rs files",
          reason: `Backend layer directory '${layer}/' contains 0 .rs files (anti-false-green guard).`,
          remediation: `Add Rust source files to '${layer}/' or verify scan path.`,
        });
      }
      continue;
    }

    for (const filePath of rsFiles) {
      const relPath = toPosix(path.relative(resolvedRoot, filePath));
      const source = fs.readFileSync(filePath, "utf8");
      violations.push(...inspectRustFile(source, layer, relPath));
    }
  }

  // Scan adapters/, entrypoints/, and composition when present
  for (const layer of ["adapters", "entrypoints"]) {
    const layerDir = path.join(resolvedRoot, layer);
    if (!isDirectory(layerDir)) continue;
    const rsFiles = collectFiles(layerDir, (_, name) => name.endsWith(".rs"));
    layerCounts[layer] = rsFiles.length;
    totalScanned += rsFiles.length;
    if (rsFiles.length === 0 && strict) {
      violations.push({
        scope: "backend",
        ruleId: "BACKEND_ZERO_FILES",
        file: layer,
        target: "0 .rs files",
        reason: `Backend layer directory '${layer}/' exists but contains 0 .rs files.`,
        remediation: `Add Rust source files to '${layer}/' or remove empty directory.`,
      });
      continue;
    }
    for (const filePath of rsFiles) {
      const relPath = toPosix(path.relative(resolvedRoot, filePath));
      const source = fs.readFileSync(filePath, "utf8");
      violations.push(...inspectRustFile(source, layer, relPath));
    }
  }

  const compositionFile = path.join(resolvedRoot, "composition.rs");
  const compositionDir = path.join(resolvedRoot, "composition");
  if (isFile(compositionFile)) {
    layerCounts.composition += 1;
    totalScanned += 1;
    const source = fs.readFileSync(compositionFile, "utf8");
    violations.push(...inspectRustFile(source, "composition", "composition.rs"));
  } else if (isDirectory(compositionDir)) {
    const rsFiles = collectFiles(compositionDir, (_, name) => name.endsWith(".rs"));
    layerCounts.composition += rsFiles.length;
    totalScanned += rsFiles.length;
    for (const filePath of rsFiles) {
      const relPath = toPosix(path.relative(resolvedRoot, filePath));
      const source = fs.readFileSync(filePath, "utf8");
      violations.push(...inspectRustFile(source, "composition", relPath));
    }
  }

  if (totalScanned === 0 && strict && violations.length === 0) {
    violations.push({
      scope: "backend",
      ruleId: "BACKEND_ZERO_FILES",
      file: toPosix(resolvedRoot),
      target: "0 .rs files",
      reason: "Backend architecture scan covered 0 Rust source files.",
      remediation: "Ensure domain/, providers/, and application/ contain .rs source files.",
    });
  }

  return {
    ok: violations.length === 0,
    scope: "backend",
    root: resolvedRoot,
    scannedFiles: totalScanned,
    layerCounts,
    violations,
  };
}

/**
 * Run both client and backend architecture checks.
 */
export function runArchitectureCheck(options = {}) {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const appRoot = path.resolve(scriptDir, "..");
  const clientRoot = options.clientRoot ?? path.join(appRoot, "src");
  const backendRoot = options.backendRoot ?? path.join(appRoot, "src-tauri", "src");
  const strict = options.strict ?? true;

  const client = checkClientArchitecture(clientRoot);
  const backend = checkBackendArchitecture(backendRoot, { strict });
  const violations = [...client.violations, ...backend.violations];

  return {
    ok: client.ok && backend.ok,
    client,
    backend,
    violations,
  };
}

function formatViolation(v) {
  return [
    `[${v.ruleId}] (${v.scope}) ${v.file}`,
    `  actual : ${v.target ?? "(none)"}`,
    `  reason : ${v.reason}`,
    `  fix    : ${v.remediation}`,
  ].join("\n");
}

function main() {
  const strict = !process.argv.includes("--non-strict");
  const result = runArchitectureCheck({ strict });

  if (!result.ok) {
    console.error(
      `Architecture check FAILED with ${result.violations.length} violation(s) ` +
        `(scanned client=${result.client.scannedFiles}, backend=${result.backend.scannedFiles}):\n`,
    );
    for (const v of result.violations) {
      console.error(formatViolation(v));
      console.error("");
    }
    process.exitCode = 1;
    return;
  }

  console.log(
    `Architecture check PASSED: client=${result.client.scannedFiles} file(s), ` +
      `backend=${result.backend.scannedFiles} file(s) ` +
      `(domain=${result.backend.layerCounts.domain}, providers=${result.backend.layerCounts.providers}, ` +
      `application=${result.backend.layerCounts.application}, adapters=${result.backend.layerCounts.adapters}, ` +
      `entrypoints=${result.backend.layerCounts.entrypoints}, composition=${result.backend.layerCounts.composition}).`,
  );
}

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  main();
}
