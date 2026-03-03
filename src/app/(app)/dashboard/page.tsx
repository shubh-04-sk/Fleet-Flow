import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import styles from "../pages.module.css";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const [vehicleCount, driverCount, tripCount, activeMaintenance] = await Promise.all([
    prisma.vehicle.count(),
    prisma.driver.count(),
    prisma.trip.count(),
    prisma.maintenanceLog.count({ where: { isCompleted: false } }),
  ]);

  const visibleKpis =
    user?.role === "FINANCIAL_ANALYST"
      ? [
          { label: "Total Trips", value: tripCount },
          { label: "Total Vehicles", value: vehicleCount },
        ]
      : [
          { label: "Vehicles", value: vehicleCount },
          { label: "Drivers", value: driverCount },
          { label: "Trips", value: tripCount },
          { label: "Active Maintenance", value: activeMaintenance },
        ];

  return (
    <main className={styles.page}>
      <h2 className={styles.title}>Operations Dashboard</h2>
      <section className={styles.grid}>
        {visibleKpis.map((kpi) => (
          <article key={kpi.label} className={styles.card}>
            <p className={styles.cardLabel}>{kpi.label}</p>
            <p className={styles.cardValue}>{kpi.value}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
