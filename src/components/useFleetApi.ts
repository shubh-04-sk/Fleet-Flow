"use client";

import { useCallback, useEffect, useState } from "react";

export function useFleetApi<T>(url: string) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Fetch failed");
    }
    const json = await res.json();
    return json.data || [];
  }, [url]);

  useEffect(() => {
    let isActive = true;

    async function sync() {
      try {
        const items = await load();
        if (!isActive) return;
        setData(items);
        setError("");
      } catch {
        if (!isActive) return;
        setError("Failed to load data");
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    const id = setInterval(() => {
      void sync();
    }, 12000);
    void sync();

    return () => {
      isActive = false;
      clearInterval(id);
    };
  }, [load]);

  return { data, setData, loading, error, reload: load };
}
