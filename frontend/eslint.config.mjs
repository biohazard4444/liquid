import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Security rules
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
      "no-caller": "error",
      "no-extend-native": "warn",
      "no-global-assign": "error",
      "no-implicit-globals": "error",
      "no-implicit-eval": "error",
      "no-labels": "error",
      "no-proto": "error",
      "no-void": "error",
      "no-with": "error",
      "radix": "error",
      // Best practices
      "eqeqeq": ["error", "always"],
      "no-throw-literal": "error",
      "no-self-compare": "error",
      "no-template-curly-in-string": "warn",
      // TypeScript security
      "@typescript-eslint/no-unsafe-assignment": "warn",
      "@typescript-eslint/no-unsafe-member-access": "warn",
      "@typescript-eslint/no-unsafe-call": "warn",
    },
  },
  {
    ignores: ["node_modules/", ".next/", "out/"],
  },
];

export default eslintConfig;
