import { Role, VehicleStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import { vehicleUpdateSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: Params) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const parsed = await parseBody(req, vehicleUpdateSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  }

  const vehicle = await prisma.vehicle.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ data: vehicle });
}

export async function DELETE(req: NextRequest, context: Params) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const activeTrip = await prisma.trip.findFirst({
    where: {
      vehicleId: id,
      status: { in: ["DRAFT", "DISPATCHED"] },
    },
  });

  if (activeTrip) {
    return NextResponse.json(
      { error: "Cannot delete vehicle with active trips" },
      { status: 409 },
    );
  }

  const maintenanceInProgress = await prisma.maintenanceLog.findFirst({
    where: {
      vehicleId: id,
      isCompleted: false,
    },
  });

  if (maintenanceInProgress) {
    await prisma.vehicle.update({
      where: { id },
      data: { status: VehicleStatus.IN_SHOP },
    });
    return NextResponse.json(
      { error: "Cannot delete vehicle under maintenance" },
      { status: 409 },
    );
  }

  await prisma.vehicle.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
