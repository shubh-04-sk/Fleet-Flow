import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import { driverUpdateSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: Params) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER, Role.SAFETY_OFFICER]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const parsed = await parseBody(req, driverUpdateSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const payload = {
    ...parsed.data,
    ...(parsed.data.licenseExpiryDate
      ? { licenseExpiryDate: new Date(parsed.data.licenseExpiryDate) }
      : {}),
  };

  const driver = await prisma.driver.update({
    where: { id },
    data: payload,
  });

  return NextResponse.json({ data: driver });
}

export async function DELETE(req: NextRequest, context: Params) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER]);
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const activeTrip = await prisma.trip.findFirst({
    where: {
      driverId: id,
      status: { in: ["DRAFT", "DISPATCHED"] },
    },
  });

  if (activeTrip) {
    return NextResponse.json(
      { error: "Cannot delete driver with active trip assignments" },
      { status: 409 },
    );
  }

  await prisma.driver.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
