"use client";

import { FormEvent, useMemo, useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import { useFleetApi } from "@/components/useFleetApi";
import styles from "../pages.module.css";

type Vehicle = {
  id: string;
  licensePlate: string;
  model: string;
  loadCapacityKg: number;
  odometerKm: number;
  status: string;
};

export default function VehiclesPage() {
  const { data, loading, error, reload } = useFleetApi<Vehicle>("/api/vehicles");
  const [query, setQuery] = useState("");
  const [formError, setFormError] = useState("");

  const filtered = useMemo(
    () =>
      data.filter((item) =>
        `${item.licensePlate} ${item.model}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [data, query],
  );

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const formData = new FormData(event.currentTarget);
    const payload = {
      licensePlate: String(formData.get("licensePlate")),
      model: String(formData.get("model")),
      loadCapacityKg: Number(formData.get("loadCapacityKg")),
      odometerKm: Number(formData.get("odometerKm")),
      purchaseCost: Number(formData.get("purchaseCost")),
    };
    const res = await fetch("/api/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setFormError("Create failed (requires Fleet Manager role).");
      return;
    }
    event.currentTarget.reset();
    reload();
  }

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/vehicles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    reload();
  }

  async function removeVehicle(id: string) {
    await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
    reload();
  }

  return (
    <main className={styles.page}>
      <h2 className={styles.title}>Vehicle Registry</h2>

      <section className={styles.card}>
        <form className={styles.formGrid} onSubmit={onCreate}>
          <input className={styles.input} name="licensePlate" placeholder="License Plate" required />
          <input className={styles.input} name="model" placeholder="Model" required />
          <input className={styles.input} name="loadCapacityKg" type="number" step="0.01" placeholder="Capacity (kg)" required />
          <input className={styles.input} name="odometerKm" type="number" step="0.01" placeholder="Odometer (km)" required />
          <input className={styles.input} name="purchaseCost" type="number" step="0.01" placeholder="Purchase Cost" required />
          <button className={styles.button}>Add Vehicle</button>
        </form>
        {formError ? <p className={styles.error}>{formError}</p> : null}
      </section>

      <section className={styles.toolbar}>
        <input
          className={styles.input}
          placeholder="Filter by license/model"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </section>

      <section className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Plate</th>
              <th>Model</th>
              <th>Capacity</th>
              <th>Odometer</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6}>Loading...</td></tr>
            ) : error ? (
              <tr><td colSpan={6}>{error}</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6}>No vehicles found.</td></tr>
            ) : (
              filtered.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td>{vehicle.licensePlate}</td>
                  <td>{vehicle.model}</td>
                  <td>{vehicle.loadCapacityKg} kg</td>
                  <td>{vehicle.odometerKm} km</td>
                  <td><StatusBadge value={vehicle.status} /></td>
                  <td>
                    <div className={styles.rowActions}>
                      <button className={styles.buttonGhost} onClick={() => updateStatus(vehicle.id, "AVAILABLE")}>Set Available</button>
                      <button className={styles.buttonGhost} onClick={() => updateStatus(vehicle.id, "RETIRED")}>Retire</button>
                      <button className={styles.buttonDanger} onClick={() => removeVehicle(vehicle.id)}>Delete</button>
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
