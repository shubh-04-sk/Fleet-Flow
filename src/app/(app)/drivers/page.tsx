"use client";

import { FormEvent, useMemo, useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import { useFleetApi } from "@/components/useFleetApi";
import styles from "../pages.module.css";

type Driver = {
  id: string;
  fullName: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  safetyScore: number;
  status: string;
};

export default function DriversPage() {
  const { data, loading, error, reload } = useFleetApi<Driver>("/api/drivers");
  const [query, setQuery] = useState("");
  const [formError, setFormError] = useState("");

  const filtered = useMemo(
    () =>
      data.filter((item) =>
        `${item.fullName} ${item.licenseNumber}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [data, query],
  );

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const formData = new FormData(event.currentTarget);
    const payload = {
      fullName: String(formData.get("fullName")),
      licenseNumber: String(formData.get("licenseNumber")),
      licenseExpiryDate: String(formData.get("licenseExpiryDate")),
      safetyScore: Number(formData.get("safetyScore")),
    };
    const res = await fetch("/api/drivers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setFormError("Create failed for current role.");
      return;
    }
    event.currentTarget.reset();
    reload();
  }

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/drivers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    reload();
  }

  return (
    <main className={styles.page}>
      <h2 className={styles.title}>Driver Management</h2>
      <section className={styles.card}>
        <form className={styles.formGrid} onSubmit={onCreate}>
          <input className={styles.input} name="fullName" placeholder="Driver Name" required />
          <input className={styles.input} name="licenseNumber" placeholder="License Number" required />
          <input className={styles.input} name="licenseExpiryDate" type="date" required />
          <input className={styles.input} name="safetyScore" type="number" min={0} max={100} defaultValue={100} required />
          <button className={styles.button}>Add Driver</button>
        </form>
        {formError ? <p className={styles.error}>{formError}</p> : null}
      </section>

      <section className={styles.toolbar}>
        <input
          className={styles.input}
          placeholder="Filter by name/license"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </section>

      <section className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Name</th>
              <th>License</th>
              <th>Expiry</th>
              <th>Safety</th>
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
              <tr><td colSpan={6}>No drivers found.</td></tr>
            ) : (
              filtered.map((driver) => (
                <tr key={driver.id}>
                  <td>{driver.fullName}</td>
                  <td>{driver.licenseNumber}</td>
                  <td>{new Date(driver.licenseExpiryDate).toLocaleDateString()}</td>
                  <td>{driver.safetyScore}</td>
                  <td><StatusBadge value={driver.status} /></td>
                  <td>
                    <div className={styles.rowActions}>
                      <button className={styles.buttonGhost} onClick={() => updateStatus(driver.id, "ON_DUTY")}>On Duty</button>
                      <button className={styles.buttonGhost} onClick={() => updateStatus(driver.id, "SUSPENDED")}>Suspend</button>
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
