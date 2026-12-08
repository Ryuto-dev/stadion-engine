// SPDX-License-Identifier: AGPL-3.0-or-later
import { useLocale } from "../i18n/LocaleProvider";
import { formatFixtureDate, seasonMetaParams } from "../state/types";
import type { SeasonView } from "../worker/messages";

interface ControlBarProps {
  season: SeasonView;
  busy: boolean;
  error: string | null;
  status: string | null;
  canContinue: boolean;
  onContinue: () => void;
  onPlayToEnd: () => void;
  onPlayMatch?: () => void;
  onSave: () => void;
  onExport: () => void;
}

export function ControlBar({
  season,
  busy,
  error,
  status,
  canContinue,
  onContinue,
  onPlayToEnd,
  onPlayMatch,
  onSave,
  onExport,
}: ControlBarProps) {
  const { t, locale } = useLocale();
  const managed = Boolean(season.managedClubId);
  const meta = seasonMetaParams(season);
  const dateLabel = formatFixtureDate(season.currentDate, locale);

  return (
    <footer className="control-bar" aria-label={t("desktop.controlBar.aria")}>
      <div className="control-bar-meta">
        <p className="control-bar-date" title={season.currentDate}>
          {dateLabel}
        </p>
        <p className="control-bar-phase muted">
          {t("desktop.controlBar.phase", {
            round: meta.played,
            total: meta.total,
            phase: meta.phase,
          })}
        </p>
        {error ? (
          <p className="control-bar-status error" role="alert">
            {error}
          </p>
        ) : status ? (
          <p className="control-bar-status muted">{status}</p>
        ) : (
          <p className="control-bar-status muted">{t("desktop.controlBar.hint")}</p>
        )}
      </div>

      <div className="control-bar-actions">
        <button className="btn btn-secondary" type="button" disabled={busy} onClick={onSave}>
          {t("desktop.save")}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={busy}
          onClick={() => void onExport()}
        >
          {t("desktop.export")}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={busy || !canContinue}
          onClick={onPlayToEnd}
          title={managed ? t("desktop.playToEndManagerHint") : undefined}
        >
          {t("desktop.playToEnd")}
        </button>
        {managed && onPlayMatch ? (
          <button
            className="btn btn-secondary"
            type="button"
            disabled={busy || !canContinue}
            onClick={onPlayMatch}
            title={t("desktop.playMatchHint")}
          >
            {busy ? t("desktop.working") : t("desktop.playMatch")}
          </button>
        ) : null}
        <button
          className="btn"
          type="button"
          disabled={busy || !canContinue}
          onClick={onContinue}
          title={t("desktop.controlBar.continueHint")}
        >
          {busy ? t("desktop.working") : t("desktop.continue")}
        </button>
      </div>
    </footer>
  );
}
