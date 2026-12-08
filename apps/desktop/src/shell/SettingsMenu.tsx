// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useId, useRef, useState } from "react";
import { LanguageSelect, useLocale } from "../i18n/LocaleProvider";

interface SettingsMenuProps {
  busy: boolean;
  onSave: () => void;
  onExport: () => void;
  onLobby: () => void;
}

export function SettingsMenu({ busy, onSave, onExport, onLobby }: SettingsMenuProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="title-bar-settings" ref={rootRef}>
      <button
        type="button"
        className="btn btn-secondary btn-compact settings-menu-trigger"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        title={t("desktop.settings.title")}
        onClick={() => setOpen((value) => !value)}
      >
        {t("desktop.settings.short")}
      </button>
      {open ? (
        <div
          className="settings-menu"
          id={menuId}
          role="menu"
          aria-label={t("desktop.settings.title")}
        >
          <LanguageSelect id="settings-language" />
          <div className="settings-menu-actions">
            <button
              type="button"
              className="btn btn-secondary btn-compact"
              role="menuitem"
              disabled={busy}
              onClick={() => {
                onSave();
                setOpen(false);
              }}
            >
              {t("desktop.save")}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-compact"
              role="menuitem"
              disabled={busy}
              onClick={() => {
                void onExport();
                setOpen(false);
              }}
            >
              {t("desktop.export")}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-compact"
              role="menuitem"
              disabled={busy}
              onClick={() => {
                onLobby();
                setOpen(false);
              }}
            >
              {t("desktop.lobby")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
