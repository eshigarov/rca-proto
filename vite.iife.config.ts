import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "/rca-proto/v2419/",
  plugins: [react(), tailwindcss()],
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    target: "es2017",
    outDir: "dist-iife",
    cssCodeSplit: false,
    lib: { entry: "src/main.tsx", name: "RcaApp", formats: ["iife"], fileName: () => "app.iife.js" },
    rollupOptions: { output: { assetFileNames: "app.iife[extname]" } },
  },
});
