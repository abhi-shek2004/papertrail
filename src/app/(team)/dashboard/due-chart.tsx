import { formatDay, formatShortDay, type Day } from "@/domain/dates";
import type { DueBucket } from "@/domain/workload";

function name({ kind, day }: DueBucket, today: Day): [string, string] {
  if (kind === "LATE") return ["Late", ""];
  if (kind === "LATER") return ["Later", ""];
  const [weekday, date] = formatShortDay(day!);
  return [day === today ? "Today" : weekday, date];
}

/** A bar for each group. Hover, tap or tab to a bar to see which orders are in it. */
export function DueChart({ buckets, today }: { buckets: DueBucket[]; today: Day }) {
  const tallest = Math.max(...buckets.map(({ references }) => references.length), 1);

  return (
    <ol className="due-chart">
      {buckets.map((bucket) => {
        const { kind, day, references } = bucket;
        const [label, date] = name(bucket, today);
        const count = references.length;
        return (
          <li
            key={day ?? kind}
            className={kind === "LATE" ? "is-late" : undefined}
            style={{ "--share": count / tallest } as React.CSSProperties}
            tabIndex={count > 0 ? 0 : undefined}
          >
            <span className="due-count">{count}<span className="sr-only"> due</span></span>
            <span className="due-bar" />
            <span className="due-label">{label} <br />{date}</span>
            {count > 0 && (
              <span className="due-tip">
                <span className="muted">{day ? formatDay(day) : label}</span>
                {references.map((reference) => <span key={reference}>{reference}</span>)}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
