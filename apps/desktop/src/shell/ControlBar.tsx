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
  /** True when today has an unplayed fixture that should be “played” via the primary CTA. */
  isMatchDay: boolean;
  onAdvance: () => void;
}

export function ControlBar({
  season,
  busy,
  error,
  status,
  canContinue,
  isMatchDay,
  onAdvance,
}: ControlBarProps) {
  const { t, locale } = useLocale();
  const meta = seasonMetaParams(season);
  const dateLabel = formatFixtureDate(season.currentDate, locale);
  const ctaLabel = isMatchDay ? t("desktop.playMatch") : t("desktop.continue");
  const ctaHint = isMatchDay ? t("desktop.playMatchHint") : t("desktop.controlBar.continueHint");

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
          <p className="control-bar-status muted">
            {isMatchDay ? t("desktop.controlBar.matchHint") : t("desktop.controlBar.hint")}
          </p>
        )}
      </div>

      <div className="control-bar-actions">
        <button
          className="btn"
          type="button"
          disabled={busy || !canContinue}
          onClick={onAdvance}
          title={ctaHint}
        >
          {busy ? t("desktop.working") : ctaLabel}
        </button>
      </div>
    </footer>
  );
}
