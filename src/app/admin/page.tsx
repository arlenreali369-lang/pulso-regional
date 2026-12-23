import type { Metadata } from "next";
import React from "react";
import { AdminClient } from "@/components/AdminClient";
import { SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Área Adm — ${SITE_NAME}`,
  robots: { index: false, follow: false }
};

export const dynamic = "force-dynamic";

export default function AdminPage() {
  return <AdminClient />;
}
