import { ExpenseType, Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import { fuelCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const auth = await requireRoles(req, [
    Role.FLEET_MANAGER,
    Role.FINANCIAL_ANALYST,
    Role.DISPATCHER,
  ]);
  if (!auth.ok) {
    return auth.response;
  }

  const logs = await prisma.fuelLog.findMany({
    include: { vehicle: true },
    orderBy: { date: "desc" },
  });
  return NextResponse.json({ data: logs });
}

export async function POST(req: NextRequest) {
  const auth = await requireRoles(req, [
    Role.FLEET_MANAGER,
    Role.FINANCIAL_ANALYST,
    Role.DISPATCHER,
  ]);
  if (!auth.ok) {
    return auth.response;
  }

  const parsed = await parseBody(req, fuelCreateSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: parsed.data.vehicleId },
  });
  if (!vehicle) {
    return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  }

  const created = await prisma.$transaction(async (tx) => {
    const fuelLog = await tx.fuelLog.create({
      data: {
        ...parsed.data,
        date: new Date(parsed.data.date),
      },
    });

    await tx.expense.create({
      data: {
        type: ExpenseType.FUEL,
        amount: parsed.data.cost,
        note: `Fuel ${parsed.data.liters}L`,
        occurredAt: new Date(parsed.data.date),
        vehicleId: parsed.data.vehicleId,
      },
    });

    return fuelLog;
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
