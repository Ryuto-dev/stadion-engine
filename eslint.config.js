// SPDX-License-Identifier: AGPL-3.0-or-later
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "coverage/**",
      "**/src-tauri/**",
      "apps/desktop/dist/**",
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["packages/kernel/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@stadion-engine/football",
                "@stadion-engine/football/*",
                "@stadion-engine/basketball",
                "@stadion-engine/basketball/*",
              ],
              message: "The kernel must not import sport packs. See docs/ARCHITECTURE.md.",
            },

            {
              group: ["**/sports/**", "*/sports/*"],
              message: "The kernel must not import sport packs. See docs/ARCHITECTURE.md.",
            },
            {
              group: ["@stadion-engine/i18n", "@stadion-engine/i18n/*"],
              message:
                "The kernel must stay free of user-facing strings. Use @stadion-engine/i18n only in presentation layers.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/sports/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@stadion-engine/i18n", "@stadion-engine/i18n/*"],
              message:
                "Sport packs must stay free of user-facing strings. Use @stadion-engine/i18n only in presentation layers.",
            },
          ],
        },
      ],
    },
  },
);
