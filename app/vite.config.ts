import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

// Tauri 预期:固定端口,构建目标为现代 WebView2;多页面(main + settings)
export default defineConfig({
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  build: {
    target: "chrome110",
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        settings: fileURLToPath(new URL("./settings.html", import.meta.url)),
      },
    },
  },
  envPrefix: ["VITE_", "TAURI_"],
});
