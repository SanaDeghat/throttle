import { panel } from "@/components/admin/AdminUI";

type Slice = { label: string; value: number; color: string };

export function ShareChart({
  title,
  slices,
  format = (value) => value.toLocaleString("en-US"),
  donut = false,
}: {
  title: string;
  slices: Slice[];
  format?: (value: number) => string;
  donut?: boolean;
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  let offset = 0;
  const stops = slices.filter((slice) => slice.value > 0).map(({ color, value }) => {
    const start = offset;
    offset += value;
    return `${color} ${100 * start / total}% ${100 * offset / total}%`;
  });

  return (
    <section className={`${panel} p-5`}>
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-6">
        <div
          aria-hidden
          className="grid size-40 shrink-0 place-items-center rounded-full bg-line"
          style={{ backgroundImage: total ? `conic-gradient(${stops.join(", ")})` : undefined }}
        >
          {donut && (
            <div className="grid size-28 place-items-center rounded-full bg-white font-mono text-xl">
              {format(total)}
            </div>
          )}
        </div>
        <ul className="min-w-44 flex-1 space-y-2 text-sm">
          {slices.map(({ label, value, color }) => (
            <li key={label} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} />
              <span className="flex-1">{label}</span>
              <span className="font-mono tabular-nums">{format(value)}</span>
              <span className="w-10 text-right tabular-nums text-hc-muted">
                {total ? Math.round(100 * value / total) + "%" : "—"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function OutcomeBar({ approved, returned, rejected }: {
  approved: number;
  returned: number;
  rejected: number;
}) {
  return (
    <div aria-hidden className="mt-1 flex h-2 w-24 overflow-hidden rounded-full bg-line">
      <div className="bg-emerald-600" style={{ flex: approved }} />
      <div className="bg-amber-500" style={{ flex: returned }} />
      <div className="bg-hc-red" style={{ flex: rejected }} />
    </div>
  );
}
