"use client";

import { FormEvent, useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import { useFleetApi } from "@/components/useFleetApi";
import styles from "../pages.module.css";

type Trip = {
  id: string;
  referenceCode: string;
  origin: string;
  destination: string;
  distanceKm: number;
  cargoWeightKg: number;
  status: string;
  vehicle: { licensePlate: string };
  driver: { fullName: string };
};

type Vehicle = {
  id: string;
  licensePlate: string;
  status: string;
};

type Driver = {
  id: string;
  fullName: string;
  status: string;
};

export default function TripsPage() {
  const trips = useFleetApi<Trip>("/api/trips");
  const vehicles = useFleetApi<Vehicle>("/api/vehicles");
  const drivers = useFleetApi<Driver>("/api/drivers");
  const [error, setError] = useState("");

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const payload = {
      origin: String(formData.get("origin")),
      destination: String(formData.get("destination")),
      distanceKm: Number(formData.get("distanceKm")),
      cargoWeightKg: Number(formData.get("cargoWeightKg")),
      vehicleId: String(formData.get("vehicleId")),
      driverId: String(formData.get("driverId")),
    };
    const res = await fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.json();
      setError(body.error || "Trip creation failed.");
      return;
    }
    event.currentTarget.reset();
    trips.reload();
  }

  async function transition(id: string, event: "dispatch" | "complete" | "cancel") {
    await fetch(`/api/trips/${id}/${event}`, { method: "POST" });
    trips.reload();
    vehicles.reload();
    drivers.reload();
  }

  return (
    <main className={styles.page}>
      <h2 className={styles.title}>Trip Dispatch & Lifecycle</h2>
      <section className={styles.card}>
        <form className={styles.formGrid} onSubmit={onCreate}>
          <input className={styles.input} name="origin" placeholder="Origin" required />
          <input className={styles.input} name="destination" placeholder="Destination" required />
          <input className={styles.input} name="distanceKm" type="number" step="0.01" placeholder="Distance (km)" required />
          <input className={styles.input} name="cargoWeightKg" type="number" step="0.01" placeholder="Cargo (kg)" required />
          <select className={styles.select} name="vehicleId" required>
            <option value="">Select Vehicle</option>
            {vehicles.data.filter((item) => item.status === "AVAILABLE").map((item) => (
              <option key={item.id} value={item.id}>{item.licensePlate}</option>
            ))}
          </select>
          <select className={styles.select} name="driverId" required>
            <option value="">Select Driver</option>
            {drivers.data.filter((item) => item.status === "ON_DUTY").map((item) => (
              <option key={item.id} value={item.id}>{item.fullName}</option>
            ))}
          </select>
          <button className={styles.button}>Create Draft Trip</button>
        </form>
        {error ? <p className={styles.error}>{error}</p> : null}
      </section>

      <section className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Ref</th>
              <th>Route</th>
              <th>Vehicle</th>
              <th>Driver</th>
              <th>Cargo</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {trips.loading ? (
              <tr><td colSpan={7}>Loading...</td></tr>
            ) : trips.data.length === 0 ? (
              <tr><td colSpan={7}>No trips created.</td></tr>
            ) : (
              trips.data.map((trip) => (
                <tr key={trip.id}>
                  <td>{trip.referenceCode}</td>
                  <td>{trip.origin} to {trip.destination} ({trip.distanceKm} km)</td>
                  <td>{trip.vehicle?.licensePlate}</td>
                  <td>{trip.driver?.fullName}</td>
                  <td>{trip.cargoWeightKg} kg</td>
                  <td><StatusBadge value={trip.status} /></td>
                  <td>
                    <div className={styles.rowActions}>
                      <button className={styles.button} onClick={() => transition(trip.id, "dispatch")}>Dispatch</button>
                      <button className={styles.buttonGhost} onClick={() => transition(trip.id, "complete")}>Complete</button>
                      <button className={styles.buttonDanger} onClick={() => transition(trip.id, "cancel")}>Cancel</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
