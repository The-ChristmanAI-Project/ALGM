import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { fileURLToPath } from "node:url";

/**
 * ALGM runs on this computer and nowhere else.
 *
 * One port, 9099, for both the dev server and the preview of the built app.
 * Both listen on 127.0.0.1 only: nothing on the network can reach it.
 * strictPort means a busy port is an error, never a quiet move to another one.
 *
 * The build is plain static files in dist/. There is no server and no
 * deployment target. The only network call the app makes is to HONESTY's
 * watcher on 127.0.0.1:8787 (src/lib/honesty-local.ts).
 */
const HOST = "127.0.0.1";
const PORT = 9099;

export default defineConfig({
  plugins: [
    // Must run before the React plugin: it writes src/routeTree.gen.ts from src/routes.
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { host: HOST, port: PORT, strictPort: true },
  preview: { host: HOST, port: PORT, strictPort: true },
  build: { outDir: "dist", emptyOutDir: true, sourcemap: true },
});
