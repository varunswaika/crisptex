import js from "@eslint/js"
import globals from "globals"
import tseslint from "typescript-eslint"

export default tseslint.config(
  { ignores: ["dist", "demo/dist", "demo/shell", "font", "node_modules"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx,js,mjs}"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // KaTeX and remark hand over untyped trees.
      "@typescript-eslint/no-explicit-any": "off",
      // The drawing code pairs calls with commas: (b.set(1, 0), b.set(2, 0)).
      "@typescript-eslint/no-unused-expressions": "off",
    },
  },
)
