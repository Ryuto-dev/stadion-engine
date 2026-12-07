// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useMemo, useRef, useState } from "react";
import {
  createFootballSaveGame,
  FOOTBALL_STRATEGY_PRESETS,
  tacticsFromStrategyId,
  type FootballSavePayload,
} from "@stadion-engine/football";
import type { SaveMeta } from "@stadion-engine/kernel";
import { PitchView } from "./PitchView";
import { LocalSaveGameRepository } from "./save/localRepository";
import { decodeStadionSave, encodeStadionSave, stadionDownloadName } from "./save/stadionFile";
import type { SeasonView, WorkerResponse } from "./worker/messages";
import SeasonWorker from "./worker/seasonWorker?worker";

type TabId = "table" | "lineup" | "tactics" | "results" | "market";

const TABS: { id: TabId; label: string }[] = [
  { id: "table", label: "Table" },
  { id: "lineup", label: "Line-up" },
  { id: "tactics", label: "Tactics" },
  { id: "results", label: "Results" },
  { id: "market", label: "Market" },
];

const STRATEGY_OPTIONS = Object.keys(FOOTBALL_STRATEGY_PRESETS);

function formatMoney(value: number): string {
  return value.toLocaleString("en-US");
}

export function App() {
  const workerRef = useRef<Worker | null>(null);
  const saveRepoRef = useRef(new LocalSaveGameRepository());
  const [seed, setSeed] = useState(42);
  const [teams, setTeams] = useState(12);
  const [tab, setTab] = useState<TabId>("table");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [season, setSeason] = useState<SeasonView | null>(null);
  const [savePayload, setSavePayload] = useState<FootballSavePayload | null>(null);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [strategyByClubId, setStrategyByClubId] = useState<Record<string, string>>({});
  const [selectedFixtureId, setSelectedFixtureId] = useState<string | null>(null);
  const [showLoadPanel, setShowLoadPanel] = useState(false);
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  function refreshSaves() {
    setSaves(saveRepoRef.current.list());
  }

  function currentSaveGame() {
    if (!season || !savePayload) return null;
    return createFootballSaveGame({
      id: crypto.randomUUID(),
      seed: season.seed,
      label: `Season ${season.seasonYear} · seed ${season.seed}`,
      result: {
        universe: savePayload.universe,
        standings: savePayload.standings,
        fixtures: savePayload.fixtures,
        marketEvents: savePayload.marketEvents ?? [],
        averageCurrentAbility: 0,
      },
    });
  }

  function applyWorkerOk(data: Extract<WorkerResponse, { type: "ok" }>) {
    setError(null);
    setSeason(data.season);
    setSavePayload(data.savePayload);
    setSeed(data.season.seed);
    setTeams(data.season.teams);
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
  }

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
      applyWorkerOk(data);
    };
    worker.onerror = (event) => {
      setBusy(false);
      setError(event.message || "Worker failed");
    };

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

  const clubMarketEvents = useMemo(() => {
    if (!season || !selectedClubId) return [];
    return season.marketEvents.filter(
      (event) => event.fromId === selectedClubId || event.toId === selectedClubId,
    );
  }, [season, selectedClubId]);

  function simulate(overrides?: Record<string, string>) {
    if (!workerRef.current || busy) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({
      type: "simulate",
      seed,
      teams,
      strategyByClubId: overrides ?? strategyByClubId,
    });
  }

  function handleSave() {
    const game = currentSaveGame();
    if (!game) return;
    try {
      saveRepoRef.current.save(game);
      refreshSaves();
      setStatus(`Saved “${game.meta.label ?? game.meta.id}”`);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handleExport() {
    const game = currentSaveGame();
    if (!game) return;
    try {
      const bytes = await encodeStadionSave(game);
      const blob = new Blob([Uint8Array.from(bytes)], { type: "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = stadionDownloadName(game);
      anchor.click();
      URL.revokeObjectURL(url);
      setStatus(`Exported ${anchor.download}`);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handleImportFile(file: File) {
    if (!workerRef.current || busy) return;
    try {
      const buffer = new Uint8Array(await file.arrayBuffer());
      const game = await decodeStadionSave(buffer);
      saveRepoRef.current.save(game);
      refreshSaves();
      setBusy(true);
      setError(null);
      setShowLoadPanel(false);
      workerRef.current.postMessage({
        type: "load",
        seed: game.meta.seed,
        teams: game.payload.universe.participants.length,
        payload: game.payload,
      });
      setStatus(`Imported “${game.meta.label ?? game.meta.id}”`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function openLoadPanel() {
    refreshSaves();
    setShowLoadPanel((open) => !open);
  }

  function handleLoad(id: string) {
    if (!workerRef.current || busy) return;
    const game = saveRepoRef.current.load<FootballSavePayload>(id);
    if (!game) {
      setError("Save not found");
      return;
    }
    setBusy(true);
    setError(null);
    setStatus(null);
    setShowLoadPanel(false);
    workerRef.current.postMessage({
      type: "load",
      seed: game.meta.seed,
      teams: game.payload.universe.participants.length,
      payload: game.payload,
    });
    setStatus(`Loaded “${game.meta.label ?? game.meta.id}”`);
  }

  function handleDelete(id: string) {
    saveRepoRef.current.delete(id);
    refreshSaves();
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
        <button
          className="btn btn-secondary"
          type="button"
          onClick={handleSave}
          disabled={busy || !season || !savePayload}
        >
          Save
        </button>
        <button className="btn btn-secondary" type="button" onClick={openLoadPanel} disabled={busy}>
          {showLoadPanel ? "Hide saves" : "Load…"}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => void handleExport()}
          disabled={busy || !season || !savePayload}
        >
          Export
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => importInputRef.current?.click()}
          disabled={busy}
        >
          Import
        </button>
        <input
          ref={importInputRef}
          className="visually-hidden"
          type="file"
          accept=".stadion,application/octet-stream"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void handleImportFile(file);
          }}
        />
      </section>

      {showLoadPanel ? (
        <section className="save-panel panel" aria-label="Saved games">
          {saves.length === 0 ? (
            <p className="muted">No saves yet. Play a season, then Save.</p>
          ) : (
            <ul className="save-list">
              {saves.map((entry) => (
                <li key={entry.id} className="save-row">
                  <div>
                    <strong>{entry.label ?? entry.id}</strong>
                    <p className="muted">
                      seed {entry.seed} · {new Date(entry.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="save-actions">
                    <button
                      className="btn btn-compact"
                      type="button"
                      disabled={busy}
                      onClick={() => handleLoad(entry.id)}
                    >
                      Load
                    </button>
                    <button
                      className="btn btn-compact btn-secondary"
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {status ? <p className="status status-ok">{status}</p> : null}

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
            <p className="empty">
              {busy ? "Loading season…" : "Hit Play season to open the table and fixtures."}
            </p>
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

          {season && tab === "market" ? (
            <div className="market-layout">
              <div className="field club-picker">
                <label htmlFor="market-club">Club</label>
                <select
                  id="market-club"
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
                <>
                  <div className="finance-strip" aria-label="Club finances">
                    <div>
                      <span className="muted">Balance</span>
                      <strong className="finance-value">{formatMoney(selectedClub.balance)}</strong>
                    </div>
                    <div>
                      <span className="muted">Transfer budget</span>
                      <strong className="finance-value">
                        {formatMoney(selectedClub.transferBudget)}
                      </strong>
                    </div>
                    <div>
                      <span className="muted">Wage budget</span>
                      <strong className="finance-value">
                        {formatMoney(selectedClub.wageBudget)}
                      </strong>
                    </div>
                  </div>
                  <p className="meta">
                    Window activity for {selectedClub.name} ({clubMarketEvents.length} events) ·
                    league total {season.marketEvents.length}
                  </p>
                  {clubMarketEvents.length === 0 ? (
                    <p className="empty">No transfers or renewals involving this club.</p>
                  ) : (
                    <ul className="market-list">
                      {clubMarketEvents.map((event, index) => (
                        <li
                          key={`${event.kind}-${event.athleteId}-${index}`}
                          className="market-row"
                        >
                          <span className="pos">{event.kind}</span>
                          <span>{event.detail}</span>
                          {event.fee !== undefined ? (
                            <span className="pts">{formatMoney(event.fee)}</span>
                          ) : event.wage !== undefined ? (
                            <span className="muted">wage {formatMoney(event.wage)}</span>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
