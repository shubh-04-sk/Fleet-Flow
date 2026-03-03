"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "./app-shell.module.css";

type User = {
  name: string;
  role: string;
};

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/vehicles", label: "Vehicles" },
  { href: "/drivers", label: "Drivers" },
  { href: "/trips", label: "Trips" },
  { href: "/maintenance", label: "Maintenance" },
  { href: "/expenses", label: "Fuel & Costs" },
  { href: "/analytics", label: "Analytics" },
];

export default function AppShell({
  user,
  children,
}: Readonly<{ user: User; children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className={styles.root}>
      <aside className={styles.sidebar}>
        <h1 className={styles.brand}>FleetFlow</h1>
        <p className={styles.caption}>Modular Fleet Ops</p>
        <nav className={styles.nav}>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.navLink} ${pathname === link.href ? styles.active : ""}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <section className={styles.main}>
        <header className={styles.header}>
          <div>
            <strong>{user.name}</strong>
            <span className={styles.role}>{user.role}</span>
          </div>
          <button onClick={logout} className={styles.logoutButton}>
            Logout
          </button>
        </header>
        <div className={styles.content}>{children}</div>
      </section>
    </div>
  );
}
