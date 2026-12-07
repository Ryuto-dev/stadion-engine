// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useMemo, useRef, useState } from "react";
import { FOOTBALL_STRATEGY_PRESETS, tacticsFromStrategyId } from "@stadion-engine/football";
import { PitchView } from "./PitchView";
import type { SeasonView, WorkerResponse } from "./worker/messages";
import SeasonWorker from "./worker/seasonWorker?worker";

type TabId = "table" | "lineup" | "tactics" | "results";

const TABS: { id: TabId; label: string }[] = [
  { id: "table", label: "Table" },
  { id: "lineup", label: "Line-up" },
  { id: "tactics", label: "Tactics" },
  { id: "results", label: "Results" },
];

const STRATEGY_OPTIONS = Object.keys(FOOTBALL_STRATEGY_PRESETS);

export function App() {
  const workerRef = useRef<Worker | null>(null);
  const [seed, setSeed] = useState(42);
  const [teams, setTeams] = useState(12);
  const [tab, setTab] = useState<TabId>("table");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [season, setSeason] = useState<SeasonView | null>(null);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [strategyByClubId, setStrategyByClubId] = useState<Record<string, string>>({});
  const [selectedFixtureId, setSelectedFixtureId] = useState<string | null>(null);

  useEffect(() => {
    const worker = new SeasonWorker();
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      setBusy(false);
      const data = event.data;
      if (data.type === "error") {
        setError(data.message);
        return;
      }
      setError(null);
      setSeason(data.season);
      const nextStrategies: Record<string, string> = {};
      for (const club of data.season.clubs) {
        nextStrategies[club.id] = club.strategyId;
      }
      setStrategyByClubId(nextStrategies);
      const firstClub = data.season.clubs[0];
      setSelectedClubId(firstClub?.id ?? null);
      const lastRound = Math.max(...data.season.fixtures.map((fixture) => fixture.round), 0);
      const lastFixture = data.season.fixtures.find((fixture) => fixture.round === lastRound);
      setSelectedFixtureId(lastFixture?.id ?? null);
      setTab("table");
    };
    worker.onerror = (event) => {
      setBusy(false);
      setError(event.message || "Worker failed");
    };

    // Land in the season immediately — not an empty launcher screen.
    setBusy(true);
    worker.postMessage({
      type: "simulate",
      seed: 42,
      teams: 12,
      strategyByClubId: {},
    });

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const selectedClub = useMemo(
    () => season?.clubs.find((club) => club.id === selectedClubId) ?? null,
    [season, selectedClubId],
  );

  const selectedStrategy = selectedClubId
    ? (strategyByClubId[selectedClubId] ?? selectedClub?.strategyId ?? "balanced")
    : "balanced";
  const tacticsDraft = useMemo(() => tacticsFromStrategyId(selectedStrategy), [selectedStrategy]);

  const latestRound = useMemo(() => {
    if (!season) return 0;
    return Math.max(...season.fixtures.map((fixture) => fixture.round), 0);
  }, [season]);

  const latestFixtures = useMemo(() => {
    if (!season) return [];
    return season.fixtures.filter((fixture) => fixture.round === latestRound);
  }, [season, latestRound]);

  const selectedFixture = useMemo(() => {
    if (!season) return null;
    return (
      season.fixtures.find((fixture) => fixture.id === selectedFixtureId) ??
      latestFixtures[0] ??
      null
    );
  }, [latestFixtures, season, selectedFixtureId]);

  const pitchClubs = useMemo(() => {
    if (!season || !selectedFixture) return null;
    const home = season.clubs.find((club) => club.id === selectedFixture.homeId);
    const away = season.clubs.find((club) => club.id === selectedFixture.awayId);
    if (!home || !away) return null;
    return { home, away };
  }, [season, selectedFixture]);

  function simulate(overrides?: Record<string, string>) {
    if (!workerRef.current || busy) return;
    setBusy(true);
    setError(null);
    workerRef.current.postMessage({
      type: "simulate",
      seed,
      teams,
      strategyByClubId: overrides ?? strategyByClubId,
    });
  }

  return (
    <div className="app">
      <header className="brand-bar">
        <img className="brand-mark" src="/brand-mark.png" alt="" width={56} height={56} />
        <div className="brand-copy">
          <h1>Stadion Engine</h1>
          <p>Play a seeded season. Table, line-up, tactics, match.</p>
        </div>
      </header>

      <section className="controls" aria-label="Season controls">
        <div className="field field-secondary">
          <label htmlFor="seed">Seed</label>
          <input
            id="seed"
            type="number"
            value={seed}
            onChange={(event) => setSeed(Number(event.target.value) || 0)}
          />
        </div>
        <div className="field field-secondary">
          <label htmlFor="teams">Teams</label>
          <input
            id="teams"
            type="number"
            min={2}
            max={24}
            value={teams}
            onChange={(event) => setTeams(Math.max(2, Number(event.target.value) || 2))}
          />
        </div>
        <button className="btn" type="button" onClick={() => simulate()} disabled={busy}>
          {busy ? "Playing…" : "Play season"}
        </button>
      </section>

      <section className="view-shell panel">
        <div className="tabs" role="tablist" aria-label="Views">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="tab"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="view-body" key={season ? tab : "empty"}>
          {error ? <p className="status error">{error}</p> : null}
          {!season && !error ? (
            <p className="empty">{busy ? "Loading season…" : "Hit Play season to open the table and fixtures."}</p>
          ) : null}

          {season && tab === "table" ? (
            <>
              <p className="meta">
                Seed {season.seed} · {season.teams} teams · season {season.seasonYear}
              </p>
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Club</th>
                    <th>P</th>
                    <th>W</th>
                    <th>D</th>
                    <th>L</th>
                    <th>GF</th>
                    <th>GA</th>
                    <th>GD</th>
                    <th>Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {season.standings.map((row, index) => {
                    const gd = row.scoreFor - row.scoreAgainst;
                    return (
                      <tr key={row.participantId}>
                        <td>{index + 1}</td>
                        <td>{row.name}</td>
                        <td>{row.played}</td>
                        <td>{row.won}</td>
                        <td>{row.drawn}</td>
                        <td>{row.lost}</td>
                        <td>{row.scoreFor}</td>
                        <td>{row.scoreAgainst}</td>
                        <td>{gd}</td>
                        <td className="pts">{row.points}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          ) : null}

          {season && tab === "lineup" ? (
            <>
              <div className="field club-picker">
                <label htmlFor="club">Club</label>
                <select
                  id="club"
                  value={selectedClubId ?? ""}
                  onChange={(event) => setSelectedClubId(event.target.value)}
                >
                  {season.clubs.map((club) => (
                    <option key={club.id} value={club.id}>
                      {club.name}
                    </option>
                  ))}
                </select>
              </div>
              {selectedClub ? (
                <div className="lineup-grid">
                  {selectedClub.lineup.map((player) => (
                    <div className="lineup-row" key={`${player.athleteId}-${player.position}`}>
                      <span className="pos">{player.position}</span>
                      <span>{player.name}</span>
                      <span className="muted">CA {player.currentAbility}</span>
                      <span className="muted">form {player.form.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}

          {season && tab === "tactics" ? (
            <div className="tactics-card">
              <p className="status">Change preset, then apply to replay the season.</p>
              <div className="field club-picker">
                <label htmlFor="tactics-club">Club</label>
                <select
                  id="tactics-club"
                  value={selectedClubId ?? ""}
                  onChange={(event) => setSelectedClubId(event.target.value)}
                >
                  {season.clubs.map((club) => (
                    <option key={club.id} value={club.id}>
                      {club.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="strategy">Strategy preset</label>
                <select
                  id="strategy"
                  value={selectedStrategy}
                  onChange={(event) => {
                    if (!selectedClubId) return;
                    setStrategyByClubId((current) => ({
                      ...current,
                      [selectedClubId]: event.target.value,
                    }));
                  }}
                >
                  {STRATEGY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="tactics-meters">
                {(
                  [
                    ["Mentality", tacticsDraft.mentality],
                    ["Pressing", tacticsDraft.pressing],
                    ["Defensive line", tacticsDraft.defensiveLine],
                    ["Width", tacticsDraft.width],
                  ] as const
                ).map(([label, value]) => (
                  <div className="tactic-meter" key={label}>
                    <div className="tactic-meter-label">
                      <span>{label}</span>
                      <span>{value}</span>
                    </div>
                    <div className="tactic-meter-track" aria-hidden="true">
                      <div className="tactic-meter-fill" style={{ width: `${value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <button
                className="btn"
                type="button"
                disabled={busy}
                onClick={() => simulate(strategyByClubId)}
              >
                {busy ? "Playing…" : "Apply & replay"}
              </button>
            </div>
          ) : null}

          {season && tab === "results" ? (
            <div className="results-layout">
              <div className="results-side">
                <p className="meta">Final round ({latestRound}) — pick a fixture to watch</p>
                <div className="results-list">
                  {latestFixtures.map((fixture) => (
                    <button
                      type="button"
                      className={`result-row result-button${selectedFixture?.id === fixture.id ? " selected" : ""}`}
                      key={fixture.id}
                      onClick={() => setSelectedFixtureId(fixture.id)}
                    >
                      <span className="muted">R{fixture.round}</span>
                      <span>{fixture.homeName}</span>
                      <strong>
                        {fixture.homeScore ?? "-"}–{fixture.awayScore ?? "-"}
                      </strong>
                      <span>{fixture.awayName}</span>
                    </button>
                  ))}
                </div>
              </div>
              {selectedFixture && pitchClubs ? (
                <PitchView
                  homeName={selectedFixture.homeName}
                  awayName={selectedFixture.awayName}
                  homeStrategy={strategyByClubId[pitchClubs.home.id] ?? pitchClubs.home.strategyId}
                  awayStrategy={strategyByClubId[pitchClubs.away.id] ?? pitchClubs.away.strategyId}
                  homeLineup={pitchClubs.home.lineup}
                  awayLineup={pitchClubs.away.lineup}
                  seed={seed + selectedFixture.round * 97}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
