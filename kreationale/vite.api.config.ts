import { defineConfig } from "vite";

export default defineConfig({
  publicDir: false,
  ssr: { noExternal: ["decimal.js"] },
  build: {
    target: "node20", ssr: true, outDir: "../api/chat", emptyOutDir: false, copyPublicDir: false,
    lib: { entry: "server/adapter-route.ts", formats: ["cjs"], fileName: () => "guarded.cjs" },
    rolldownOptions: { output: { format: "cjs", entryFileNames: "guarded.cjs" } },
  },
});
