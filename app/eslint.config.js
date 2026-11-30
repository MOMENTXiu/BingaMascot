import js from "@eslint/js";
import tseslint from "typescript-eslint";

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
    ignores: ["src/adapters/**", "src/main.ts", "src/settings/main.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [TAURI_PATTERN, LAYER_PATTERNS.adapters],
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
          patterns: [TAURI_PATTERN, LAYER_PATTERNS.adapters],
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
          patterns: [LAYER_PATTERNS.activities, LAYER_PATTERNS.presentation],
        },
      ],
    },
  },
);
