// SPDX-License-Identifier: AGPL-3.0-or-later
import { useLocale } from "../i18n/LocaleProvider";
import { GAME_NAV_IDS, type GameScreenId } from "../state/types";

interface SidebarProps {
  active: GameScreenId;
  onNavigate: (id: GameScreenId) => void;
  onLobby: () => void;
  busy: boolean;
  inboxCount: number;
}

const NAV_KEY: Record<GameScreenId, string> = {
  home: "desktop.nav.home",
  league: "desktop.nav.league",
  club: "desktop.nav.club",
  match: "desktop.nav.match",
  market: "desktop.nav.market",
  inbox: "desktop.nav.inbox",
};

export function Sidebar({ active, onNavigate, onLobby, busy, inboxCount }: SidebarProps) {
  const { t } = useLocale();
  return (
    <nav className="sidebar" aria-label="Game navigation">
      <div className="sidebar-brand">
        <img className="sidebar-mark" src="/brand-mark.png" alt="" width={36} height={36} />
        <span className="sidebar-brand-text">Stadion</span>
      </div>
      <ul className="sidebar-nav">
        {GAME_NAV_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              className={`sidebar-link${active === id ? " active" : ""}`}
              aria-current={active === id ? "page" : undefined}
              onClick={() => onNavigate(id)}
            >
              <span>{t(NAV_KEY[id])}</span>
              {id === "inbox" && inboxCount > 0 ? (
                <span className="sidebar-badge">{inboxCount}</span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn btn-secondary btn-compact sidebar-lobby"
        onClick={onLobby}
        disabled={busy}
      >
        {t("desktop.lobby")}
      </button>
    </nav>
  );
}
