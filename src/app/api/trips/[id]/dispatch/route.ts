import { DriverStatus, Role, TripStatus, VehicleStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import {
  canAssignDriver,
  canAssignVehicle,
  validateCargoWeight,
} from "@/lib/rules";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: Params) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER, Role.DISPATCHER]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const trip = await prisma.trip.findUnique({
    where: { id },
    include: { vehicle: true, driver: true },
  });

  if (!trip) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  if (trip.status !== TripStatus.DRAFT) {
    return NextResponse.json(
      { error: "Only draft trips can be dispatched" },
      { status: 409 },
    );
  }

  if (!canAssignVehicle(trip.vehicle.status)) {
    return NextResponse.json(
      { error: "Vehicle is not currently available" },
      { status: 409 },
    );
  }

  if (!canAssignDriver(trip.driver.status, trip.driver.licenseExpiryDate)) {
    return NextResponse.json(
      { error: "Driver assignment blocked due to status/license validation" },
      { status: 409 },
    );
  }

  if (!validateCargoWeight(trip.cargoWeightKg, trip.vehicle.loadCapacityKg)) {
    return NextResponse.json(
      { error: "Overweight cargo dispatch is blocked" },
      { status: 409 },
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const dispatchTrip = await tx.trip.update({
      where: { id: trip.id },
      data: {
        status: TripStatus.DISPATCHED,
        dispatchedAt: new Date(),
      },
    });

    await tx.vehicle.update({
      where: { id: trip.vehicleId },
      data: { status: VehicleStatus.ON_TRIP },
    });

    await tx.driver.update({
      where: { id: trip.driverId },
      data: { status: DriverStatus.ON_TRIP },
    });

    return dispatchTrip;
  });

  return NextResponse.json({ data: updated });
}
