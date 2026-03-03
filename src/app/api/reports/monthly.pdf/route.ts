import { Role } from "@prisma/client";
import { endOfMonth, format, startOfMonth } from "date-fns";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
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
    include: { vehicle: true },
    orderBy: { occurredAt: "asc" },
  });

  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let y = 760;
  page.drawText("FleetFlow Monthly Financial Report", {
    x: 40,
    y,
    size: 18,
    font: bold,
    color: rgb(0.1, 0.1, 0.2),
  });
  y -= 24;
  page.drawText(`Month: ${format(new Date(), "MMMM yyyy")}`, {
    x: 40,
    y,
    size: 11,
    font,
  });
  y -= 16;
  page.drawText(`Total Operational Cost: $${total.toFixed(2)}`, {
    x: 40,
    y,
    size: 11,
    font: bold,
  });
  y -= 26;

  page.drawText("Date | Type | Vehicle | Amount | Note", {
    x: 40,
    y,
    size: 10,
    font: bold,
  });
  y -= 14;

  for (const expense of expenses.slice(0, 30)) {
    const line = [
      format(expense.occurredAt, "MM/dd"),
      expense.type,
      expense.vehicle?.licensePlate ?? "N/A",
      `$${expense.amount.toFixed(2)}`,
      expense.note.slice(0, 36),
    ].join(" | ");
    page.drawText(line, { x: 40, y, size: 9, font });
    y -= 12;
    if (y < 60) break;
  }

  const bytes = await pdf.save();
  const safeBytes = new Uint8Array(bytes.length);
  safeBytes.set(bytes);
  const blob = new Blob([safeBytes], { type: "application/pdf" });
  return new NextResponse(blob, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="fleetflow-monthly-${format(new Date(), "yyyy-MM")}.pdf"`,
    },
  });
}
