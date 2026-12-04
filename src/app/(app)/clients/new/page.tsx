import type { Metadata } from "next";
import { ClientForm } from "@/components/ClientForm";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "إضافة عميل" };

export default async function NewClient() {
  await requireUser(["admin", "analyst"]);
  return (
    <>
      <PageHeader title="إضافة عميل" subtitle="بيانات العميل تُستخدم في الأفكار الإعلانية والتقارير" />
      <ClientForm />
    </>
  );
}
