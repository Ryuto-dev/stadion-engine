// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useMemo, useRef, useState } from "react";
import type { DataPackV1 } from "@stadion-engine/data";
import {
  createFootballSaveGame,
  generateFootballUniverse,
  type FootballSavePayload,
} from "@stadion-engine/football";
import { createRng, type SaveMeta } from "@stadion-engine/kernel";
import { useLocale } from "./i18n/LocaleProvider";
import { isTauriRuntime, packFromFileList, pickDataPackFolder } from "./pack/loadPackFolder";
import { LocalSaveGameRepository } from "./save/localRepository";
import { decodeStadionSave, encodeStadionSave, stadionDownloadName } from "./save/stadionFile";
import { LobbyScreen, type LobbyCampaignMode } from "./screens/LobbyScreen";
import { GameShell } from "./shell/GameShell";
import { applySkinPack, clearPersistedSkin, restorePersistedSkin } from "./skin/applySkin";
import { pickSkinFolder, skinPackFromFileList } from "./skin/loadSkinFolder";
import { seasonMetaParams, type AppScreenId } from "./state/types";
import type { LineupSlotView, SeasonView, WorkerResponse } from "./worker/messages";
import SeasonWorker from "./worker/seasonWorker?worker";

export function App() {
  const { t } = useLocale();
  const workerRef = useRef<Worker | null>(null);
  const saveRepoRef = useRef(new LocalSaveGameRepository());
  const pendingEnterGame = useRef(false);
  const pendingMarketStatus = useRef<string | null>(null);
  const [screen, setScreen] = useState<AppScreenId>("lobby");
  const [seed, setSeed] = useState(42);
  const [teams, setTeams] = useState(12);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [season, setSeason] = useState<SeasonView | null>(null);
  const [savePayload, setSavePayload] = useState<FootballSavePayload | null>(null);
  const [focusedClubId, setFocusedClubId] = useState<string | null>(null);
  const [strategyByClubId, setStrategyByClubId] = useState<Record<string, string>>({});
  const [selectedFixtureId, setSelectedFixtureId] = useState<string | null>(null);
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const [dataPack, setDataPack] = useState<DataPackV1 | null>(null);
  const [skinName, setSkinName] = useState<string | null>(null);
  const [campaignMode, setCampaignMode] = useState<LobbyCampaignMode>("observer");
  const [managedClubId, setManagedClubId] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const packInputRef = useRef<HTMLInputElement | null>(null);
  const skinInputRef = useRef<HTMLInputElement | null>(null);

  function refreshSaves() {
    setSaves(saveRepoRef.current.list());
  }

  function currentSaveGame() {
    if (!season || !savePayload) return null;
    return createFootballSaveGame({
      id: crypto.randomUUID(),
      seed: season.seed,
      label: t("desktop.seasonMeta", seasonMetaParams(season)),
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
      ) ??
      data.season.fixtures.find(
        (fixture) => data.season.phase === "playing" && fixture.round === data.season.nextRound,
      ) ??
      data.season.fixtures.find((fixture) => fixture.homeScore !== null);

    const managed = data.season.managedClubId;
    if (managed) {
      setManagedClubId(managed);
      setFocusedClubId(managed);
      setCampaignMode("manager");
    }

    if (options?.resetSelection) {
      const firstClub = data.season.clubs[0];
      setFocusedClubId(managed ?? firstClub?.id ?? null);
      setSelectedFixtureId(focusFixture?.id ?? null);
      return;
    }

    setFocusedClubId((current) => {
      if (managed) return managed;
      return current && data.season.clubs.some((club) => club.id === current)
        ? current
        : (data.season.clubs[0]?.id ?? null);
    });
    setSelectedFixtureId(focusFixture?.id ?? null);
  }

  const clubOptions = useMemo(() => {
    if (dataPack) {
      return dataPack.teams.map((team) => ({ id: team.id, name: team.name }));
    }
    try {
      const universe = generateFootballUniverse(createRng(seed), {
        teamCount: teams,
        seasonYear: 2026,
      });
      return universe.participants.map((participant) => ({
        id: participant.id,
        name: participant.name,
      }));
    } catch {
      return [];
    }
  }, [dataPack, seed, teams]);

  useEffect(() => {
    if (campaignMode !== "manager") return;
    if (managedClubId && clubOptions.some((club) => club.id === managedClubId)) return;
    setManagedClubId(clubOptions[0]?.id ?? null);
  }, [campaignMode, clubOptions, managedClubId]);

  useEffect(() => {
    const worker = new SeasonWorker();
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      setBusy(false);
      const data = event.data;
      if (data.type === "error") {
        pendingEnterGame.current = false;
        pendingMarketStatus.current = null;
        setError(data.message);
        return;
      }
      const entering = pendingEnterGame.current;
      pendingEnterGame.current = false;
      const marketStatus = pendingMarketStatus.current;
      pendingMarketStatus.current = null;
      applyWorkerOk(data, { resetSelection: entering });
      if (marketStatus) setStatus(marketStatus);
      if (entering) setScreen("game");
    };
    worker.onerror = (event) => {
      pendingEnterGame.current = false;
      setBusy(false);
      setError(event.message || "Worker failed");
    };

    refreshSaves();
    const restored = restorePersistedSkin();
    if (restored) setSkinName(restored.manifest.name);

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  function startCampaign() {
    if (!workerRef.current || busy) return;
    if (campaignMode === "manager" && !managedClubId) {
      setError(t("desktop.pickClubHint"));
      return;
    }
    pendingEnterGame.current = true;
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({
      type: "startCampaign",
      seed,
      teams: dataPack?.teams.length ?? teams,
      strategyByClubId,
      ...(dataPack ? { pack: dataPack } : {}),
      ...(campaignMode === "manager" && managedClubId ? { managedClubId } : {}),
    });
  }

  async function handlePickDataPack() {
    if (busy) return;
    if (!isTauriRuntime()) {
      packInputRef.current?.click();
      return;
    }
    try {
      const pack = await pickDataPackFolder();
      if (!pack) return;
      setDataPack(pack);
      setTeams(pack.teams.length);
      setError(null);
      setStatus(
        t("desktop.status.dataPackReady", {
          name: pack.manifest.name,
          teams: pack.teams.length,
        }),
      );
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
      setStatus(
        t("desktop.status.dataPackReady", {
          name: pack.manifest.name,
          teams: pack.teams.length,
        }),
      );
    } catch (err) {
      setDataPack(null);
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function clearDataPack() {
    setDataPack(null);
    setStatus(t("desktop.status.usingGenerated"));
  }

  async function handlePickSkin() {
    if (busy) return;
    if (!isTauriRuntime()) {
      skinInputRef.current?.click();
      return;
    }
    try {
      const pack = await pickSkinFolder();
      if (!pack) return;
      applySkinPack(pack);
      setSkinName(pack.manifest.name);
      setError(null);
      setStatus(t("desktop.status.skinApplied", { name: pack.manifest.name }));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handleSkinFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    try {
      const pack = await skinPackFromFileList(fileList);
      applySkinPack(pack);
      setSkinName(pack.manifest.name);
      setError(null);
      setStatus(t("desktop.status.skinApplied", { name: pack.manifest.name }));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function clearSkin() {
    clearPersistedSkin();
    setSkinName(null);
    setStatus(t("desktop.status.defaultSkin"));
  }

  function advanceDay() {
    if (!workerRef.current || busy || !season || season.phase !== "playing") return;
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({ type: "advanceDay" });
  }

  function playManagedMatch() {
    if (!workerRef.current || busy || !season || season.phase !== "playing") return;
    if (!season.managedClubId) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({ type: "advanceToManagedMatchday" });
  }

  function playToEnd() {
    if (!workerRef.current || busy || !season || season.phase !== "playing") return;
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({
      type: "advanceDays",
      count: Math.max(season.totalRounds, 1) * 7 + 30,
    });
  }

  function setClubLineup(clubId: string, slots: LineupSlotView[]) {
    if (!workerRef.current || busy) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({
      type: "setClubLineup",
      clubId,
      slots,
    });
  }

  function handleFocusClub(id: string) {
    if (season?.managedClubId) return;
    setFocusedClubId(id);
  }

  function buyAthlete(athleteId: string) {
    if (!workerRef.current || busy || !season || !focusedClubId) return;
    const name =
      season.clubs.flatMap((club) => club.squad).find((player) => player.athleteId === athleteId)
        ?.name ?? athleteId;
    pendingMarketStatus.current = t("desktop.market.bought", { name });
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({
      type: "buyAthlete",
      buyerId: focusedClubId,
      athleteId,
    });
  }

  function sellAthlete(athleteId: string) {
    if (!workerRef.current || busy || !season || !focusedClubId) return;
    const name =
      season.clubs
        .find((club) => club.id === focusedClubId)
        ?.squad.find((player) => player.athleteId === athleteId)?.name ?? athleteId;
    pendingMarketStatus.current = t("desktop.market.sold", { name });
    setBusy(true);
    setError(null);
    setStatus(null);
    workerRef.current.postMessage({
      type: "sellAthlete",
      sellerId: focusedClubId,
      athleteId,
    });
  }

  function handleSave() {
    const game = currentSaveGame();
    if (!game) return;
    try {
      saveRepoRef.current.save(game);
      refreshSaves();
      setStatus(t("desktop.status.saved", { label: game.meta.label ?? game.meta.id }));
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
      setStatus(t("desktop.status.exported", { name: anchor.download }));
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
      setStatus(t("desktop.status.imported", { label: game.meta.label ?? game.meta.id }));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function handleLoad(id: string) {
    if (!workerRef.current || busy) return;
    const game = saveRepoRef.current.load<FootballSavePayload>(id);
    if (!game) {
      setError(t("desktop.status.saveNotFound"));
      return;
    }
    pendingEnterGame.current = true;
    setBusy(true);
    setError(null);
    setStatus(t("desktop.status.loaded", { label: game.meta.label ?? game.meta.id }));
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

  function setClubTactics(clubId: string, strategyId: string) {
    if (!workerRef.current || busy) return;
    setBusy(true);
    setError(null);
    setStrategyByClubId((current) => ({ ...current, [clubId]: strategyId }));
    workerRef.current.postMessage({ type: "setClubTactics", clubId, strategyId });
  }

  if (screen === "lobby") {
    return (
      <LobbyScreen
        seed={seed}
        teams={teams}
        dataPack={dataPack}
        skinName={skinName}
        busy={busy}
        error={error}
        status={status}
        saves={saves}
        campaignMode={campaignMode}
        managedClubId={managedClubId}
        clubOptions={clubOptions}
        packInputRef={packInputRef}
        importInputRef={importInputRef}
        skinInputRef={skinInputRef}
        onSeedChange={setSeed}
        onTeamsChange={setTeams}
        onCampaignModeChange={setCampaignMode}
        onManagedClubChange={setManagedClubId}
        onPickDataPack={() => void handlePickDataPack()}
        onClearDataPack={clearDataPack}
        onPickSkin={() => void handlePickSkin()}
        onClearSkin={clearSkin}
        onStartCampaign={startCampaign}
        onLoad={handleLoad}
        onDelete={handleDelete}
        onPackFiles={(files) => void handlePackFiles(files)}
        onSkinFiles={(files) => void handleSkinFiles(files)}
        onImportFile={(file) => void handleImportFile(file)}
      />
    );
  }

  if (!season) {
    return (
      <div className="app">
        <p className="empty">
          {busy ? t("desktop.status.loadingCampaign") : t("desktop.status.noCampaign")}
        </p>
        <button className="btn btn-secondary" type="button" onClick={returnToLobby}>
          {t("desktop.lobby")}
        </button>
      </div>
    );
  }

  return (
    <GameShell
      season={season}
      busy={busy}
      error={error}
      status={status}
      focusedClubId={focusedClubId}
      onFocusClub={handleFocusClub}
      strategyByClubId={strategyByClubId}
      selectedFixtureId={selectedFixtureId}
      onSelectFixture={setSelectedFixtureId}
      onContinue={advanceDay}
      onPlayToEnd={playToEnd}
      {...(season.managedClubId ? { onPlayMatch: playManagedMatch } : {})}
      onSave={handleSave}
      onExport={() => void handleExport()}
      onLobby={returnToLobby}
      onSetClubTactics={setClubTactics}
      onSetClubLineup={setClubLineup}
      onBuyAthlete={buyAthlete}
      onSellAthlete={sellAthlete}
    />
  );
}
