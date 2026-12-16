import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { logEntries, projects, users } from "@/lib/db/schema";

export type MemberGroup = "new" | "existing" | "untracked";

const today = sql`(now() at time zone 'UTC')::date`;
const group = sql<MemberGroup>`case when ${users.newToHackClub} then 'new'
  when not ${users.newToHackClub} then 'existing' else 'untracked' end`;

// Project stages a design approval leads to.
const DESIGN_APPROVED = sql`('parts_funded', 'flight_review', 'flight_returned', 'airborne')`;

/**
 * Signups and progress split by whether people were new to Hack Club when they
 * joined Throttle. Only counts real Hack Club accounts (dev logins have no hca_id).
 */
export async function getMemberStats(days: 7 | 30) {
  const db = await getDb();
  const start = sql`(${today} - ${days - 1}::int)`;

  const [daily, groups] = await Promise.all([
    db.select({
      day: sql<string>`calendar.day::text`,
      new: sql<number>`count(u.id) filter (where u.new_to_hack_club)`.mapWith(Number),
      existing: sql<number>`count(u.id) filter (where not u.new_to_hack_club)`.mapWith(Number),
      untracked: sql<number>`count(u.id) filter (where u.id is not null and u.new_to_hack_club is null)`.mapWith(Number),
    }).from(sql`(
      select ${today} - n as day from generate_series(0, ${days - 1}::int) as n
    ) calendar
    left join ${users} u on u.hca_id is not null
      and (u.created_at at time zone 'UTC')::date = calendar.day
      and calendar.day >= ${start}`)
      .groupBy(sql`calendar.day`)
      .orderBy(sql`calendar.day desc`),
    db.select({
      group,
      members: sql<number>`count(*)`.mapWith(Number),
      builders: sql<number>`count(*) filter (where exists (
        select 1 from ${projects} p where p.owner_id = ${users.id}))`.mapWith(Number),
      funded: sql<number>`count(*) filter (where exists (
        select 1 from ${projects} p where p.owner_id = ${users.id} and p.status in ${DESIGN_APPROVED}))`.mapWith(Number),
      airborne: sql<number>`count(*) filter (where exists (
        select 1 from ${projects} p where p.owner_id = ${users.id} and p.status = 'airborne'))`.mapWith(Number),
      minutes: sql<number>`coalesce(sum((
        select sum(l.minutes) from ${logEntries} l where l.author_id = ${users.id})), 0)`.mapWith(Number),
    }).from(users)
      .where(sql`${users.hcaId} is not null`)
      .groupBy(group),
  ]);

  const byGroup = (key: MemberGroup) =>
    groups.find((row) => row.group === key) ?? { group: key, members: 0, builders: 0, funded: 0, airborne: 0, minutes: 0 };

  return { daily, groups: [byGroup("new"), byGroup("existing"), byGroup("untracked")] };
}
