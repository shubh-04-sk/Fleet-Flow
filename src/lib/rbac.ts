import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";

export async function requireRoles(
  req: NextRequest,
  roles: Role[],
): Promise<{ ok: true; session: { userId: string; role: Role } } | { ok: false; response: NextResponse }> {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!roles.includes(session.role as Role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return {
    ok: true,
    session: { userId: session.userId, role: session.role as Role },
  };
}
