import { Role } from "@prisma/client";
import { endOfMonth, format, startOfMonth } from "date-fns";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  const auth = await requireRoles(req, [Role.FLEET_MANAGER, Role.FINANCIAL_ANALYST]);
  if (!auth.ok) {
    return auth.response;
  }

  const start = startOfMonth(new Date());
  const end = endOfMonth(new Date());

  const expenses = await prisma.expense.findMany({
    where: {
      occurredAt: {
        gte: start,
        lte: end,
      },
    },
    include: {
      vehicle: true,
      trip: true,
    },
    orderBy: { occurredAt: "asc" },
  });

  const header = "date,type,amount,vehicle,tripRef,note";
  const rows = expenses.map((expense) =>
    [
      format(expense.occurredAt, "yyyy-MM-dd"),
      expense.type,
      expense.amount.toFixed(2),
      expense.vehicle?.licensePlate ?? "",
      expense.trip?.referenceCode ?? "",
      `"${expense.note.replaceAll('"', '""')}"`,
    ].join(","),
  );

  const csv = [header, ...rows].join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fleetflow-monthly-${format(new Date(), "yyyy-MM")}.csv"`,
    },
  });
}
