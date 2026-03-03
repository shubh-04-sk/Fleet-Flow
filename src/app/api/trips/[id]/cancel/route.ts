import { DriverStatus, Role, TripStatus, VehicleStatus } from "@prisma/client";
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
  const trip = await prisma.trip.findUnique({ where: { id } });
  if (!trip) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  if (trip.status === TripStatus.COMPLETED || trip.status === TripStatus.CANCELLED) {
    return NextResponse.json(
      { error: "Trip is already finalized" },
      { status: 409 },
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const cancelledTrip = await tx.trip.update({
      where: { id: trip.id },
      data: {
        status: TripStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });

    if (trip.status === TripStatus.DISPATCHED) {
      await tx.vehicle.update({
        where: { id: trip.vehicleId },
        data: { status: VehicleStatus.AVAILABLE },
      });
      await tx.driver.update({
        where: { id: trip.driverId },
        data: { status: DriverStatus.ON_DUTY },
      });
    }

    return cancelledTrip;
  });

  return NextResponse.json({ data: updated });
}
