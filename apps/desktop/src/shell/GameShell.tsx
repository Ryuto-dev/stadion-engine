// SPDX-License-Identifier: AGPL-3.0-or-later
import { useCallback, useEffect, useMemo, useState } from "react";
import { CommandPalette } from "../commands/CommandPalette";
import type { CommandId } from "../commands/registry";
import { useLocale } from "../i18n/LocaleProvider";
import { deriveInbox } from "../news/deriveInbox";
import { ClubScreen } from "../screens/ClubScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { InboxScreen } from "../screens/InboxScreen";
import { LeagueScreen } from "../screens/LeagueScreen";
import { MarketScreen } from "../screens/MarketScreen";
import { MatchCenterScreen } from "../screens/MatchCenterScreen";
import type { ClubSubId, GameScreenId, LeagueSubId } from "../state/types";
import type { LineupSlotView, SeasonView } from "../worker/messages";
import { ControlBar } from "./ControlBar";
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
  /** Temporal advance — one calendar day. */
  onContinue: () => void;
  onPlayToEnd: () => void;
  onPlayMatch?: () => void;
  onSave: () => void;
  onExport: () => void;
  onLobby: () => void;
  onSetClubTactics: (clubId: string, strategyId: string) => void;
  onSetClubLineup: (clubId: string, slots: LineupSlotView[]) => void;
  onBuyAthlete: (athleteId: string) => void;
  onSellAthlete: (athleteId: string) => void;
}

const NAV_BY_COMMAND: Partial<Record<CommandId, GameScreenId>> = {
  "nav.home": "home",
  "nav.league": "league",
  "nav.club": "club",
  "nav.match": "match",
  "nav.market": "market",
  "nav.inbox": "inbox",
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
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
  onPlayMatch,
  onSave,
  onExport,
  onLobby,
  onSetClubTactics,
  onSetClubLineup,
  onBuyAthlete,
  onSellAthlete,
}: GameShellProps) {
  const { t, locale } = useLocale();
  const [gameScreen, setGameScreen] = useState<GameScreenId>("home");
  const [leagueSub, setLeagueSub] = useState<LeagueSubId>("table");
  const [clubSub, setClubSub] = useState<ClubSubId>("squad");
  const [paletteOpen, setPaletteOpen] = useState(false);

  const canContinue = season.phase === "playing";
  const campaignEnded = season.phase === "ended";
  const inbox = useMemo(() => deriveInbox(season, t), [season, t, locale]);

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
    const today = season.fixtures.filter(
      (fixture) =>
        fixture.homeScore === null &&
        (fixture.scheduledOn === season.currentDate || fixture.round === season.nextRound),
    );
    if (today.length > 0) return today;
    return season.fixtures
      .filter(
        (fixture) =>
          fixture.homeScore === null &&
          fixture.scheduledOn !== undefined &&
          fixture.scheduledOn >= season.currentDate,
      )
      .sort((a, b) => (a.scheduledOn ?? "").localeCompare(b.scheduledOn ?? "") || a.round - b.round)
      .slice(0, Math.max(season.teams / 2, 1));
  }, [season]);

  /** Next few matchdays with dates — for League → Fixtures calendar view. */
  const upcomingFixtures = useMemo(() => {
    if (season.phase !== "playing") return [];
    return season.fixtures
      .filter(
        (fixture) =>
          fixture.homeScore === null &&
          fixture.scheduledOn !== undefined &&
          fixture.scheduledOn >= season.currentDate,
      )
      .sort((a, b) => (a.scheduledOn ?? "").localeCompare(b.scheduledOn ?? "") || a.round - b.round)
      .slice(0, Math.max(season.teams, 6) * 2);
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

  const runCommand = useCallback(
    (id: CommandId) => {
      switch (id) {
        case "continue":
          if (!busy && canContinue) onContinue();
          return;
        case "playMatch":
          if (!busy && canContinue && onPlayMatch) onPlayMatch();
          return;
        case "playToEnd":
          if (!busy && canContinue) onPlayToEnd();
          return;
        case "save":
          if (!busy) onSave();
          return;
        case "export":
          if (!busy) onExport();
          return;
        case "palette.open":
          setPaletteOpen(true);
          return;
        case "lobby":
          if (!busy) onLobby();
          return;
        default: {
          const screen = NAV_BY_COMMAND[id];
          if (screen) setGameScreen(screen);
        }
      }
    },
    [busy, canContinue, onContinue, onExport, onLobby, onPlayMatch, onPlayToEnd, onSave],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const meta = event.ctrlKey || event.metaKey;
      if (meta && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
        return;
      }
      if (paletteOpen) return;
      if (isTypingTarget(event.target)) return;

      if (event.key === " " && !meta && !event.altKey) {
        event.preventDefault();
        runCommand("continue");
        return;
      }
      if (meta && event.key === "Enter") {
        event.preventDefault();
        if (onPlayMatch && season.managedClubId) runCommand("playMatch");
        else runCommand("continue");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onPlayMatch, paletteOpen, runCommand, season.managedClubId]);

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
          onOpenPalette={() => setPaletteOpen(true)}
        />

        <div className="shell-content panel" key={gameScreen}>
          {gameScreen === "home" ? (
            <HomeScreen
              season={season}
              focusedClub={focusedClub}
              nextFixtures={nextFixtures}
              latestFixtures={latestFixtures}
              inboxCount={inbox.length}
              onOpenMatch={() => setGameScreen("match")}
              onOpenInbox={() => setGameScreen("inbox")}
            />
          ) : null}

          {gameScreen === "league" ? (
            <LeagueScreen
              season={season}
              sub={leagueSub}
              onSub={setLeagueSub}
              nextFixtures={upcomingFixtures}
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
              managedClubId={season.managedClubId}
              sub={clubSub}
              onSub={setClubSub}
              strategyId={strategyId}
              onSetTactics={onSetClubTactics}
              onSetLineup={onSetClubLineup}
              busy={busy}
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
              managedClubId={season.managedClubId}
              focusedClub={focusedClub}
              busy={busy}
              canContinue={canContinue}
              onPlayMatch={onPlayMatch}
              onSetTactics={onSetClubTactics}
              onSetLineup={onSetClubLineup}
              strategyId={strategyId}
            />
          ) : null}

          {gameScreen === "market" ? (
            <MarketScreen
              season={season}
              focusedClub={focusedClub}
              focusedClubId={focusedClubId}
              onFocusClub={onFocusClub}
              managedClubId={season.managedClubId}
              busy={busy}
              onBuyAthlete={onBuyAthlete}
              onSellAthlete={onSellAthlete}
            />
          ) : null}

          {gameScreen === "inbox" ? <InboxScreen season={season} /> : null}
        </div>

        <ControlBar
          season={season}
          busy={busy}
          error={error}
          status={status}
          canContinue={canContinue}
          onContinue={onContinue}
          onPlayToEnd={onPlayToEnd}
          {...(onPlayMatch ? { onPlayMatch } : {})}
          onSave={onSave}
          onExport={onExport}
        />
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onRun={runCommand} />
    </div>
  );
}
