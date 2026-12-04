import type { Metadata } from "next";
import { CompetitorForm } from "@/components/CompetitorForm";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "إضافة منافس" };

export default async function NewCompetitor() {
  await requireUser(["admin", "analyst"]);
  return (
    <>
      <PageHeader title="إضافة منافس" subtitle="روابط الحسابات العامة ورقم الصفحة في مكتبة إعلانات Meta" />
      <CompetitorForm />
    </>
  );
}
