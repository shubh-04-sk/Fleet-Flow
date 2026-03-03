import { Role } from "@prisma/client";

export const managerAndDispatcher = [Role.FLEET_MANAGER, Role.DISPATCHER];
export const managerDispatcherSafety = [
  Role.FLEET_MANAGER,
  Role.DISPATCHER,
  Role.SAFETY_OFFICER,
];
export const allRoles = [
  Role.FLEET_MANAGER,
  Role.DISPATCHER,
  Role.SAFETY_OFFICER,
  Role.FINANCIAL_ANALYST,
];
