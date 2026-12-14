import { sql } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { dailyVisits } from "@/lib/db/schema";

export async function POST(request: Request) {
  if (request.headers.get("X-Workspace-Visit") !== "1") {
    return new Response(null, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user?.hcaId) return new Response(null, { status: 204 });

  const db = await getDb();
  await db.insert(dailyVisits)
    .values({ userId: user.id, day: sql`(now() at time zone 'UTC')::date` })
    .onConflictDoUpdate({
      target: [dailyVisits.day, dailyVisits.userId],
      set: { lastSeenAt: sql`now()` },
      setWhere: sql`${dailyVisits.lastSeenAt} < now() - interval '1 minute'`,
    });
  return new Response(null, { status: 204 });
}
