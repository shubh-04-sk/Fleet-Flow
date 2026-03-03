import { Role } from "@prisma/client";
import { endOfMonth, startOfMonth } from "date-fns";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const auth = await requireRoles(req, [
    Role.FLEET_MANAGER,
    Role.FINANCIAL_ANALYST,
    Role.DISPATCHER,
    Role.SAFETY_OFFICER,
  ]);
  if (!auth.ok) {
    return auth.response;
  }

  const monthStart = startOfMonth(new Date());
  const monthEnd = endOfMonth(new Date());

  const [vehicles, trips, completedTrips, fuelLogs, expenses] = await Promise.all([
    prisma.vehicle.findMany(),
    prisma.trip.findMany(),
    prisma.trip.findMany({
      where: {
        status: "COMPLETED",
      },
    }),
    prisma.fuelLog.findMany(),
    prisma.expense.findMany({
      where: {
        occurredAt: {
          gte: monthStart,
          lte: monthEnd,
        },
      },
    }),
  ]);

  const totalVehicles = vehicles.length || 1;
  const vehiclesUsedCount = new Set(completedTrips.map((t) => t.vehicleId)).size;
  const utilizationRate = Number(((vehiclesUsedCount / totalVehicles) * 100).toFixed(2));

  const totalKm = completedTrips.reduce((sum, trip) => sum + trip.distanceKm, 0);
  const totalLiters = fuelLogs.reduce((sum, log) => sum + log.liters, 0);
  const fuelEfficiency = totalLiters > 0 ? Number((totalKm / totalLiters).toFixed(2)) : 0;

  const monthlyCost = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const vehicleCosts: Record<string, number> = {};
  for (const expense of expenses) {
    if (!expense.vehicleId) continue;
    vehicleCosts[expense.vehicleId] = (vehicleCosts[expense.vehicleId] || 0) + expense.amount;
  }

  const vehicleRoi = vehicles.map((vehicle) => {
    const completedForVehicle = trips.filter(
      (trip) => trip.vehicleId === vehicle.id && trip.status === "COMPLETED",
    );
    const km = completedForVehicle.reduce((sum, trip) => sum + trip.distanceKm, 0);
    const cost = vehicleCosts[vehicle.id] || 0;
    const roi = vehicle.purchaseCost > 0 ? Number((((km - cost) / vehicle.purchaseCost) * 100).toFixed(2)) : 0;
    return {
      vehicleId: vehicle.id,
      licensePlate: vehicle.licensePlate,
      roiPercent: roi,
      totalDistanceKm: km,
      monthlyCost: Number(cost.toFixed(2)),
    };
  });

  return NextResponse.json({
    data: {
      utilizationRate,
      fuelEfficiency,
      monthlyCost: Number(monthlyCost.toFixed(2)),
      vehicleRoi,
      totalTrips: trips.length,
      completedTrips: completedTrips.length,
    },
  });
}
