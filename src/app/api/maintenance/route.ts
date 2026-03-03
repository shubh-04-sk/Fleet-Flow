import { ExpenseType, Role, VehicleStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import { maintenanceCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const auth = await requireRoles(req, [
    Role.FLEET_MANAGER,
    Role.DISPATCHER,
    Role.FINANCIAL_ANALYST,
  ]);
  if (!auth.ok) {
    return auth.response;
  }

  const logs = await prisma.maintenanceLog.findMany({
    include: { vehicle: true },
    orderBy: { startedAt: "desc" },
  });
  return NextResponse.json({ data: logs });
}

export async function POST(req: NextRequest) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER, Role.DISPATCHER]);
  if (!auth.ok) {
    return auth.response;
  }

  const parsed = await parseBody(req, maintenanceCreateSchema);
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
    const log = await tx.maintenanceLog.create({
      data: parsed.data,
    });

    await tx.vehicle.update({
      where: { id: parsed.data.vehicleId },
      data: { status: VehicleStatus.IN_SHOP },
    });

    await tx.expense.create({
      data: {
        type: ExpenseType.MAINTENANCE,
        amount: parsed.data.cost,
        note: `Maintenance (${parsed.data.type})`,
        occurredAt: new Date(),
        vehicleId: parsed.data.vehicleId,
        maintenanceLogId: log.id,
      },
    });

    return log;
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
