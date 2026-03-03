"use client";

import { FormEvent, useState } from "react";
import { useFleetApi } from "@/components/useFleetApi";
import styles from "../pages.module.css";

type Vehicle = { id: string; licensePlate: string };
type Expense = {
  id: string;
  type: string;
  amount: number;
  note: string;
  occurredAt: string;
  vehicle?: { licensePlate: string } | null;
};

export default function ExpensesPage() {
  const expenses = useFleetApi<Expense>("/api/expenses");
  const vehicles = useFleetApi<Vehicle>("/api/vehicles");
  const [error, setError] = useState("");

  async function createFuel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const payload = {
      vehicleId: String(formData.get("vehicleId")),
      liters: Number(formData.get("liters")),
      cost: Number(formData.get("cost")),
      date: String(formData.get("date")),
    };
    const res = await fetch("/api/fuel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setError("Fuel log failed.");
      return;
    }
    event.currentTarget.reset();
    expenses.reload();
  }

  async function createExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const payload = {
      vehicleId: String(formData.get("vehicleId")) || undefined,
      type: String(formData.get("type")),
      amount: Number(formData.get("amount")),
      note: String(formData.get("note")),
      occurredAt: String(formData.get("occurredAt")),
    };
    const res = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setError("Expense entry failed.");
      return;
    }
    event.currentTarget.reset();
    expenses.reload();
  }

  return (
    <main className={styles.page}>
      <h2 className={styles.title}>Fuel & Expense Management</h2>
      <section className={styles.card}>
        <h3>Fuel Log</h3>
        <form className={styles.formGrid} onSubmit={createFuel}>
          <select className={styles.select} name="vehicleId" required>
            <option value="">Vehicle</option>
            {vehicles.data.map((item) => (
              <option key={item.id} value={item.id}>{item.licensePlate}</option>
            ))}
          </select>
          <input className={styles.input} name="liters" type="number" step="0.01" placeholder="Liters" required />
          <input className={styles.input} name="cost" type="number" step="0.01" placeholder="Cost" required />
          <input className={styles.input} name="date" type="date" required />
          <button className={styles.button}>Record Fuel</button>
        </form>
      </section>

      <section className={styles.card}>
        <h3>Other Expense</h3>
        <form className={styles.formGrid} onSubmit={createExpense}>
          <select className={styles.select} name="vehicleId">
            <option value="">Optional Vehicle</option>
            {vehicles.data.map((item) => (
              <option key={item.id} value={item.id}>{item.licensePlate}</option>
            ))}
          </select>
          <select className={styles.select} name="type" required>
            <option value="OTHER">Other</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="FUEL">Fuel</option>
          </select>
          <input className={styles.input} name="amount" type="number" step="0.01" placeholder="Amount" required />
          <input className={styles.input} name="occurredAt" type="date" required />
          <input className={styles.input} name="note" placeholder="Note" required />
          <button className={styles.button}>Record Expense</button>
        </form>
        {error ? <p className={styles.error}>{error}</p> : null}
      </section>

      <section className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Vehicle</th>
              <th>Amount</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {expenses.loading ? (
              <tr><td colSpan={5}>Loading...</td></tr>
            ) : expenses.data.length === 0 ? (
              <tr><td colSpan={5}>No expense entries.</td></tr>
            ) : (
              expenses.data.map((expense) => (
                <tr key={expense.id}>
                  <td>{new Date(expense.occurredAt).toLocaleDateString()}</td>
                  <td>{expense.type}</td>
                  <td>{expense.vehicle?.licensePlate || "N/A"}</td>
                  <td>${expense.amount.toFixed(2)}</td>
                  <td>{expense.note}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
