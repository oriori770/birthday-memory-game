import type { Metadata } from "next";
import { HostDashboard } from "@/components/host/HostDashboard";

export const metadata: Metadata = {
  title: "לוח בקרה למנחה — משחק הזיכרון והמשימות",
  description: "שליטה בזמן אמת בשלבי המשחק, אישור משימות ומעקב אחרי כל השחקנים.",
};

export default function HostPage() {
  return <HostDashboard />;
}
