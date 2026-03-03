import { DriverStatus, Role, TripStatus, VehicleStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import { isTripClosable } from "@/lib/rules";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: Params) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER, Role.DISPATCHER]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const trip = await prisma.trip.findUnique({ where: { id } });
  if (!trip) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  if (!isTripClosable(trip.status)) {
    return NextResponse.json(
      { error: "Only dispatched trips can be completed" },
      { status: 409 },
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const completedTrip = await tx.trip.update({
      where: { id: trip.id },
      data: {
        status: TripStatus.COMPLETED,
        completedAt: new Date(),
      },
    });

    await tx.vehicle.update({
      where: { id: trip.vehicleId },
      data: { status: VehicleStatus.AVAILABLE },
    });

    await tx.driver.update({
      where: { id: trip.driverId },
      data: { status: DriverStatus.ON_DUTY },
    });

    return completedTrip;
  });

  return NextResponse.json({ data: updated });
}
