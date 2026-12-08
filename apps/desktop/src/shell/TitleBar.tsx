// SPDX-License-Identifier: AGPL-3.0-or-later
import { LanguageSelect, useLocale } from "../i18n/LocaleProvider";
import { seasonMetaParams } from "../state/types";
import type { ClubView, SeasonView } from "../worker/messages";

interface TitleBarProps {
  season: SeasonView;
  focusedClubId: string | null;
  clubs: ClubView[];
  onFocusClub: (id: string) => void;
  busy: boolean;
  canContinue: boolean;
  onContinue: () => void;
  onPlayToEnd: () => void;
  onPlayMatch?: () => void;
  onSave: () => void;
  onExport: () => void;
}

export function TitleBar({
  season,
  focusedClubId,
  clubs,
  onFocusClub,
  busy,
  canContinue,
  onContinue,
  onPlayToEnd,
  onPlayMatch,
  onSave,
  onExport,
}: TitleBarProps) {
  const { t } = useLocale();
  const leagueName = season.packName ?? "Generated League";
  const managed = Boolean(season.managedClubId);
  const managedClub = clubs.find((club) => club.id === season.managedClubId);

  return (
    <header className="title-bar" aria-label="Season context">
      <div className="title-bar-meta">
        <p className="title-bar-league">{leagueName}</p>
        <p className="title-bar-season muted">
          {t("desktop.seasonMeta", seasonMetaParams(season))}
        </p>
      </div>

      {managed ? (
        <p className="title-bar-managed">
          {t("desktop.managedClub")}: <strong>{managedClub?.name ?? season.managedClubId}</strong>
        </p>
      ) : (
        <div className="field title-bar-club">
          <label htmlFor="focus-club">{t("desktop.focusClub")}</label>
          <select
            id="focus-club"
            value={focusedClubId ?? ""}
            onChange={(event) => onFocusClub(event.target.value)}
          >
            {clubs.map((club) => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <LanguageSelect id="shell-language" />

      <div className="title-bar-actions">
        {managed && onPlayMatch ? (
          <button
            className="btn"
            type="button"
            disabled={busy || !canContinue}
            onClick={onPlayMatch}
            title={t("desktop.playMatchHint")}
          >
            {busy ? t("desktop.working") : t("desktop.playMatch")}
          </button>
        ) : null}
        <button
          className="btn btn-secondary"
          type="button"
          disabled={busy || !canContinue}
          onClick={onContinue}
        >
          {busy ? t("desktop.working") : t("desktop.continue")}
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
      </div>
    </header>
  );
}
