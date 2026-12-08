// SPDX-License-Identifier: AGPL-3.0-or-later
import { ClubCrest } from "../components/ClubCrest";
import { Select } from "../components/Select";
import { useLocale } from "../i18n/LocaleProvider";
import { seasonMetaParams } from "../state/types";
import type { ClubView, SeasonView } from "../worker/messages";
import { SettingsMenu } from "./SettingsMenu";

interface TitleBarProps {
  season: SeasonView;
  focusedClubId: string | null;
  clubs: ClubView[];
  onFocusClub: (id: string) => void;
  busy: boolean;
  onOpenPalette: () => void;
  onSave: () => void;
  onExport: () => void;
  onLobby: () => void;
}

export function TitleBar({
  season,
  focusedClubId,
  clubs,
  onFocusClub,
  busy,
  onOpenPalette,
  onSave,
  onExport,
  onLobby,
}: TitleBarProps) {
  const { t } = useLocale();
  const leagueName = season.packName ?? "Generated League";
  const managed = Boolean(season.managedClubId);
  const managedClub = clubs.find((club) => club.id === season.managedClubId);
  const focusedClub = clubs.find((club) => club.id === focusedClubId) ?? managedClub;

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
          {focusedClub?.graphics.crest ? (
            <ClubCrest
              crest={focusedClub.graphics.crest}
              name={managedClub?.name ?? season.managedClubId ?? ""}
              size="sm"
            />
          ) : null}{" "}
          {t("desktop.managedClub")}: <strong>{managedClub?.name ?? season.managedClubId}</strong>
        </p>
      ) : (
        <div className="field title-bar-club">
          <label htmlFor="focus-club">{t("desktop.focusClub")}</label>
          <Select
            id="focus-club"
            value={focusedClubId ?? ""}
            disabled={busy}
            options={clubs.map((club) => ({ value: club.id, label: club.name }))}
            onChange={onFocusClub}
          />
        </div>
      )}

      <div className="field title-bar-search">
        <label htmlFor="shell-command-search">{t("desktop.palette.title")}</label>
        <input
          id="shell-command-search"
          type="search"
          readOnly
          placeholder={t("desktop.palette.shortcut")}
          onFocus={onOpenPalette}
          onClick={onOpenPalette}
        />
      </div>

      <SettingsMenu busy={busy} onSave={onSave} onExport={onExport} onLobby={onLobby} />
    </header>
  );
}
