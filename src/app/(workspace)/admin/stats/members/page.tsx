import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterTabs, PageTitle, panel, theadRow } from "@/components/admin/AdminUI";
import { StatsTabs } from "@/components/admin/StatsTabs";
import { Stat } from "@/components/ui/Stat";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { getMemberStats, type MemberGroup } from "@/lib/member-stats";
import { formatHoursExact, minutesToHours } from "@/lib/tiers";

export const metadata: Metadata = { title: "New vs existing · Stats · Admin · Throttle" };

type Props = { searchParams: Promise<{ days?: string | string[] }> };

export default function MemberStatsPage(props: Props) {
  return (
    <Suspense fallback={<p role="status">Loading stats…</p>}>
      <MemberStats {...props} />
    </Suspense>
  );
}

const GROUPS: Record<MemberGroup, { label: string; color: string }> = {
  new: { label: "New to Hack Club", color: "bg-hc-purple" },
  existing: { label: "Existing Hack Clubbers", color: "bg-hc-blue-dark" },
  untracked: { label: "Not tracked", color: "bg-hc-muted" },
};

const percent = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : "—");

async function MemberStats({ searchParams }: Props) {
  await requireAdmin();
  const days = (await searchParams).days === "30" ? 30 : 7;
  const { daily, groups } = await getMemberStats(days);
  const [fresh, existing] = groups;
  const tracked = fresh.members + existing.members;
  const rawPeak = Math.max(0, ...daily.map((row) => row.new + row.existing + row.untracked));
  const peak = rawPeak || 1;
  const periodNew = daily.reduce((sum, row) => sum + row.new, 0);
  const periodExisting = daily.reduce((sum, row) => sum + row.existing, 0);

  return (
    <div className="space-y-6">
      <PageTitle title="Stats">
        <span className="text-sm text-hc-muted">Daily counts reset at midnight UTC</span>
      </PageTitle>
      <StatsTabs current="members" />

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
        <Stat label="New to Hack Club" value={fresh.members.toLocaleString("en-US")} className="bg-white p-4" />
        <Stat label="Existing Hack Clubbers" value={existing.members.toLocaleString("en-US")} className="bg-white p-4" />
        <Stat label="New share" value={percent(fresh.members, tracked)} className="bg-white p-4" />
        <Stat label="Not tracked" value={groups[2].members.toLocaleString("en-US")} className="bg-white p-4" />
      </div>
      <p className="text-sm text-hc-muted">
        Someone counts as new to Hack Club if they weren&apos;t ID-verified with Hack Club when they first signed in
        to Throttle. Everyone is sorted automatically at their first sign-in. Not tracked covers accounts made before
        this was recorded.
      </p>

      <FilterTabs label="Reporting period" items={([7, 30] as const).map((period) => ({
        label: `Last ${period} days`,
        href: `/admin/stats/members?days=${period}`,
        current: period === days,
      }))} />

      <section className={`${panel} space-y-4 p-5`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">Signups by day</h2>
          <span className="text-sm text-hc-muted">
            {periodNew} new · {periodExisting} existing · {percent(periodNew, periodNew + periodExisting)} new
          </span>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {(Object.keys(GROUPS) as MemberGroup[]).map((key) => (
            <li key={key} className="flex items-center gap-2">
              <span className={`size-2.5 rounded-sm ${GROUPS[key].color}`} />{GROUPS[key].label}
            </li>
          ))}
        </ul>
        <div aria-hidden className="flex h-40 items-end gap-1 border-b border-line bg-mist px-1 pt-2">
          {daily.slice().reverse().map((row) => (
            <div key={row.day} className="flex h-full min-w-0 flex-1 flex-col-reverse items-center"
              title={`${row.day} · ${row.new} new · ${row.existing} existing · ${row.untracked} not tracked`}>
              {(Object.keys(GROUPS) as MemberGroup[]).map((key) => (
                <div key={key} className={`w-2/3 max-w-8 first:rounded-b-none last:rounded-t-sm ${GROUPS[key].color}`}
                  style={{ height: `${(100 * row[key]) / peak}%` }} />
              ))}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-hc-muted">
          <span>{formatDate(new Date(daily[days - 1].day))}</span>
          <span>Peak {rawPeak}</span>
          <span>Today</span>
        </div>
        <div className="max-h-80 overflow-auto">
          <table className="w-full whitespace-nowrap text-right text-sm tabular-nums">
            <caption className="sr-only">Signups per day in UTC, newest first</caption>
            <thead className="sticky top-0 bg-white">
              <tr className={theadRow}>
                {["Date", "New", "Existing", "Not tracked"].map((label) => (
                  <th key={label} className="px-2 py-2 text-right first:text-left">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {daily.map((row) => (
                <tr key={row.day} className="hover:bg-mist">
                  <th className="px-2 py-2 text-left font-medium">{formatDate(new Date(row.day))}</th>
                  <td className="px-2 py-2">{row.new}</td>
                  <td className="px-2 py-2">{row.existing}</td>
                  <td className="px-2 py-2">{row.untracked}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${panel} overflow-hidden`}>
        <h2 className="px-5 pt-4 text-lg font-bold">How far each group gets · all time</h2>
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
            <thead>
              <tr className={theadRow}>
                {["Group", "Members", "Started an aircraft", "Design approved", "Airborne", "Hours logged"].map((label) => (
                  <th key={label} className="px-5 py-2 text-right first:text-left">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {groups.map((row) => (
                <tr key={row.group}>
                  <th className="px-5 py-2.5 text-left font-medium">
                    <span className="flex items-center gap-2">
                      <span className={`size-2.5 rounded-sm ${GROUPS[row.group].color}`} />{GROUPS[row.group].label}
                    </span>
                  </th>
                  <td className="px-5 py-2.5 text-right">{row.members}</td>
                  <td className="px-5 py-2.5 text-right">{row.builders} <span className="text-hc-muted">({percent(row.builders, row.members)})</span></td>
                  <td className="px-5 py-2.5 text-right">{row.funded} <span className="text-hc-muted">({percent(row.funded, row.members)})</span></td>
                  <td className="px-5 py-2.5 text-right">{row.airborne} <span className="text-hc-muted">({percent(row.airborne, row.members)})</span></td>
                  <td className="px-5 py-2.5 text-right">{formatHoursExact(minutesToHours(row.minutes))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
