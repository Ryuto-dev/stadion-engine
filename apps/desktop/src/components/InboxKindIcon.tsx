// SPDX-License-Identifier: AGPL-3.0-or-later
import type { InboxKind } from "../news/deriveInbox";

interface InboxKindIconProps {
  kind: InboxKind;
  label: string;
}

/** Compact kind glyph — label stays in aria/title, not in the row text. */
export function InboxKindIcon({ kind, label }: InboxKindIconProps) {
  return (
    <span className={`inbox-kind-icon inbox-kind-icon--${kind}`} title={label} aria-label={label}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden focusable="false">
        {kind === "round" ? (
          <path
            fill="currentColor"
            d="M8 1.5A6.5 6.5 0 1 0 14.5 8 6.51 6.51 0 0 0 8 1.5zm0 11.2A4.7 4.7 0 1 1 12.7 8 4.7 4.7 0 0 1 8 12.7zM8.7 4H7.3v4.2l3.2 1.9.7-1.2-2.5-1.5z"
          />
        ) : null}
        {kind === "transfer" ? (
          <path
            fill="currentColor"
            d="M3 7h7.2L8.6 5.4 9.7 4.3 13 7.6 9.7 10.9 8.6 9.8 10.2 8H3zm10 2H5.8l1.6 1.6-1.1 1.1L3 8.4l3.3-3.3 1.1 1.1L5.8 8H13z"
          />
        ) : null}
        {kind === "renewal" ? (
          <path
            fill="currentColor"
            d="M8 2a6 6 0 0 0-5.3 3.2l1.6.9A4.2 4.2 0 0 1 12.2 6H10v2h4V4h-1.5A6 6 0 0 0 8 2zm5.3 8.8-1.6-.9A4.2 4.2 0 0 1 3.8 10H6V8H2v4h1.5A6 6 0 0 0 13.3 10.8z"
          />
        ) : null}
        {kind === "listed" ? (
          <path fill="currentColor" d="M3 3h10v2H3zm0 4h10v2H3zm0 4h7v2H3z" />
        ) : null}
        {kind === "season" ? (
          <path
            fill="currentColor"
            d="M8 1 2 4.5V8c0 3.7 2.6 6.2 6 7 3.4-.8 6-3.3 6-7V4.5L8 1zm0 2.1 4.2 2.3v2.7c0 2.5-1.6 4.3-4.2 5.1-2.6-.8-4.2-2.6-4.2-5.1V5.4L8 3.1z"
          />
        ) : null}
        {kind === "window" ? (
          <path
            fill="currentColor"
            d="M3 2h10v12H3zm1.5 1.5v9h7v-9zm1.2 1.2h4.6V6H5.7zm0 2.3h4.6v1.3H5.7zm0 2.3h3v1.3h-3z"
          />
        ) : null}
      </svg>
    </span>
  );
}
