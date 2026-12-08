// SPDX-License-Identifier: AGPL-3.0-or-later
import { FOOTBALL_STRATEGY_PRESETS } from "@stadion-engine/football";
import { LineupEditor } from "../components/LineupEditor";
import { useLocale } from "../i18n/LocaleProvider";
import { PitchView } from "../PitchView";
import { formatFixtureDate } from "../state/types";
import type { ClubView, FixtureView, LineupSlotView, SeasonView } from "../worker/messages";

interface MatchCenterScreenProps {
  season: SeasonView;
  nextFixtures: FixtureView[];
  selectedFixtureId: string | null;
  onSelectFixture: (id: string) => void;
  strategyByClubId: Record<string, string>;
  seed: number;
  managedClubId?: string | null;
  focusedClub: ClubView | null;
  busy: boolean;
  canContinue: boolean;
  onPlayMatch?: () => void;
  onSetTactics: (clubId: string, strategyId: string) => void;
  onSetLineup: (clubId: string, slots: LineupSlotView[]) => void;
  strategyId: string;
}

const PRESET_IDS = Object.keys(FOOTBALL_STRATEGY_PRESETS);

export function MatchCenterScreen({
  season,
  nextFixtures,
  selectedFixtureId,
  onSelectFixture,
  strategyByClubId,
  seed,
  managedClubId,
  focusedClub,
  busy,
  canContinue,
  onPlayMatch,
  onSetTactics,
  onSetLineup,
  strategyId,
}: MatchCenterScreenProps) {
  const { t, locale } = useLocale();
  const selected =
    nextFixtures.find((fixture) => fixture.id === selectedFixtureId) ?? nextFixtures[0] ?? null;

  let pitchClubs: { home: ClubView; away: ClubView } | null = null;
  if (selected) {
    const home = season.clubs.find((club) => club.id === selected.homeId);
    const away = season.clubs.find((club) => club.id === selected.awayId);
    if (home && away) pitchClubs = { home, away };
  }

  const involvesManaged =
    Boolean(managedClubId) &&
    selected &&
    (selected.homeId === managedClubId || selected.awayId === managedClubId);

  return (
    <div className="screen match-screen">
      <h2 className="screen-title">{t("desktop.match.title")}</h2>
      {season.phase !== "playing" ? (
        <p className="empty">{t("desktop.match.seasonFinished")}</p>
      ) : nextFixtures.length === 0 ? (
        <p className="empty">{t("desktop.match.noFixtures")}</p>
      ) : (
        <>
          <p className="meta">
            {t("desktop.todayFixtures", { date: season.currentDate })}
            {" · "}
            {t("desktop.match.preview", {
              round: season.nextRound,
              total: season.totalRounds,
            })}
          </p>
          <div className="results-layout">
            <div className="results-side">
              <div className="results-list">
                {nextFixtures.map((fixture) => (
                  <button
                    type="button"
                    className={`result-row result-button${selected?.id === fixture.id ? " selected" : ""}`}
                    key={fixture.id}
                    onClick={() => onSelectFixture(fixture.id)}
                  >
                    <span className="muted fixture-date">
                      {formatFixtureDate(fixture.scheduledOn, locale)}
                    </span>
                    <span className="muted">R{fixture.round}</span>
                    <span>{fixture.homeName}</span>
                    <strong className="muted">vs</strong>
                    <span>{fixture.awayName}</span>
                  </button>
                ))}
              </div>
            </div>
            {selected && pitchClubs ? (
              <PitchView
                homeName={selected.homeName}
                awayName={selected.awayName}
                homeStrategy={strategyByClubId[pitchClubs.home.id] ?? pitchClubs.home.strategyId}
                awayStrategy={strategyByClubId[pitchClubs.away.id] ?? pitchClubs.away.strategyId}
                homeLineup={pitchClubs.home.lineup}
                awayLineup={pitchClubs.away.lineup}
                seed={seed + selected.round * 97}
              />
            ) : null}
          </div>

          {involvesManaged && focusedClub && managedClubId ? (
            <div className="match-prep panel-inset">
              <p className="meta">{t("desktop.playMatchHint")}</p>
              {!focusedClub.hasCustomLineup ? (
                <p className="muted">{t("desktop.lineupAutoWarning")}</p>
              ) : null}
              <div className="field">
                <label htmlFor="match-tactic-preset">{t("desktop.club.preset")}</label>
                <select
                  id="match-tactic-preset"
                  value={strategyId}
                  disabled={busy}
                  onChange={(event) => onSetTactics(managedClubId, event.target.value)}
                >
                  {PRESET_IDS.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
              </div>
              <LineupEditor
                slots={focusedClub.preferredLineup}
                squad={focusedClub.squad}
                editable
                busy={busy}
                hasCustomLineup={focusedClub.hasCustomLineup}
                onSave={(slots) => onSetLineup(managedClubId, slots)}
              />
              {onPlayMatch ? (
                <button
                  className="btn"
                  type="button"
                  disabled={busy || !canContinue}
                  onClick={onPlayMatch}
                >
                  {busy ? t("desktop.working") : t("desktop.playMatch")}
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
