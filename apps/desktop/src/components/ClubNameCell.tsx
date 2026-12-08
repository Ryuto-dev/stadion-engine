// SPDX-License-Identifier: AGPL-3.0-or-later
import type { ClubCrestView } from "../worker/messages";
import { ClubCrest } from "./ClubCrest";

interface ClubNameCellProps {
  name: string;
  crest?: ClubCrestView;
  size?: "sm" | "md";
}

/** Club name with optional crest for tables and lists. */
export function ClubNameCell({ name, crest, size = "sm" }: ClubNameCellProps) {
  return (
    <span className="club-name-cell">
      {crest ? <ClubCrest crest={crest} name={name} size={size} /> : null}
      <span>{name}</span>
    </span>
  );
}
