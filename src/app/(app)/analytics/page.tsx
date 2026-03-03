"use client";

import { useEffect, useState } from "react";
import styles from "../pages.module.css";

type Summary = {
  utilizationRate: number;
  fuelEfficiency: number;
  monthlyCost: number;
  totalTrips: number;
  completedTrips: number;
  vehicleRoi: Array<{
    vehicleId: string;
    licensePlate: string;
    roiPercent: number;
    totalDistanceKm: number;
    monthlyCost: number;
  }>;
};

export default function AnalyticsPage() {
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/analytics/summary");
      if (!res.ok) {
        setError("Unable to load analytics.");
        return;
      }
      const json = await res.json();
      setData(json.data);
    }
    load();
  }, []);

  return (
    <main className={styles.page}>
      <h2 className={styles.title}>Operational Analytics & Reporting</h2>
      <section className={styles.toolbar}>
        <a href="/api/reports/monthly.csv" className={styles.button}>Export CSV</a>
        <a href="/api/reports/monthly.pdf" className={styles.button}>Export PDF</a>
      </section>
      {error ? <p className={styles.error}>{error}</p> : null}
      {data ? (
        <>
          <section className={styles.grid}>
            <article className={styles.card}>
              <p className={styles.cardLabel}>Utilization Rate</p>
              <p className={styles.cardValue}>{data.utilizationRate}%</p>
            </article>
            <article className={styles.card}>
              <p className={styles.cardLabel}>Fuel Efficiency</p>
              <p className={styles.cardValue}>{data.fuelEfficiency} km/L</p>
            </article>
            <article className={styles.card}>
              <p className={styles.cardLabel}>Monthly Cost</p>
              <p className={styles.cardValue}>${data.monthlyCost}</p>
            </article>
            <article className={styles.card}>
              <p className={styles.cardLabel}>Completed Trips</p>
              <p className={styles.cardValue}>{data.completedTrips}/{data.totalTrips}</p>
            </article>
          </section>

          <section className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>ROI %</th>
                  <th>Distance</th>
                  <th>Monthly Cost</th>
                </tr>
              </thead>
              <tbody>
                {data.vehicleRoi.map((item) => (
                  <tr key={item.vehicleId}>
                    <td>{item.licensePlate}</td>
                    <td>{item.roiPercent}%</td>
                    <td>{item.totalDistanceKm} km</td>
                    <td>${item.monthlyCost}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      ) : (
        <p>Loading analytics...</p>
      )}
    </main>
  );
}
