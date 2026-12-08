// SPDX-License-Identifier: AGPL-3.0-or-later

export type CommandId =
  | "continue"
  | "save"
  | "export"
  | "playToEnd"
  | "playMatch"
  | "palette.open"
  | "nav.home"
  | "nav.league"
  | "nav.club"
  | "nav.match"
  | "nav.market"
  | "nav.inbox"
  | "lobby";

export interface CommandDef {
  id: CommandId;
  /** i18n key for label */
  labelKey: string;
  /** Display hint e.g. "Space" */
  shortcutHint?: string;
}

export const COMMAND_DEFS: readonly CommandDef[] = [
  { id: "continue", labelKey: "desktop.continue", shortcutHint: "Space" },
  { id: "playMatch", labelKey: "desktop.playMatch", shortcutHint: "Ctrl+Enter" },
  { id: "playToEnd", labelKey: "desktop.playToEnd" },
  { id: "save", labelKey: "desktop.save" },
  { id: "export", labelKey: "desktop.export" },
  { id: "palette.open", labelKey: "desktop.palette.title", shortcutHint: "Ctrl+K" },
  { id: "nav.home", labelKey: "desktop.nav.home" },
  { id: "nav.league", labelKey: "desktop.nav.league" },
  { id: "nav.club", labelKey: "desktop.nav.club" },
  { id: "nav.match", labelKey: "desktop.nav.match" },
  { id: "nav.market", labelKey: "desktop.nav.market" },
  { id: "nav.inbox", labelKey: "desktop.nav.inbox" },
  { id: "lobby", labelKey: "desktop.lobby" },
] as const;

export function filterCommands(query: string): CommandDef[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...COMMAND_DEFS];
  return COMMAND_DEFS.filter(
    (cmd) =>
      cmd.id.toLowerCase().includes(q) ||
      cmd.labelKey.toLowerCase().includes(q) ||
      (cmd.shortcutHint?.toLowerCase().includes(q) ?? false),
  );
}
