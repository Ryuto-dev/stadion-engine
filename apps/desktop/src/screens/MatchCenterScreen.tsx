// SPDX-License-Identifier: AGPL-3.0-or-later
import { useLocale } from "../i18n/LocaleProvider";
import { PitchView } from "../PitchView";
import { formatFixtureDate } from "../state/types";
import type { ClubView, FixtureView, SeasonView } from "../worker/messages";

interface MatchCenterScreenProps {
  season: SeasonView;
  nextFixtures: FixtureView[];
  selectedFixtureId: string | null;
  onSelectFixture: (id: string) => void;
  strategyByClubId: Record<string, string>;
  seed: number;
}

export function MatchCenterScreen({
  season,
  nextFixtures,
  selectedFixtureId,
  onSelectFixture,
  strategyByClubId,
  seed,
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
        </>
      )}
    </div>
  );
}
