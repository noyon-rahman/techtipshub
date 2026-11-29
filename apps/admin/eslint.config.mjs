import { base } from "@techtipshub/eslint-config";
import globals from "globals";

export default [
  { ignores: ["dist/**", "src/routeTree.gen.ts"] },
  ...base,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
  },
  {
    // The Tailwind config is loaded by Tailwind itself, as CommonJS.
    files: ["*.cjs"],
    languageOptions: { globals: globals.node, sourceType: "commonjs" },
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
];
