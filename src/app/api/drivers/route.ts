import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import { driverCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const auth = await requireRoles(req, [
    Role.FLEET_MANAGER,
    Role.DISPATCHER,
    Role.SAFETY_OFFICER,
  ]);
  if (!auth.ok) {
    return auth.response;
  }

  const drivers = await prisma.driver.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ data: drivers });
}

export async function POST(req: NextRequest) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER, Role.SAFETY_OFFICER]);
  if (!auth.ok) {
    return auth.response;
  }

  const parsed = await parseBody(req, driverCreateSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const driver = await prisma.driver.create({
    data: {
      ...parsed.data,
      licenseExpiryDate: new Date(parsed.data.licenseExpiryDate),
    },
  });

  return NextResponse.json({ data: driver }, { status: 201 });
}
