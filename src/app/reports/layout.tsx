import { requireUser } from "@/lib/auth";

export default async function ReportsLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <main>{children}</main>;
}
