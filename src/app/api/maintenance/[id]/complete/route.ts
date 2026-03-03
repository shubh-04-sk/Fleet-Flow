import { Role, VehicleStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: Params) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER, Role.DISPATCHER]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const log = await prisma.maintenanceLog.findUnique({ where: { id } });
  if (!log) {
    return NextResponse.json({ error: "Maintenance log not found" }, { status: 404 });
  }
  if (log.isCompleted) {
    return NextResponse.json(
      { error: "Maintenance is already completed" },
      { status: 409 },
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const done = await tx.maintenanceLog.update({
      where: { id: log.id },
      data: {
        isCompleted: true,
        completedAt: new Date(),
      },
    });

    const activeLogs = await tx.maintenanceLog.count({
      where: {
        vehicleId: log.vehicleId,
        isCompleted: false,
      },
    });

    if (activeLogs === 0) {
      await tx.vehicle.update({
        where: { id: log.vehicleId },
        data: { status: VehicleStatus.AVAILABLE },
      });
    }

    return done;
  });

  return NextResponse.json({ data: updated });
}
