// SPDX-License-Identifier: AGPL-3.0-or-later

/** @type {import('@commitlint/types').UserConfig} */
const config = {
  extends: ["@commitlint/config-conventional"],
  plugins: [
    {
      rules: {
        "english-only": ({ header, body, footer }) => {
          const text = [header, body, footer].filter(Boolean).join("\n");
          // Allow Signed-off-by and other trailers; validate the rest as English.
          // Drop Git trailers (Signed-off-by, etc.). Headers use lowercase types, so
          // only strip lines that start with a Capitalized-Token: prefix.
          const withoutTrailers = text
            .split("\n")
            .filter((line) => !/^[A-Z][\w-]*:\s+\S/.test(line.trim()))
            .join("\n");
          const hasNonAscii = [...withoutTrailers].some((ch) => (ch.codePointAt(0) ?? 0) > 127);
          // Common Portuguese tokens (no accents) that often appear in commit subjects.
          const portugueseHint =
            /\b(adicionar|adiciona|remover|remove|corrigir|corrige|atualizar|atualiza|criar|cria|implementar|implementa|alterar|altera|ajustar|ajusta|melhorar|melhora|refatorar|refatora|documentar|documenta|configurar|configura|incluir|inclui|excluir|exclui|renomear|renomeia|inicializar|inicializa|arquivos?|pacotes?|projeto|repositorio|repositório|mensagem|erro|falha|teste|testes|coisa)\b/i.test(
              withoutTrailers,
            );
          if (hasNonAscii || portugueseHint) {
            return [
              false,
              "commit messages must be written in English (no non-ASCII text or Portuguese wording)",
            ];
          }
          return [true];
        },
      },
    },
  ],
  rules: {
    "type-enum": [
      2,
      "always",
      [
        "feat",
        "fix",
        "docs",
        "style",
        "refactor",
        "perf",
        "test",
        "build",
        "ci",
        "chore",
        "revert",
      ],
    ],
    "type-case": [2, "always", "lower-case"],
    "type-empty": [2, "never"],
    "scope-case": [2, "always", "lower-case"],
    "subject-empty": [2, "never"],
    "subject-full-stop": [2, "never", "."],
    "subject-case": [2, "always", "lower-case"],
    "header-max-length": [2, "always", 72],
    "body-leading-blank": [2, "always"],
    "body-max-line-length": [2, "always", 100],
    "footer-leading-blank": [2, "always"],
    "english-only": [2, "always"],
  },
};

export default config;
