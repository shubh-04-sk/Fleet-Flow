import { DriverStatus, TripStatus, VehicleStatus } from "@prisma/client";

export function isLicenseExpired(licenseExpiryDate: Date) {
  return licenseExpiryDate.getTime() < Date.now();
}

export function canAssignVehicle(status: VehicleStatus) {
  return status === VehicleStatus.AVAILABLE;
}

export function canAssignDriver(
  driverStatus: DriverStatus,
  licenseExpiryDate: Date,
) {
  return driverStatus === DriverStatus.ON_DUTY && !isLicenseExpired(licenseExpiryDate);
}

export function validateCargoWeight(
  cargoWeightKg: number,
  loadCapacityKg: number,
) {
  return cargoWeightKg <= loadCapacityKg;
}

export function isTripClosable(status: TripStatus) {
  return status === TripStatus.DISPATCHED;
}
