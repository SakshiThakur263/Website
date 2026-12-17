import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { localCloudflareDevPlugin } from "./src/dev/local-cf";

export default defineConfig(({ command, mode }) => {
  const useCloudflarePlugin = command === "build" || mode === "cloudflare";

  return {
    plugins: [
      react(),
      tailwindcss(),
      useCloudflarePlugin
        ? cloudflare({
            viteEnvironment: {
              name: "worker",
            },
          })
        : localCloudflareDevPlugin(),
    ],
    environments: useCloudflarePlugin
      ? {
          worker: {
            build: {
              sourcemap: true,
            },
          },
        }
      : undefined,
  };
});
