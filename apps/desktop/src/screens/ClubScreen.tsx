// SPDX-License-Identifier: AGPL-3.0-or-later
import { FOOTBALL_STRATEGY_PRESETS, tacticsFromStrategyId } from "@stadion-engine/football";
import { ClubColorChips, ClubCrest } from "../components/ClubCrest";
import { useLocale } from "../i18n/LocaleProvider";
import { formatMoney, type ClubSubId } from "../state/types";
import type { ClubView, SeasonView } from "../worker/messages";

interface ClubScreenProps {
  season: SeasonView;
  focusedClub: ClubView | null;
  focusedClubId: string | null;
  onFocusClub: (id: string) => void;
  sub: ClubSubId;
  onSub: (id: ClubSubId) => void;
  strategyId: string;
  onSetTactics: (clubId: string, strategyId: string) => void;
  busy: boolean;
}

const SUB_KEYS: { id: ClubSubId; key: string }[] = [
  { id: "squad", key: "desktop.club.squad" },
  { id: "tactics", key: "desktop.club.tactics" },
  { id: "finances", key: "desktop.club.finances" },
];

const PRESET_IDS = Object.keys(FOOTBALL_STRATEGY_PRESETS);

export function ClubScreen({
  season,
  focusedClub,
  focusedClubId,
  onFocusClub,
  sub,
  onSub,
  strategyId,
  onSetTactics,
  busy,
}: ClubScreenProps) {
  const { t, locale } = useLocale();
  const tactics = tacticsFromStrategyId(strategyId);
  const standing = focusedClub
    ? season.standings.find((row) => row.participantId === focusedClub.id)
    : undefined;

  return (
    <div className="screen club-screen">
      <div className="screen-head-row">
        <h2 className="screen-title">{t("desktop.club.title")}</h2>
        <div className="field club-picker">
          <label htmlFor="club-focus">{t("desktop.club.club")}</label>
          <select
            id="club-focus"
            value={focusedClubId ?? ""}
            onChange={(event) => onFocusClub(event.target.value)}
          >
            {season.clubs.map((club) => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="sub-nav" role="tablist" aria-label="Club views">
        {SUB_KEYS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="tab"
            role="tab"
            aria-selected={sub === item.id}
            onClick={() => onSub(item.id)}
          >
            {t(item.key)}
          </button>
        ))}
      </div>

      {!focusedClub ? (
        <p className="empty">{t("desktop.club.selectClub")}</p>
      ) : (
        <div className="view-body" key={sub}>
          <div className="club-identity">
            <ClubCrest crest={focusedClub.graphics.crest} name={focusedClub.name} size="lg" />
            <div className="club-identity-meta">
              <h3 className="club-identity-name">{focusedClub.name}</h3>
              <ClubColorChips
                primary={focusedClub.graphics.primary}
                secondary={focusedClub.graphics.secondary}
                accent={focusedClub.graphics.accent}
              />
              <div className="club-kit-preview" aria-hidden="true">
                <span
                  className="club-kit-thumb"
                  dangerouslySetInnerHTML={{ __html: focusedClub.graphics.homeKitMarkup }}
                  title="Home"
                />
                <span
                  className="club-kit-thumb"
                  dangerouslySetInnerHTML={{ __html: focusedClub.graphics.awayKitMarkup }}
                  title="Away"
                />
              </div>
            </div>
          </div>

          {sub === "squad" ? (
            <div className="lineup-grid">
              {focusedClub.lineup.map((player) => (
                <div className="lineup-row" key={`${player.athleteId}-${player.position}`}>
                  <span className="pos">{player.position}</span>
                  <span>{player.name}</span>
                  <span className="muted">CA {player.currentAbility}</span>
                  <span className="muted">form {player.form.toFixed(2)}</span>
                </div>
              ))}
            </div>
          ) : null}

          {sub === "tactics" ? (
            <div className="tactics-card">
              <p className="status">{t("desktop.club.tacticsEditable")}</p>
              <div className="field">
                <label htmlFor="club-tactic-preset">{t("desktop.club.preset")}</label>
                <select
                  id="club-tactic-preset"
                  value={strategyId}
                  disabled={busy || !focusedClubId}
                  onChange={(event) => {
                    if (focusedClubId) onSetTactics(focusedClubId, event.target.value);
                  }}
                >
                  {PRESET_IDS.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="tactics-meters">
                {(
                  [
                    ["desktop.tactics.mentality", tactics.mentality],
                    ["desktop.tactics.pressing", tactics.pressing],
                    ["desktop.tactics.defensiveLine", tactics.defensiveLine],
                    ["desktop.tactics.width", tactics.width],
                  ] as const
                ).map(([labelKey, value]) => (
                  <div className="tactic-meter" key={labelKey}>
                    <div className="tactic-meter-label">
                      <span>{t(labelKey)}</span>
                      <span>{value}</span>
                    </div>
                    <div className="tactic-meter-track" aria-hidden="true">
                      <div className="tactic-meter-fill" style={{ width: `${value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="muted">{t("desktop.club.activePreset", { id: strategyId })}</p>
            </div>
          ) : null}

          {sub === "finances" ? (
            <>
              <div className="finance-strip" aria-label="Club finances">
                <div>
                  <span className="muted">{t("desktop.club.balance")}</span>
                  <strong className="finance-value">
                    {formatMoney(focusedClub.balance, locale)}
                  </strong>
                </div>
                <div>
                  <span className="muted">{t("desktop.club.transferBudget")}</span>
                  <strong className="finance-value">
                    {formatMoney(focusedClub.transferBudget, locale)}
                  </strong>
                </div>
                <div>
                  <span className="muted">{t("desktop.club.wageBudget")}</span>
                  <strong className="finance-value">
                    {formatMoney(focusedClub.wageBudget, locale)}
                  </strong>
                </div>
              </div>
              {standing ? (
                <p className="meta">
                  {t("desktop.club.financeMeta", {
                    points: standing.points,
                    gd: standing.scoreFor - standing.scoreAgainst,
                    reputation: focusedClub.reputation,
                  })}
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
