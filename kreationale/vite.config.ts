import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

import { adapterDevRoute } from "./server/dev-plugin";

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const headers = { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "credentialless" };

// A malformed injected value otherwise overrides the working .env.local key.
// Only accept a public key paired with the same project URL.
function localSupabaseOverride() {
  const injected = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const file = page("./.env.local");
  if (!injected || injected.startsWith("sb_publishable_") || injected.startsWith("eyJ")) return {};
  const local = existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {};
  const key = local.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!key?.startsWith("sb_publishable_") || !local.VITE_SUPABASE_URL ||
      local.VITE_SUPABASE_URL !== process.env.VITE_SUPABASE_URL) {
    throw new Error("Set VITE_SUPABASE_PUBLISHABLE_KEY to the project's public key.");
  }
  console.warn("Using the matching .env.local Supabase publishable key because the environment value is malformed.");
  return { "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(key) };
}

export default defineConfig({
  define: localSupabaseOverride(),
  plugins: [react(), adapterDevRoute()],
  server: { headers },
  preview: { headers },
  build: { target: "es2022", rolldownOptions: { input: { main: page("./index.html"), playground: page("./playground/index.html") } } },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
