import { z } from "zod";
import {
  DriverStatus,
  ExpenseType,
  MaintenanceType,
  Role,
  VehicleStatus,
} from "@prisma/client";

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

export const vehicleCreateSchema = z.object({
  licensePlate: z.string().min(3),
  model: z.string().min(2),
  loadCapacityKg: z.number().positive(),
  odometerKm: z.number().min(0),
  purchaseCost: z.number().min(0).default(0),
});

export const vehicleUpdateSchema = z.object({
  model: z.string().min(2).optional(),
  loadCapacityKg: z.number().positive().optional(),
  odometerKm: z.number().min(0).optional(),
  purchaseCost: z.number().min(0).optional(),
  status: z.enum(VehicleStatus).optional(),
});

export const driverCreateSchema = z.object({
  fullName: z.string().min(2),
  licenseNumber: z.string().min(3),
  licenseExpiryDate: z.string(),
  safetyScore: z.number().int().min(0).max(100).default(100),
});

export const driverUpdateSchema = z.object({
  fullName: z.string().min(2).optional(),
  safetyScore: z.number().int().min(0).max(100).optional(),
  status: z.enum(DriverStatus).optional(),
  licenseExpiryDate: z.string().optional(),
});

export const tripCreateSchema = z.object({
  origin: z.string().min(2),
  destination: z.string().min(2),
  distanceKm: z.number().positive(),
  cargoWeightKg: z.number().positive(),
  vehicleId: z.string().min(1),
  driverId: z.string().min(1),
});

export const maintenanceCreateSchema = z.object({
  vehicleId: z.string().min(1),
  type: z.enum(MaintenanceType),
  description: z.string().min(3),
  cost: z.number().min(0),
});

export const fuelCreateSchema = z.object({
  vehicleId: z.string().min(1),
  liters: z.number().positive(),
  cost: z.number().min(0),
  date: z.string(),
});

export const expenseCreateSchema = z.object({
  vehicleId: z.string().optional(),
  tripId: z.string().optional(),
  type: z.enum(ExpenseType),
  amount: z.number().min(0),
  note: z.string().min(2),
  occurredAt: z.string(),
});

export const userCreateSchema = z.object({
  name: z.string().min(2),
  email: z.email(),
  password: z.string().min(8),
  role: z.enum(Role),
});
