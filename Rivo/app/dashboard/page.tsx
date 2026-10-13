import type { Metadata } from "next";
import Dashboard from "./dashboard";

export const metadata: Metadata = {
  title: "RIVO — Customer Dashboard",
  description: "Your RIVO business performance dashboard.",
};

export default function DashboardPage() {
  return <Dashboard />;
}
