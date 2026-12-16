import "server-only";
import { eq, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users, type IdvStatus, type User } from "@/lib/db/schema";
import { fetchIdvStatus } from "@/lib/auth/idv";
import { slackDisplayName, slackIdForEmail } from "@/lib/slack";

type Role = User["role"];

export type SignInProfile = {
  email: string;
  /** Legal name. */
  name?: string | null;
  /** Hack Club Auth `nickname` claim. */
  nickname?: string | null;
  /** Hack Club Auth `given_name` claim. */
  givenName?: string | null;
  /** Forces the display name (dev shortcut only). Otherwise pickDisplayName decides. */
  displayName?: string | null;
  idvStatus?: IdvStatus | null;
  hcaId?: string | null;
  slackId?: string | null;
  avatarUrl?: string | null;
  /** Forces a role (dev shortcut only). Otherwise env lists decide. */
  role?: Role;
};

function emailList(value: string | undefined): Set<string> {
  return new Set(
    (value ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Role granted by REVIEWER_EMAILS / ADMIN_EMAILS, or null to keep the current one. */
export function roleFromEnv(email: string): Role | null {
  const e = email.toLowerCase();
  if (emailList(process.env.ADMIN_EMAILS).has(e)) return "admin";
  if (emailList(process.env.REVIEWER_EMAILS).has(e)) return "reviewer";
  return null;
}

async function findUser(by: SQL): Promise<User | undefined> {
  const db = await getDb();
  const [user] = await db.select().from(users).where(by).limit(1);
  return user;
}

/**
 * What to call someone: Slack display name, then the HCA nickname, then
 * given_name, then the first word of their legal name, then the part of
 * their email before the @.
 */
async function pickDisplayName(
  profile: SignInProfile,
  email: string,
  existing: User | undefined,
): Promise<string> {
  const forced = profile.displayName?.trim();
  if (forced) return forced;

  const slackId = profile.slackId || existing?.slackId;
  const slack = slackId ? await slackDisplayName(slackId) : null;
  const legal = profile.name?.trim() || existing?.name.trim() || "";

  return (
    slack?.trim() ||
    profile.nickname?.trim() ||
    profile.givenName?.trim() ||
    legal.split(/\s+/)[0] ||
    email.split("@")[0]
  );
}

/** Called on every sign-in: matches by Hack Club id first, then by email. */
export async function upsertUser(profile: SignInProfile): Promise<User> {
  const email = profile.email.trim().toLowerCase();
  const role = profile.role ?? roleFromEnv(email);
  const db = await getDb();

  const byHca = profile.hcaId
    ? await findUser(eq(users.hcaId, profile.hcaId))
    : undefined;
  const existing = byHca ?? (await findUser(eq(users.email, email)));
  const displayName = await pickDisplayName(profile, email, existing);

  const idv = profile.idvStatus == null ? {} : { idvStatus: profile.idvStatus, idvCheckedAt: new Date() };

  if (existing) {
    const [updated] = await db
      .update(users)
      .set({
        displayName,
        ...idv,
        // Only overwrite with values the provider actually sent.
        ...(profile.name ? { name: profile.name } : {}),
        ...(profile.hcaId ? { hcaId: profile.hcaId } : {}),
        ...(profile.slackId ? { slackId: profile.slackId } : {}),
        ...(profile.avatarUrl ? { avatarUrl: profile.avatarUrl } : {}),
        ...(role ? { role } : {}),
      })
      .where(eq(users.id, existing.id))
      .returning();
    return updated;
  }

  // Someone already ID-verified before their first Throttle sign-in did it for
  // another program, so they're an existing Hack Clubber. Over-18 still means
  // their documents were approved earlier.
  const statusAtJoin =
    profile.idvStatus ?? (profile.hcaId ? await fetchIdvStatus({ hcaId: profile.hcaId, email }) : null);
  const newToHackClub =
    statusAtJoin == null ? null : statusAtJoin !== "verified" && statusAtJoin !== "over_18";

  const values = {
    ...idv,
    newToHackClub,
    email,
    name: profile.name || email.split("@")[0],
    displayName,
    hcaId: profile.hcaId ?? null,
    slackId: profile.slackId ?? null,
    avatarUrl: profile.avatarUrl ?? null,
    role: role ?? "maker",
  };
  // Two first-time sign-ins racing on the same email both end up with one row.
  const [created] = await db
    .insert(users)
    .values(values)
    .onConflictDoUpdate({ target: users.email, set: { email, ...idv } })
    .returning();
  return created;
}

// When each user's Slack name was last checked, per server process.
const nameCheckedAt = new Map<string, number>();
const NAME_REFRESH_MS = 6 * 60 * 60 * 1000;

/**
 * Keeps signed-in people's names in step with Slack without making them sign
 * in again: at most every few hours, looks up their Slack display name (and
 * their Slack id, if we never got one) and saves it. Never throws.
 */
export async function refreshSlackName(user: User): Promise<void> {
  if (!user.hcaId) return; // dev logins keep their fixed names
  const last = nameCheckedAt.get(user.id) ?? 0;
  if (Date.now() - last < NAME_REFRESH_MS) return;
  nameCheckedAt.set(user.id, Date.now());

  try {
    const slackId = user.slackId || (await slackIdForEmail(user.email));
    if (!slackId) return;
    const name = (await slackDisplayName(slackId))?.trim();
    if (!name && slackId === user.slackId) return;
    const db = await getDb();
    await db
      .update(users)
      .set({ slackId, ...(name ? { displayName: name } : {}) })
      .where(eq(users.id, user.id));
  } catch (err) {
    console.error("[users] Slack name refresh failed", err);
  }
}
