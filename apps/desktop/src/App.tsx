// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useMemo, useRef, useState } from "react";
import type { DataPackV1 } from "@stadion-engine/data";
import {
  createFootballSaveGame,
  tacticsFromStrategyId,
  type FootballSavePayload,
} from "@stadion-engine/football";
import type { SaveMeta } from "@stadion-engine/kernel";
import { PitchView } from "./PitchView";
import { isTauriRuntime, packFromFileList, pickDataPackFolder } from "./pack/loadPackFolder";
import { LocalSaveGameRepository } from "./save/localRepository";
import { decodeStadionSave, encodeStadionSave, stadionDownloadName } from "./save/stadionFile";
import type { SeasonView, WorkerResponse } from "./worker/messages";
import SeasonWorker from "./worker/seasonWorker?worker";

type ScreenId = "lobby" | "game";
type TabId = "table" | "fixtures" | "lineup" | "tactics" | "results" | "market";

const TABS: { id: TabId; label: string }[] = [
  { id: "table", label: "Table" },
  { id: "fixtures", label: "Fixtures" },
  { id: "lineup", label: "Line-up" },
  { id: "tactics", label: "Tactics" },
  { id: "results", label: "Results" },
  { id: "market", label: "Market" },
];

function formatMoney(value: number): string {
  return value.toLocaleString("en-US");
}

function seasonMetaLabel(season: SeasonView): string {
  const played = season.phase === "ended" ? season.totalRounds : season.lastPlayedRound;
  const pack = season.packName ? ` · ${season.packName}` : "";
  return `Season ${season.seasonYear} · Round ${played} / ${season.totalRounds} · ${season.phase}${pack}`;
}

export function App() {
  const workerRef = useRef<Worker | null>(null);
  const saveRepoRef = useRef(new LocalSaveGameRepository());
  const pendingEnterGame = useRef(false);
  const [screen, setScreen] = useState<ScreenId>("lobby");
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
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const [dataPack, setDataPack] = useState<DataPackV1 | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const packInputRef = useRef<HTMLInputElement | null>(null);

  function refreshSaves() {
    setSaves(saveRepoRef.current.list());
  }

  function currentSaveGame() {
    if (!season || !savePayload) return null;
    return createFootballSaveGame({
      id: crypto.randomUUID(),
      seed: season.seed,
      label: seasonMetaLabel(season),
      payload: savePayload,
    });
  }

  function applyWorkerOk(
    data: Extract<WorkerResponse, { type: "ok" }>,
    options?: { resetSelection?: boolean },
  ) {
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

    const focusRound = data.season.lastPlayedRound;
    const focusFixture =
      data.season.fixtures.find(
        (fixture) => fixture.round === focusRound && fixture.homeScore !== null,
      ) ?? data.season.fixtures.find((fixture) => fixture.homeScore !== null);

    if (options?.resetSelection) {
      const firstClub = data.season.clubs[0];
      setSelectedClubId(firstClub?.id ?? null);
      setSelectedFixtureId(focusFixture?.id ?? null);
      setTab("table");
      return;
    }

    setSelectedClubId((current) =>
      current && data.season.clubs.some((club) => club.id === current)
        ? current
        : (data.season.clubs[0]?.id ?? null),
    );
    setSelectedFixtureId(focusFixture?.id ?? null);
  }

  useEffect(() => {
    const worker = new SeasonWorker();
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      setBusy(false);
      const data = event.data;
      if (data.type === "error") {
        pendingEnterGame.current = false;
        setError(data.message);
        return;
      }
      const entering = pendingEnterGame.current;
      pendingEnterGame.current = false;
      applyWorkerOk(data, { resetSelection: entering });
      if (entering) setScreen("game");
    };
    worker.onerror = (event) => {
      pendingEnterGame.current = false;
      setBusy(false);
      setError(event.message || "Worker failed");
    };

    refreshSaves();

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

  const latestRound = season?.lastPlayedRound ?? 0;

  const latestFixtures = useMemo(() => {
    if (!season || latestRound <= 0) return [];
    return season.fixtures.filter((fixture) => fixture.round === latestRound);
  }, [season, latestRound]);

  const nextFixtures = useMemo(() => {
    if (!season || season.phase !== "playing") return [];
    return season.fixtures.filter((fixture) => fixture.round === season.nextRound);
  }, [season]);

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

  const campaignActive = Boolean(season && season.phase === "playing");
  const campaignEnded = Boolean(season && season.phase === "ended");

  function startCampaign(overrides?: Record<string, string>) {
    if (!workerRef.current || busy) return;
    pendingEnterGame.current = true;
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({
      type: "startCampaign",
      seed,
      teams: dataPack?.teams.length ?? teams,
      strategyByClubId: overrides ?? strategyByClubId,
      ...(dataPack ? { pack: dataPack } : {}),
    });
  }

  async function handlePickDataPack() {
    if (busy) return;
    if (!isTauriRuntime()) {
      // Browser fallback: pick the pack files (manifest + csv/json) together.
      packInputRef.current?.click();
      return;
    }
    try {
      const pack = await pickDataPackFolder();
      if (!pack) return;
      setDataPack(pack);
      setTeams(pack.teams.length);
      setError(null);
      setStatus(`Data pack ready: ${pack.manifest.name} (${pack.teams.length} clubs)`);
    } catch (err) {
      setDataPack(null);
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handlePackFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    try {
      const pack = await packFromFileList(fileList);
      setDataPack(pack);
      setTeams(pack.teams.length);
      setError(null);
      setStatus(`Data pack ready: ${pack.manifest.name} (${pack.teams.length} clubs)`);
    } catch (err) {
      setDataPack(null);
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function clearDataPack() {
    setDataPack(null);
    setStatus("Using generated clubs again");
  }

  function advanceMatchday() {
    if (!workerRef.current || busy || !campaignActive) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({ type: "advanceMatchday" });
  }

  function playToEnd() {
    if (!workerRef.current || busy || !campaignActive) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({
      type: "advanceMatchdays",
      count: Math.max(season?.totalRounds ?? 1, 1) * 2,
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
      pendingEnterGame.current = true;
      setBusy(true);
      setError(null);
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

  function handleLoad(id: string) {
    if (!workerRef.current || busy) return;
    const game = saveRepoRef.current.load<FootballSavePayload>(id);
    if (!game) {
      setError("Save not found");
      return;
    }
    pendingEnterGame.current = true;
    setBusy(true);
    setError(null);
    setStatus(`Loaded “${game.meta.label ?? game.meta.id}”`);
    workerRef.current.postMessage({
      type: "load",
      seed: game.meta.seed,
      teams: game.payload.universe.participants.length,
      payload: game.payload,
    });
  }

  function handleDelete(id: string) {
    saveRepoRef.current.delete(id);
    refreshSaves();
  }

  function returnToLobby() {
    setScreen("lobby");
    setSeason(null);
    setSavePayload(null);
    setStatus(null);
    setError(null);
    setBusy(false);
    pendingEnterGame.current = false;
    refreshSaves();
  }

  if (screen === "lobby") {
    return (
      <div className="app app-lobby">
        <section className="lobby-hero" aria-label="Lobby">
          <img className="lobby-mark" src="/brand-mark.png" alt="" width={96} height={96} />
          <h1 className="lobby-title">Stadion Engine</h1>
          <p className="lobby-tagline">Watch the league unfold — or resume a saved campaign.</p>

          <div className="lobby-setup" aria-label="New campaign setup">
            <div className="field">
              <label htmlFor="lobby-seed">Seed</label>
              <input
                id="lobby-seed"
                type="number"
                value={seed}
                onChange={(event) => setSeed(Number(event.target.value) || 0)}
              />
            </div>
            <div className="field">
              <label htmlFor="lobby-teams">Teams</label>
              <input
                id="lobby-teams"
                type="number"
                min={2}
                max={24}
                value={teams}
                disabled={dataPack !== null}
                onChange={(event) => setTeams(Math.max(2, Number(event.target.value) || 2))}
              />
            </div>
            <button
              className="btn btn-secondary"
              type="button"
              disabled={busy}
              onClick={() => void handlePickDataPack()}
            >
              Load data pack…
            </button>
            {dataPack ? (
              <button
                className="btn btn-secondary"
                type="button"
                disabled={busy}
                onClick={clearDataPack}
              >
                Clear pack
              </button>
            ) : null}
          </div>

          {dataPack ? (
            <p className="lobby-pack muted">
              Pack: <strong>{dataPack.manifest.name}</strong> · {dataPack.teams.length} clubs ·{" "}
              {dataPack.manifest.license}
            </p>
          ) : (
            <p className="lobby-pack muted">No pack — New campaign generates fictional clubs.</p>
          )}

          <div className="lobby-cta">
            <button className="btn" type="button" onClick={() => startCampaign()} disabled={busy}>
              {busy ? "Starting…" : dataPack ? "New campaign from pack" : "New campaign"}
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              disabled={busy}
              onClick={() => importInputRef.current?.click()}
            >
              Import .stadion
            </button>
          </div>

          {error ? <p className="status error">{error}</p> : null}
          {status ? <p className="status status-ok">{status}</p> : null}
        </section>

        <section className="lobby-saves panel" aria-label="Saved games">
          <h2 className="lobby-saves-title">Continue</h2>
          {saves.length === 0 ? (
            <p className="muted">No saves yet. Start a campaign, then Save from inside the game.</p>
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

        <input
          ref={packInputRef}
          className="visually-hidden"
          type="file"
          multiple
          accept=".json,.csv,application/json,text/csv,text/plain"
          onChange={(event) => {
            const files = event.target.files;
            event.target.value = "";
            void handlePackFiles(files);
          }}
        />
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
      </div>
    );
  }

  return (
    <div className="app">
      <header className="brand-bar">
        <img className="brand-mark" src="/brand-mark.png" alt="" width={56} height={56} />
        <div className="brand-copy">
          <h1>Stadion Engine</h1>
          <p>{season ? seasonMetaLabel(season) : "Observer campaign"}</p>
        </div>
        <button
          className="btn btn-secondary brand-lobby-btn"
          type="button"
          onClick={returnToLobby}
          disabled={busy}
        >
          Lobby
        </button>
      </header>

      <section className="controls" aria-label="Season controls">
        <button
          className="btn"
          type="button"
          onClick={advanceMatchday}
          disabled={busy || !campaignActive}
        >
          {busy ? "Working…" : "Advance matchday"}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={playToEnd}
          disabled={busy || !campaignActive}
        >
          Play to end
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={handleSave}
          disabled={busy || !season || !savePayload}
        >
          Save
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => void handleExport()}
          disabled={busy || !season || !savePayload}
        >
          Export
        </button>
      </section>

      {status ? <p className="status status-ok">{status}</p> : null}
      {error ? <p className="status error">{error}</p> : null}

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
          {!season && !error ? (
            <p className="empty">{busy ? "Loading…" : "No campaign loaded."}</p>
          ) : null}

          {season && tab === "table" ? (
            <>
              <p className="meta">{seasonMetaLabel(season)}</p>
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

          {season && tab === "fixtures" ? (
            <div className="fixtures-layout">
              {campaignEnded ? (
                <p className="empty">Season finished — no upcoming matchday.</p>
              ) : (
                <>
                  <p className="meta">
                    Next matchday · Round {season.nextRound} / {season.totalRounds}
                    {nextFixtures.length === 0 ? " — no fixtures scheduled" : ""}
                  </p>
                  <ul className="fixtures-list" aria-label="Next matchday fixtures">
                    {nextFixtures.map((fixture) => (
                      <li className="fixture-row" key={fixture.id}>
                        <span className="muted">R{fixture.round}</span>
                        <span className="fixture-home">{fixture.homeName}</span>
                        <span className="fixture-vs muted">vs</span>
                        <span className="fixture-away">{fixture.awayName}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="muted fixtures-hint">
                    Advance matchday to play these fixtures. Results appear under Results.
                  </p>
                </>
              )}
            </div>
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
              <p className="status">
                Strategy presets are read-only mid-campaign. Return to Lobby to start a new campaign
                with overrides.
              </p>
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
              <p className="muted">Active preset: {selectedStrategy}</p>
            </div>
          ) : null}

          {season && tab === "results" ? (
            <div className="results-layout">
              <div className="results-side">
                <p className="meta">
                  {latestRound <= 0
                    ? "No matches played yet — advance a matchday"
                    : `Round ${latestRound}${campaignEnded ? " (final)" : ""} — pick a fixture`}
                </p>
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
