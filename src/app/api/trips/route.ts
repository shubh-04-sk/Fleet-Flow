import { Role, TripStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import {
  canAssignDriver,
  canAssignVehicle,
  validateCargoWeight,
} from "@/lib/rules";
import { tripCreateSchema } from "@/lib/validation";

function createReferenceCode() {
  return `TRP-${Date.now().toString().slice(-8)}`;
}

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

  const trips = await prisma.trip.findMany({
    include: {
      vehicle: true,
      driver: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ data: trips });
}

export async function POST(req: NextRequest) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER, Role.DISPATCHER]);
  if (!auth.ok) {
    return auth.response;
  }

  const parsed = await parseBody(req, tripCreateSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: parsed.data.vehicleId },
  });
  const driver = await prisma.driver.findUnique({
    where: { id: parsed.data.driverId },
  });

  if (!vehicle || !driver) {
    return NextResponse.json(
      { error: "Vehicle or driver not found" },
      { status: 404 },
    );
  }

  if (!canAssignVehicle(vehicle.status)) {
    return NextResponse.json(
      { error: "Selected vehicle is not available for dispatch" },
      { status: 409 },
    );
  }

  if (!canAssignDriver(driver.status, driver.licenseExpiryDate)) {
    return NextResponse.json(
      { error: "Driver is not eligible for assignment" },
      { status: 409 },
    );
  }

  if (!validateCargoWeight(parsed.data.cargoWeightKg, vehicle.loadCapacityKg)) {
    return NextResponse.json(
      { error: "Cargo weight exceeds vehicle load capacity" },
      { status: 409 },
    );
  }

  const trip = await prisma.trip.create({
    data: {
      ...parsed.data,
      referenceCode: createReferenceCode(),
      status: TripStatus.DRAFT,
    },
  });

  return NextResponse.json({ data: trip }, { status: 201 });
}
