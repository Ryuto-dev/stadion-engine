// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { filterCommands, type CommandId } from "./registry";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onRun: (id: CommandId) => void;
}

export function CommandPalette({ open, onClose, onRun }: CommandPaletteProps) {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo(() => filterCommands(query), [query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  if (!open) return null;

  function runAt(index: number) {
    const cmd = items[index];
    if (!cmd) return;
    onRun(cmd.id);
    onClose();
  }

  return (
    <div
      className="command-palette-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="command-palette"
        role="dialog"
        aria-modal="true"
        aria-label={t("desktop.palette.title")}
      >
        <input
          ref={inputRef}
          value={query}
          placeholder={t("desktop.palette.placeholder")}
          aria-label={t("desktop.palette.placeholder")}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              onClose();
              return;
            }
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((i) => Math.min(i + 1, Math.max(items.length - 1, 0)));
              return;
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
              return;
            }
            if (event.key === "Enter") {
              event.preventDefault();
              runAt(active);
            }
          }}
        />
        <ul className="command-palette-list">
          {items.length === 0 ? (
            <li className="muted">{t("desktop.palette.empty")}</li>
          ) : (
            items.map((cmd, index) => (
              <li key={cmd.id}>
                <button
                  type="button"
                  className={`command-palette-item${index === active ? " is-active" : ""}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => runAt(index)}
                >
                  <span>{t(cmd.labelKey)}</span>
                  {cmd.shortcutHint ? (
                    <span className="command-palette-hint">{cmd.shortcutHint}</span>
                  ) : null}
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
