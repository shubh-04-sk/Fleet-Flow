import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";
import { expenseCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const auth = await requireRoles(req, [
    Role.FLEET_MANAGER,
    Role.FINANCIAL_ANALYST,
    Role.DISPATCHER,
  ]);
  if (!auth.ok) {
    return auth.response;
  }

  const expenses = await prisma.expense.findMany({
    include: {
      vehicle: true,
      trip: true,
    },
    orderBy: { occurredAt: "desc" },
  });

  return NextResponse.json({ data: expenses });
}

export async function POST(req: NextRequest) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER, Role.FINANCIAL_ANALYST]);
  if (!auth.ok) {
    return auth.response;
  }

  const parsed = await parseBody(req, expenseCreateSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const expense = await prisma.expense.create({
    data: {
      ...parsed.data,
      occurredAt: new Date(parsed.data.occurredAt),
    },
  });

  return NextResponse.json({ data: expense }, { status: 201 });
}
