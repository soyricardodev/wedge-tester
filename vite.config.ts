import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [react()],
  staged: {
    "*": "vp check --fix",
  },
  fmt: {},
  lint: {
    plugins: ["typescript"],
    options: { typeAware: true, typeCheck: true },
    overrides: [
      {
        files: ["**/*.{tsx,jsx}"],
        plugins: ["typescript", "react"],
      },
    ],
  },
});
