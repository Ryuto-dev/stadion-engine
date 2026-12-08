// SPDX-License-Identifier: AGPL-3.0-or-later
import { useMemo } from "react";
import { ClubNameCell } from "../components/ClubNameCell";
import { useLocale } from "../i18n/LocaleProvider";
import { formatFixtureDate } from "../state/types";
import type { ClubView, FixtureView } from "../worker/messages";

interface FixtureGridProps {
  fixtures: FixtureView[];
  clubs?: ClubView[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  groupBy?: "date" | "none";
  emptyMessage?: string;
  showScores?: boolean;
}

function crestFor(clubs: ClubView[] | undefined, clubId: string) {
  return clubs?.find((club) => club.id === clubId)?.graphics.crest;
}

/** Dense fixture rows grouped by scheduled date (or flat). */
export function FixtureGrid({
  fixtures,
  clubs,
  selectedId,
  onSelect,
  groupBy = "date",
  emptyMessage,
  showScores = false,
}: FixtureGridProps) {
  const { t, locale } = useLocale();

  const groups = useMemo(() => {
    if (groupBy === "none") {
      return [{ key: "all", label: null as string | null, items: fixtures }];
    }
    const map = new Map<string, FixtureView[]>();
    for (const fixture of fixtures) {
      const key = fixture.scheduledOn ?? `R${fixture.round}`;
      const list = map.get(key) ?? [];
      list.push(fixture);
      map.set(key, list);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, items]) => ({
        key,
        label: key.includes("-") ? formatFixtureDate(key, locale) : key,
        items,
      }));
  }, [fixtures, groupBy, locale]);

  if (fixtures.length === 0) {
    return <p className="empty">{emptyMessage ?? t("desktop.fixtureGrid.empty")}</p>;
  }

  return (
    <div className="fixture-grid">
      {groups.map((group) => (
        <div className="fixture-grid-group" key={group.key}>
          {group.label ? <h4 className="fixture-grid-group-title">{group.label}</h4> : null}
          <ul className="fixture-grid-list">
            {group.items.map((fixture) => {
              const selected = selectedId === fixture.id;
              const score =
                showScores && fixture.homeScore !== null
                  ? `${fixture.homeScore}–${fixture.awayScore}`
                  : null;
              const content = (
                <>
                  <span className="muted fixture-date">
                    {formatFixtureDate(fixture.scheduledOn, locale)}
                  </span>
                  <span className="muted">R{fixture.round}</span>
                  <span className="fixture-home">
                    <ClubNameCell name={fixture.homeName} crest={crestFor(clubs, fixture.homeId)} />
                  </span>
                  {score ? (
                    <strong className="fixture-grid-score">{score}</strong>
                  ) : (
                    <span className="fixture-grid-vs">vs</span>
                  )}
                  <span className="fixture-away">
                    <ClubNameCell name={fixture.awayName} crest={crestFor(clubs, fixture.awayId)} />
                  </span>
                </>
              );

              return (
                <li key={fixture.id}>
                  {onSelect ? (
                    <button
                      type="button"
                      className={`fixture-grid-row${selected ? " is-selected" : ""}`}
                      onClick={() => onSelect(fixture.id)}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="fixture-grid-row">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
