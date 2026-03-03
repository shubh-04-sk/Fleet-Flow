"use client";

import { FormEvent, useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import { useFleetApi } from "@/components/useFleetApi";
import styles from "../pages.module.css";

type Vehicle = { id: string; licensePlate: string; status: string };
type Maintenance = {
  id: string;
  type: string;
  description: string;
  cost: number;
  isCompleted: boolean;
  vehicle: { licensePlate: string };
};

export default function MaintenancePage() {
  const logs = useFleetApi<Maintenance>("/api/maintenance");
  const vehicles = useFleetApi<Vehicle>("/api/vehicles");
  const [error, setError] = useState("");

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const payload = {
      vehicleId: String(formData.get("vehicleId")),
      type: String(formData.get("type")),
      description: String(formData.get("description")),
      cost: Number(formData.get("cost")),
    };

    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setError("Maintenance log failed.");
      return;
    }
    event.currentTarget.reset();
    logs.reload();
    vehicles.reload();
  }

  async function complete(id: string) {
    await fetch(`/api/maintenance/${id}/complete`, { method: "POST" });
    logs.reload();
    vehicles.reload();
  }

  return (
    <main className={styles.page}>
      <h2 className={styles.title}>Maintenance & Service Logs</h2>
      <section className={styles.card}>
        <form className={styles.formGrid} onSubmit={onCreate}>
          <select className={styles.select} name="vehicleId" required>
            <option value="">Select Vehicle</option>
            {vehicles.data.filter((item) => item.status !== "RETIRED").map((item) => (
              <option key={item.id} value={item.id}>{item.licensePlate}</option>
            ))}
          </select>
          <select className={styles.select} name="type" required>
            <option value="PREVENTIVE">Preventive</option>
            <option value="REACTIVE">Reactive</option>
          </select>
          <input className={styles.input} name="description" placeholder="Description" required />
          <input className={styles.input} name="cost" type="number" step="0.01" placeholder="Cost" required />
          <button className={styles.button}>Create Log</button>
        </form>
        {error ? <p className={styles.error}>{error}</p> : null}
      </section>

      <section className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Vehicle</th>
              <th>Type</th>
              <th>Description</th>
              <th>Cost</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {logs.loading ? (
              <tr><td colSpan={6}>Loading...</td></tr>
            ) : logs.data.length === 0 ? (
              <tr><td colSpan={6}>No maintenance logs.</td></tr>
            ) : (
              logs.data.map((log) => (
                <tr key={log.id}>
                  <td>{log.vehicle?.licensePlate}</td>
                  <td>{log.type}</td>
                  <td>{log.description}</td>
                  <td>${log.cost.toFixed(2)}</td>
                  <td><StatusBadge value={log.isCompleted ? "COMPLETED" : "IN_SHOP"} /></td>
                  <td>
                    {!log.isCompleted ? (
                      <button className={styles.buttonGhost} onClick={() => complete(log.id)}>
                        Complete
                      </button>
                    ) : "Done"}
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
