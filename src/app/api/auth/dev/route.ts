import { NextResponse, type NextRequest } from "next/server";
import { appUrl } from "@/lib/auth/hackclub";
import { createSession } from "@/lib/auth/session";
import { upsertUser } from "@/lib/auth/users";
import { idvStatuses } from "@/lib/db/schema";

// Local-only shortcut: /api/auth/dev?as=maker|reviewer|admin with optional &idv=pending
const DEV_USERS = {
  maker: { email: "dev-maker@throttle.local", name: "Dev Maker", displayName: "Maki", role: "maker", home: "/hangar" },
  reviewer: { email: "dev-reviewer@throttle.local", name: "Dev Reviewer", displayName: "Rev", role: "reviewer", home: "/admin/reviews" },
  admin: { email: "dev-admin@throttle.local", name: "Dev Admin", displayName: "Addy", role: "admin", home: "/admin" },
} as const;

export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }

  const requested = request.nextUrl.searchParams.get("as") ?? "maker";
  const who = requested in DEV_USERS ? DEV_USERS[requested as keyof typeof DEV_USERS] : DEV_USERS.maker;

  const requestedIdv = request.nextUrl.searchParams.get("idv");
  const idvStatus = idvStatuses.find((status) => status === requestedIdv) ?? "verified";
  const user = await upsertUser({
    email: who.email,
    name: who.name,
    displayName: who.displayName,
    role: who.role,
    idvStatus,
  });
  await createSession(user.id);

  return NextResponse.redirect(new URL(who.home, appUrl()));
}
