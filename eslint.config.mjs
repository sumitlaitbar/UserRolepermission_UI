// eslint.config.mjs
import tsPlugin from "@typescript-eslint/eslint-plugin";
import unicornPlugin from "eslint-plugin-unicorn";
import parser from "@typescript-eslint/parser";

export default [
  {
    ignores: ["node_modules/**", ".next/**", "out/**"], // Ignore build folders
  },
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      parser,
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: "module",
        project: "./tsconfig.json",
      },
    },
    plugins: {
      "@typescript-eslint": tsPlugin,
      unicorn: unicornPlugin,
    },
    rules: {
      // 🔤 Quotes: enforce double
      quotes: ["error", "double", { avoidEscape: true }],

      // Use template strings in place of string concatenation
      "prefer-template": "warn",

      // 📏 Enforce max file length
      "max-lines": ["warn", { max: 500, skipBlankLines: true, skipComments: true }],

      // === instead of ==
      eqeqeq: ["error", "always"],

      // 📐 Naming conventions (TypeScript)
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "interface",
          format: ["PascalCase"],
        },
        {
          selector: "function",
          format: ["snake_case", "camelCase"],
        },
      ],

      // 🚫 Magic numbers (use constants)
      "no-magic-numbers": [
        "warn",
        {
          ignore: [0, 1],
          ignoreArrayIndexes: true,
          detectObjects: false,
          enforceConst: true,
        },
      ],

      // 🚧 Complexity / nested logic
      complexity: ["warn", { max: 10 }],
      "no-nested-ternary": "warn",
      "max-lines-per-function": ["warn", { max: 200, skipBlankLines: true, skipComments: true }],

      // ✅ Prefer early returns (from unicorn plugin)
      // 'unicorn/prefer-early-return': 'warn',

      // 🔧 Misc
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-console": ["warn", { allow: ["error"] }],
      "unicorn/filename-case": [
        "warn",
        {
          cases: {
            kebabCase: true,
            pascalCase: true,
          },
        },
      ],
    },
  },
];
