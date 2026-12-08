// SPDX-License-Identifier: AGPL-3.0-or-later
import { useMemo, useState } from "react";
import { deriveInbox } from "../news/deriveInbox";
import { ClubScreen } from "../screens/ClubScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { InboxScreen } from "../screens/InboxScreen";
import { LeagueScreen } from "../screens/LeagueScreen";
import { MarketScreen } from "../screens/MarketScreen";
import { MatchCenterScreen } from "../screens/MatchCenterScreen";
import type { ClubSubId, GameScreenId, LeagueSubId } from "../state/types";
import type { SeasonView } from "../worker/messages";
import { Sidebar } from "./Sidebar";
import { TitleBar } from "./TitleBar";

export interface GameShellProps {
  season: SeasonView;
  busy: boolean;
  error: string | null;
  status: string | null;
  focusedClubId: string | null;
  onFocusClub: (id: string) => void;
  strategyByClubId: Record<string, string>;
  selectedFixtureId: string | null;
  onSelectFixture: (id: string) => void;
  /** Temporal advance — today advanceMatchday; later process calendar day. */
  onContinue: () => void;
  onPlayToEnd: () => void;
  onSave: () => void;
  onExport: () => void;
  onLobby: () => void;
  onBuyAthlete: (athleteId: string) => void;
  onSellAthlete: (athleteId: string) => void;
}

export function GameShell({
  season,
  busy,
  error,
  status,
  focusedClubId,
  onFocusClub,
  strategyByClubId,
  selectedFixtureId,
  onSelectFixture,
  onContinue,
  onPlayToEnd,
  onSave,
  onExport,
  onLobby,
  onBuyAthlete,
  onSellAthlete,
}: GameShellProps) {
  const [gameScreen, setGameScreen] = useState<GameScreenId>("home");
  const [leagueSub, setLeagueSub] = useState<LeagueSubId>("table");
  const [clubSub, setClubSub] = useState<ClubSubId>("squad");

  const canContinue = season.phase === "playing";
  const campaignEnded = season.phase === "ended";
  const inbox = useMemo(() => deriveInbox(season), [season]);

  const focusedClub = useMemo(
    () => season.clubs.find((club) => club.id === focusedClubId) ?? null,
    [season, focusedClubId],
  );

  const strategyId = focusedClubId
    ? (strategyByClubId[focusedClubId] ?? focusedClub?.strategyId ?? "balanced")
    : "balanced";

  const latestRound = season.lastPlayedRound;
  const latestFixtures = useMemo(() => {
    if (latestRound <= 0) return [];
    return season.fixtures.filter((fixture) => fixture.round === latestRound);
  }, [season.fixtures, latestRound]);

  const nextFixtures = useMemo(() => {
    if (season.phase !== "playing") return [];
    return season.fixtures.filter((fixture) => fixture.round === season.nextRound);
  }, [season]);

  const selectedFixture = useMemo(() => {
    return (
      season.fixtures.find((fixture) => fixture.id === selectedFixtureId) ??
      latestFixtures[0] ??
      null
    );
  }, [season.fixtures, selectedFixtureId, latestFixtures]);

  const pitchClubs = useMemo(() => {
    if (!selectedFixture) return null;
    const home = season.clubs.find((club) => club.id === selectedFixture.homeId);
    const away = season.clubs.find((club) => club.id === selectedFixture.awayId);
    if (!home || !away) return null;
    return { home, away };
  }, [season.clubs, selectedFixture]);

  return (
    <div className="app app-shell">
      <Sidebar
        active={gameScreen}
        onNavigate={setGameScreen}
        onLobby={onLobby}
        busy={busy}
        inboxCount={inbox.length}
      />
      <div className="shell-main">
        <TitleBar
          season={season}
          focusedClubId={focusedClubId}
          clubs={season.clubs}
          onFocusClub={onFocusClub}
          busy={busy}
          canContinue={canContinue}
          onContinue={onContinue}
          onPlayToEnd={onPlayToEnd}
          onSave={onSave}
          onExport={onExport}
        />

        {status ? <p className="status status-ok">{status}</p> : null}
        {error ? <p className="status error">{error}</p> : null}

        <div className="shell-content panel" key={gameScreen}>
          {gameScreen === "home" ? (
            <HomeScreen
              season={season}
              focusedClub={focusedClub}
              nextFixtures={nextFixtures}
              latestFixtures={latestFixtures}
              inboxCount={inbox.length}
              canContinue={canContinue}
              busy={busy}
              onContinue={onContinue}
              onOpenMatch={() => setGameScreen("match")}
              onOpenInbox={() => setGameScreen("inbox")}
            />
          ) : null}

          {gameScreen === "league" ? (
            <LeagueScreen
              season={season}
              sub={leagueSub}
              onSub={setLeagueSub}
              nextFixtures={nextFixtures}
              latestFixtures={latestFixtures}
              selectedFixture={selectedFixture}
              onSelectFixture={onSelectFixture}
              pitchClubs={pitchClubs}
              strategyByClubId={strategyByClubId}
              seed={season.seed}
              campaignEnded={campaignEnded}
            />
          ) : null}

          {gameScreen === "club" ? (
            <ClubScreen
              season={season}
              focusedClub={focusedClub}
              focusedClubId={focusedClubId}
              onFocusClub={onFocusClub}
              sub={clubSub}
              onSub={setClubSub}
              strategyId={strategyId}
            />
          ) : null}

          {gameScreen === "match" ? (
            <MatchCenterScreen
              season={season}
              nextFixtures={nextFixtures}
              selectedFixtureId={selectedFixtureId}
              onSelectFixture={onSelectFixture}
              strategyByClubId={strategyByClubId}
              seed={season.seed}
            />
          ) : null}

          {gameScreen === "market" ? (
            <MarketScreen
              season={season}
              focusedClub={focusedClub}
              focusedClubId={focusedClubId}
              onFocusClub={onFocusClub}
              busy={busy}
              onBuyAthlete={onBuyAthlete}
              onSellAthlete={onSellAthlete}
            />
          ) : null}

          {gameScreen === "inbox" ? <InboxScreen season={season} /> : null}
        </div>
      </div>
    </div>
  );
}
