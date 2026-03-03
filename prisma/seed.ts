import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

const users = [
  {
    name: "Fleet Manager",
    email: "manager@fleetflow.local",
    password: "Password123!",
    role: Role.FLEET_MANAGER,
  },
  {
    name: "Dispatcher",
    email: "dispatcher@fleetflow.local",
    password: "Password123!",
    role: Role.DISPATCHER,
  },
  {
    name: "Safety Officer",
    email: "safety@fleetflow.local",
    password: "Password123!",
    role: Role.SAFETY_OFFICER,
  },
  {
    name: "Financial Analyst",
    email: "finance@fleetflow.local",
    password: "Password123!",
    role: Role.FINANCIAL_ANALYST,
  },
] as const;

async function main() {
  for (const user of users) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
        passwordHash,
      },
      create: {
        name: user.name,
        email: user.email,
        role: user.role,
        passwordHash,
      },
    });
  }

  console.log("Seed completed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
