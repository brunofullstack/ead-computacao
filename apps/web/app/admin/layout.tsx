import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: "Painel administrativo", template: "%s | Painel administrativo" },
  robots: { index: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Each page checks again: a layout is not re-rendered on every navigation.
  await requireAdmin();
  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <p className="text-sm font-medium text-muted">Painel administrativo</p>
        <AdminNav />
      </div>
      {children}
    </div>
  );
}
