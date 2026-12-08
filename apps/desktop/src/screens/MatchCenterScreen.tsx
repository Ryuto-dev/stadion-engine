// SPDX-License-Identifier: AGPL-3.0-or-later
import { useMemo, useState } from "react";
import { FOOTBALL_STRATEGY_PRESETS } from "@stadion-engine/football";
import { LineupEditor } from "../components/LineupEditor";
import { useLocale } from "../i18n/LocaleProvider";
import { PitchView } from "../PitchView";
import { CalendarStrip } from "../widgets/CalendarStrip";
import { FixtureGrid } from "../widgets/FixtureGrid";
import { Widget, WidgetGrid } from "../widgets/Widget";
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
  const { t } = useLocale();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const day = selectedDate ?? season.currentDate;
    const onDay = nextFixtures.filter((fixture) => fixture.scheduledOn === day);
    return onDay.length > 0 ? onDay : nextFixtures;
  }, [nextFixtures, selectedDate, season.currentDate]);

  const selected =
    filtered.find((fixture) => fixture.id === selectedFixtureId) ?? filtered[0] ?? null;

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

  const listState =
    season.phase !== "playing" ? "empty" : nextFixtures.length === 0 ? "empty" : "normal";

  return (
    <div className="screen match-screen">
      <h2 className="screen-title">{t("desktop.match.title")}</h2>

      <WidgetGrid className="match-widget-grid">
        <Widget
          id="match.fixtures"
          title={t("desktop.match.title")}
          state={listState}
          emptyMessage={
            season.phase !== "playing"
              ? t("desktop.match.seasonFinished")
              : t("desktop.match.noFixtures")
          }
          className="match-fixtures-widget"
        >
          <p className="meta">
            {t("desktop.todayFixtures", { date: season.currentDate })}
            {" · "}
            {t("desktop.match.preview", {
              round: season.nextRound,
              total: season.totalRounds,
            })}
          </p>
          <CalendarStrip
            fixtures={season.fixtures.filter((fixture) => fixture.homeScore === null)}
            currentDate={season.currentDate}
            selectedDate={selectedDate ?? season.currentDate}
            onSelectDate={setSelectedDate}
          />
          <div className="results-layout">
            <div className="results-side">
              <FixtureGrid
                fixtures={filtered}
                clubs={season.clubs}
                selectedId={selected?.id ?? null}
                onSelect={onSelectFixture}
                groupBy="date"
              />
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
        </Widget>

        {involvesManaged && focusedClub && managedClubId ? (
          <Widget id="match.prep" title={t("desktop.playMatch")}>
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
          </Widget>
        ) : null}
      </WidgetGrid>
    </div>
  );
}
