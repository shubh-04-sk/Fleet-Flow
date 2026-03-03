"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./login.module.css";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      email: String(formData.get("email") || ""),
      password: String(formData.get("password") || ""),
    };

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setLoading(false);
    if (!response.ok) {
      setError("Invalid credentials.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className={styles.wrap}>
      <section className={styles.card}>
        <h1 className={styles.title}>FleetFlow Login</h1>
        <p className={styles.sub}>Role-based access for fleet operations.</p>
        <form className={styles.form} onSubmit={onSubmit}>
          <label className={styles.label}>
            Email
            <input className={styles.input} name="email" type="email" required />
          </label>
          <label className={styles.label}>
            Password
            <input className={styles.input} name="password" type="password" required />
          </label>
          {error ? <p className={styles.error}>{error}</p> : null}
          <button className={styles.button} disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
        <p className={styles.demo}>
          Demo users: manager@fleetflow.local / dispatcher@fleetflow.local / safety@fleetflow.local / finance@fleetflow.local
          with password `Password123!`
        </p>
      </section>
    </main>
  );
}
