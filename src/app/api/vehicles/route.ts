import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import { vehicleCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const auth = await requireRoles(req, [
    Role.FLEET_MANAGER,
    Role.DISPATCHER,
    Role.SAFETY_OFFICER,
    Role.FINANCIAL_ANALYST,
  ]);
  if (!auth.ok) {
    return auth.response;
  }

  const vehicles = await prisma.vehicle.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: vehicles });
}

export async function POST(req: NextRequest) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER]);
  if (!auth.ok) {
    return auth.response;
  }

  const parsed = await parseBody(req, vehicleCreateSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const vehicle = await prisma.vehicle.create({
    data: parsed.data,
  });

  return NextResponse.json({ data: vehicle }, { status: 201 });
}
