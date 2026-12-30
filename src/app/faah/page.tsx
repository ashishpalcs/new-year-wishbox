import type { Metadata } from "next";
import { Suspense } from "react";
import { adminKeyConfigured, isAdmin } from "@/lib/admin-auth";
import { adminBoxes, adminCards, adminGifts, adminStats } from "@/lib/admin-store";
import { AdminDashboard } from "./AdminDashboard";
import { AdminLogin } from "./AdminLogin";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<p className="py-20 text-center text-mist">Loading dashboard…</p>}>
      <Load />
    </Suspense>
  );
}

async function Load() {
  if (!(await isAdmin())) {
    return <AdminLogin configured={adminKeyConfigured()} />;
  }
  const [stats, boxes, gifts, cards] = await Promise.all([
    adminStats(),
    adminBoxes(),
    adminGifts(),
    adminCards(),
  ]);
  return <AdminDashboard stats={stats} boxes={boxes} gifts={gifts} cards={cards} />;
}
