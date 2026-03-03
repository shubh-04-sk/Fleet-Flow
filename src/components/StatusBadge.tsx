import styles from "./status-badge.module.css";

type Props = {
  value: string;
};

export default function StatusBadge({ value }: Readonly<Props>) {
  const normalized = value.toUpperCase();
  const tone =
    normalized.includes("AVAILABLE") || normalized.includes("COMPLETED") || normalized.includes("ON_DUTY")
      ? "ok"
      : normalized.includes("DRAFT") || normalized.includes("DISPATCHED")
        ? "warn"
        : normalized.includes("CANCELLED") || normalized.includes("SUSPENDED") || normalized.includes("RETIRED")
          ? "danger"
          : "muted";
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {value.replaceAll("_", " ")}
    </span>
  );
}
