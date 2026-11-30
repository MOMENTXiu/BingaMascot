import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

const CLIENT_ENTRYPOINTS = new Set(["main.ts", "settings/main.ts"]);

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

function classifyClientLayer(relPosixPath) {
  if (CLIENT_ENTRYPOINTS.has(relPosixPath)) {
    return "entrypoint";
  }
  const firstSegment = relPosixPath.split("/")[0];
  if (CLIENT_LAYERS.has(firstSegment)) {
    return firstSegment;
  }
  return "other";
}

function isTauriPackageSpecifier(specifier) {
  return specifier === "@tauri-apps" || specifier.startsWith("@tauri-apps/");
}

const REGEX_PREV_KEYWORDS = new Set([
  "return",
  "throw",
  "case",
  "in",
  "of",
  "typeof",
  "void",
  "delete",
  "new",
  "await",
  "yield",
  "else",
  "do",
]);

const REGEX_PREV_PUNCT = new Set([
  "(",
  "[",
  "{",
  ",",
  ";",
  ":",
  "=",
  "!",
  "?",
  "&",
  "|",
  "^",
  "~",
  "+",
  "-",
  "*",
  "%",
  "<",
  ">",
]);

/**
 * Tokenize TypeScript/JavaScript source while skipping comments/regex literals
 * and preserving string literals + line numbers.
 */
function tokenizeTs(source) {
  const tokens = [];
  const len = source.length;
  let i = 0;
  let line = 1;

  function lastSignificantToken() {
    return tokens.length > 0 ? tokens[tokens.length - 1] : null;
  }

  function canStartRegex() {
    const prev = lastSignificantToken();
    if (!prev) return true;
    if (prev.type === "word") return REGEX_PREV_KEYWORDS.has(prev.value);
    if (prev.type === "punct") return REGEX_PREV_PUNCT.has(prev.value);
    return false;
  }

  while (i < len) {
    const ch = source[i];

    if (ch === "\n") {
      line += 1;
      i += 1;
      continue;
    }

    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\f" || ch === "\v") {
      i += 1;
      continue;
    }

    // Line comment
    if (ch === "/" && source[i + 1] === "/") {
      i += 2;
      while (i < len && source[i] !== "\n") {
        i += 1;
      }
      continue;
    }

    // Block comment
    if (ch === "/" && source[i + 1] === "*") {
      i += 2;
      while (i < len && !(source[i] === "*" && source[i + 1] === "/")) {
        if (source[i] === "\n") line += 1;
        i += 1;
      }
      i += 2;
      continue;
    }

    // Regex literal
    if (ch === "/" && canStartRegex()) {
      i += 1;
      let inClass = false;
      while (i < len && source[i] !== "\n") {
        const c = source[i];
        if (c === "\\") {
          i += 2;
          continue;
        }
        if (c === "[") {
          inClass = true;
        } else if (c === "]") {
          inClass = false;
        } else if (c === "/" && !inClass) {
          i += 1;
          while (i < len && /[a-z]/i.test(source[i])) i += 1;
          break;
        }
        i += 1;
      }
      tokens.push({ type: "other", value: "/re/", line });
      continue;
    }

    // String literal '...' or "..."
    if (ch === "'" || ch === '"') {
      const quote = ch;
      const startLine = line;
      i += 1;
      let value = "";
      while (i < len) {
        const c = source[i];
        if (c === "\\") {
          if (i + 1 < len) {
            if (source[i + 1] === "\n") line += 1;
            value += source[i + 1];
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        if (c === quote) {
          i += 1;
          break;
        }
        if (c === "\n") line += 1;
        value += c;
        i += 1;
      }
      tokens.push({ type: "string", value, line: startLine });
      continue;
    }

    // Template literal `...`
    if (ch === "`") {
      const startLine = line;
      i += 1;
      let value = "";
      let hasInterpolation = false;
      let braceDepth = 0;
      while (i < len) {
        const c = source[i];
        if (c === "\\") {
          if (i + 1 < len) {
            if (source[i + 1] === "\n") line += 1;
            if (braceDepth === 0) value += source[i + 1];
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        if (braceDepth === 0 && c === "$" && source[i + 1] === "{") {
          hasInterpolation = true;
          braceDepth = 1;
          i += 2;
          continue;
        }
        if (braceDepth > 0) {
          if (c === "{") braceDepth += 1;
          else if (c === "}") braceDepth -= 1;
          else if (c === "\n") line += 1;
          i += 1;
          continue;
        }
        if (c === "`") {
          i += 1;
          break;
        }
        if (c === "\n") line += 1;
        value += c;
        i += 1;
      }
      tokens.push({
        type: hasInterpolation ? "other" : "string",
        value,
        line: startLine,
      });
      continue;
    }

    // Identifiers / keywords
    if (/[A-Za-z_$]/.test(ch)) {
      const startLine = line;
      let end = i + 1;
      while (end < len && /[A-Za-z0-9_$]/.test(source[end])) {
        end += 1;
      }
      tokens.push({ type: "word", value: source.slice(i, end), line: startLine });
      i = end;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      const startLine = line;
      let end = i + 1;
      while (end < len && /[A-Za-z0-9_.]/.test(source[end])) {
        end += 1;
      }
      tokens.push({ type: "number", value: source.slice(i, end), line: startLine });
      i = end;
      continue;
    }

    // Punctuation (single character is enough for structural scanning)
    tokens.push({ type: "punct", value: ch, line });
    i += 1;
  }

  return tokens;
}

const TS_DECL_STOPS = new Set([
  "import",
  "export",
  "function",
  "class",
  "const",
  "let",
  "var",
  "interface",
  "enum",
]);

/**
 * Extract static `import`, `export ... from`, and dynamic/type `import("...")` specifiers.
 */
export function extractTsImports(source) {
  const tokens = tokenizeTs(source);
  const imports = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    const prev = i > 0 ? tokens[i - 1] : null;
    if (prev && prev.type === "punct" && prev.value === ".") {
      continue;
    }

    if (tok.type === "word" && tok.value === "import") {
      const next = tokens[i + 1];
      if (!next) continue;

      // Skip object property labels like `{ import: ... }`
      if (next.type === "punct" && next.value === ":") {
        continue;
      }

      // Dynamic or type query import("...")
      if (next.type === "punct" && next.value === "(") {
        const arg = tokens[i + 2];
        if (arg && arg.type === "string") {
          imports.push({ specifier: arg.value, line: tok.line, kind: "dynamic" });
        }
        continue;
      }

      // Side-effect import "..."
      if (next.type === "string") {
        imports.push({ specifier: next.value, line: tok.line, kind: "static" });
        continue;
      }

      // import ... from "..."
      let depth = 0;
      for (let j = i + 1; j < tokens.length; j += 1) {
        const t = tokens[j];
        if (t.type === "punct" && (t.value === "{" || t.value === "(" || t.value === "[")) {
          depth += 1;
          continue;
        }
        if (t.type === "punct" && (t.value === "}" || t.value === ")" || t.value === "]")) {
          depth = Math.max(0, depth - 1);
          continue;
        }
        if (depth === 0) {
          if (t.type === "punct" && t.value === ";") break;
          if (t.type === "word" && t.value === "from" && tokens[j + 1]?.type === "string") {
            imports.push({
              specifier: tokens[j + 1].value,
              line: tok.line,
              kind: "static",
            });
            i = j + 1;
            break;
          }
          if (t.type === "word" && TS_DECL_STOPS.has(t.value)) {
            break;
          }
        }
      }
      continue;
    }

    if (tok.type === "word" && tok.value === "export") {
      let cursor = i + 1;
      if (tokens[cursor]?.type === "word" && tokens[cursor].value === "type") {
        cursor += 1;
      }
      const after = tokens[cursor];
      if (!after || (after.value !== "*" && after.value !== "{")) {
        continue;
      }

      let depth = 0;
      for (let j = cursor; j < tokens.length; j += 1) {
        const t = tokens[j];
        if (t.type === "punct" && (t.value === "{" || t.value === "(" || t.value === "[")) {
          depth += 1;
          continue;
        }
        if (t.type === "punct" && (t.value === "}" || t.value === ")" || t.value === "]")) {
          depth = Math.max(0, depth - 1);
          continue;
        }
        if (depth === 0) {
          if (t.type === "punct" && (t.value === ";" || t.value === "=")) break;
          if (t.type === "word" && t.value === "from" && tokens[j + 1]?.type === "string") {
            imports.push({
              specifier: tokens[j + 1].value,
              line: tok.line,
              kind: "re-export",
            });
            i = j + 1;
            break;
          }
          if (t.type === "word" && TS_DECL_STOPS.has(t.value)) {
            break;
          }
        }
      }
    }
  }

  return imports;
}

function resolveClientImport(fromFile, specifier, srcRoot) {
  let candidateBase = null;
  if (specifier.startsWith("./") || specifier.startsWith("../") || specifier === "." || specifier === "..") {
    candidateBase = path.resolve(path.dirname(fromFile), specifier);
  } else if (specifier.startsWith("@/")) {
    candidateBase = path.resolve(srcRoot, specifier.slice(2));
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
      reason: "Client source directory contains 0 TypeScript/JavaScript source files (anti-false-green guard).",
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
    const imports = extractTsImports(source);

    for (const imp of imports) {
      const { specifier, line, kind } = imp;

      if (isTauriPackageSpecifier(specifier)) {
        if (sourceLayer !== "adapters" && sourceLayer !== "entrypoint") {
          violations.push({
            scope: "client",
            ruleId: "CLIENT_FORBIDDEN_TAURI_IMPORT",
            file: `${relPath}:${line}`,
            target: specifier,
            reason: `Layer '${sourceLayer}' (${kind} import) must not depend directly on '@tauri-apps/*'.`,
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
        }
      } else if (inferredRelPath) {
        targetRelPath = inferredRelPath;
      }

      if (!targetRelPath) continue;

      if (resolvedFile && !toPosix(path.relative(resolvedRoot, resolvedFile)).startsWith("../")) {
        graph.get(relPath).add(targetRelPath);
      }

      const targetLayer = classifyClientLayer(targetRelPath);
      if (targetLayer === "other" || targetLayer === "entrypoint") {
        continue;
      }

      if (sourceLayer === "other") {
        if (targetLayer === "adapters") {
          violations.push({
            scope: "client",
            ruleId: "CLIENT_FORBIDDEN_LAYER_IMPORT",
            file: `${relPath}:${line}`,
            target: `${specifier} -> ${targetRelPath}`,
            reason: "Non-adapter module must not import from 'adapters/'.",
            remediation: "Depend on a port interface in src/ports/** and assemble concrete adapters in src/main.ts or src/settings/main.ts.",
          });
        }
        continue;
      }

      const allowedTargets = CLIENT_ALLOWED_LAYER_TARGETS[sourceLayer];
      if (allowedTargets && !allowedTargets.has(targetLayer)) {
        violations.push({
          scope: "client",
          ruleId: "CLIENT_FORBIDDEN_LAYER_IMPORT",
          file: `${relPath}:${line}`,
          target: `${specifier} -> ${targetRelPath}`,
          reason: `Layer '${sourceLayer}' is forbidden from importing layer '${targetLayer}' (${kind} import).`,
          remediation: `Allowed targets for '${sourceLayer}': [${Array.from(allowedTargets).join(", ")}].`,
        });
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
      remediation: "Break the cycle by extracting shared contracts into src/types/** or src/ports/**, or moving orchestration upward.",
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
  const cleaned = tree.replace(/\s+/g, " ").trim();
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

    // Find matching closing brace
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

const BACKEND_COMMON_FORBIDDEN_RULES = [
  {
    id: "BACKEND_FORBIDDEN_TAURI",
    label: "tauri:: / tauri_plugin_*",
    matchUsePath: (p) =>
      p === "tauri" ||
      p.startsWith("tauri::") ||
      p === "::tauri" ||
      p.startsWith("::tauri::") ||
      /^(:?:)?tauri_plugin_[A-Za-z0-9_]+(::|$)/.test(p),
    inlinePatterns: [/(?<![A-Za-z0-9_])tauri::/, /\btauri_plugin_[A-Za-z0-9_]+\b/],
    reason: "Backend core layers (domain/providers/application) must not depend on Tauri runtime or plugins.",
    remediation: "Keep Tauri types/plugins inside adapters/ and entrypoints/, exposed via providers/ traits.",
  },
  {
    id: "BACKEND_FORBIDDEN_OS_SDK",
    label: "core_graphics / core_foundation / windows::",
    matchUsePath: (p) =>
      /^(::)?(core_graphics|core_foundation|windows)(::|$)/.test(p),
    inlinePatterns: [
      /\bcore_graphics(?:\b|::)/,
      /\bcore_foundation(?:\b|::)/,
      /(?<![A-Za-z0-9_])windows::/,
    ],
    reason: "Backend core layers must remain OS-SDK agnostic (no core_graphics/core_foundation/windows).",
    remediation: "Move platform-specific OS bindings into adapters/ behind a providers/ trait.",
  },
  {
    id: "BACKEND_FORBIDDEN_STD_FS",
    label: "std::fs",
    matchUsePath: (p) => /^(::)?std::fs(::|$)/.test(p),
    inlinePatterns: [/(?<![A-Za-z0-9_])std::fs(?:\b|::)/],
    reason: "Backend core layers must not perform direct filesystem I/O via std::fs.",
    remediation: "Abstract persistence behind a providers/ trait implemented in adapters/.",
  },
  {
    id: "BACKEND_FORBIDDEN_ADAPTERS_OR_ENTRYPOINTS",
    label: "crate::adapters / crate::entrypoints / adapters:: / entrypoints::",
    matchUsePath: (p) =>
      /^(::)?(crate::|super::)*(adapters|entrypoints)(::|$)/.test(p),
    inlinePatterns: [
      /\bcrate::adapters(?:\b|::)/,
      /\bcrate::entrypoints(?:\b|::)/,
      /(?<![A-Za-z0-9_])adapters::/,
      /(?<![A-Za-z0-9_])entrypoints::/,
    ],
    reason: "Core layers must never depend inward/upward on adapters or entrypoints.",
    remediation: "Depend only on domain/ and providers/ contracts; inject adapters from composition.rs.",
  },
  {
    id: "BACKEND_FORBIDDEN_OS_CFG",
    label: "#[cfg(target_os|windows|macos)] / cfg!(target_os|windows|macos)",
    matchUsePath: () => false,
    inlinePatterns: [],
    globalPatterns: [
      /#\s*\[\s*cfg\s*\((?:[^()]*|\((?:[^()]*|\([^()]*\))*\))*\)/g,
      /\bcfg!\s*\((?:[^()]*|\((?:[^()]*|\([^()]*\))*\))*\)/g,
    ],
    filterMatch: (text) => /\b(?:target_os|windows|macos)\b/.test(text),
    reason: "Backend core layers (domain/providers/application) must contain zero OS conditional compilation or runtime OS branching.",
    remediation: "Move OS-specific #[cfg(target_os)] / #[cfg(windows)] / cfg!(...) branches into adapters/ and composition.rs.",
  },
];

const BACKEND_DOMAIN_FORBIDDEN_RULES = [
  {
    id: "BACKEND_DOMAIN_FORBIDDEN_LAYER",
    label: "crate::providers / crate::application",
    matchUsePath: (p) =>
      /^(::)?(crate::|super::)*(providers|application)(::|$)/.test(p),
    inlinePatterns: [
      /\bcrate::providers(?:\b|::)/,
      /\bcrate::application(?:\b|::)/,
      /(?<![A-Za-z0-9_])providers::/,
      /(?<![A-Za-z0-9_])application::/,
    ],
    reason: "Domain layer must stay pure and cannot import providers or application.",
    remediation: "Keep domain/ self-contained; move orchestration to application/ and traits to providers/.",
  },
];

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (text[i] === "\n") line += 1;
  }
  return line;
}

function inspectRustFile(source, layer, relPath) {
  const withoutCommentsAndStrings = stripRustCommentsAndStrings(source);
  const prodCode = stripRustCfgTestBlocks(withoutCommentsAndStrings);

  const rules =
    layer === "domain"
      ? [...BACKEND_COMMON_FORBIDDEN_RULES, ...BACKEND_DOMAIN_FORBIDDEN_RULES]
      : BACKEND_COMMON_FORBIDDEN_RULES;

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

  // 1. Check `use ...;` and `pub use ...;` statements (including multi-line brace trees)
  const useRegex = /(?:^|[;\s{}])(?:pub(?:\s*\([^)]*\))?\s+)?use\s+([\s\S]*?);/g;
  let useMatch;
  while ((useMatch = useRegex.exec(prodCode)) !== null) {
    const line = lineNumberAt(prodCode, useMatch.index);
    const paths = expandRustUseTree(useMatch[1]);
    for (const p of paths) {
      for (const rule of rules) {
        if (rule.matchUsePath(p)) {
          addViolation(rule, line, `use ${p}`);
        }
      }
    }
  }

  // 2. Check `extern crate ...;`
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

  // 3. Check inline qualified path references line-by-line
  const lines = prodCode.split("\n");
  for (let idx = 0; idx < lines.length; idx += 1) {
    const lineText = lines[idx];
    const lineNum = idx + 1;
    for (const rule of rules) {
      for (const pattern of rule.inlinePatterns) {
        const m = pattern.exec(lineText);
        if (m) {
          addViolation(rule, lineNum, m[0]);
        }
      }
    }
  }

  // 4. Check multi-line / attribute patterns across production code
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
 * Check Rust backend 4-layer boundaries under domain/, providers/, and application/.
 */
export function checkBackendArchitecture(tauriSrcRoot, options = {}) {
  const strict = options.strict ?? true;
  const resolvedRoot = path.resolve(tauriSrcRoot);
  const violations = [];
  const layerCounts = {
    domain: 0,
    providers: 0,
    application: 0,
  };

  if (!isDirectory(resolvedRoot)) {
    violations.push({
      scope: "backend",
      ruleId: "BACKEND_MISSING_ROOT",
      file: toPosix(resolvedRoot),
      target: resolvedRoot,
      reason: "Backend src-tauri/src directory does not exist.",
      remediation: "Provide a valid app/src-tauri/src directory containing domain/, providers/, and application/.",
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
          remediation: `Create ${layer}/ with Rust modules according to the 4-layer backend architecture.`,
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
      `(domain=${result.backend.layerCounts.domain}, providers=${result.backend.layerCounts.providers}, application=${result.backend.layerCounts.application}).`,
  );
}

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  main();
}
