// SPDX-License-Identifier: AGPL-3.0-or-later
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: ["**/dist/**", "**/node_modules/**", "coverage/**"],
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
              group: ["@stadion-engine/football", "@stadion-engine/football/*"],
              message:
                "O kernel não pode importar sport packs. Veja docs/ARCHITECTURE.md.",
            },
            {
              group: ["**/sports/**", "*/sports/*"],
              message:
                "O kernel não pode importar sport packs. Veja docs/ARCHITECTURE.md.",
            },
          ],
        },
      ],
    },
  },
);
