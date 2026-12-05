import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import { CreateWorkspaceForm } from "@/components/CreateWorkspaceForm";
import { getCurrentUser } from "@/lib/auth";
import { hasCreatedOrg } from "@/lib/orgs";
import { TRIAL_DAYS } from "@/lib/plans";

export const metadata: Metadata = { title: "مساحة العمل" };

export default async function NoWorkspace() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.org) redirect("/dashboard");
  const canCreate = !(await hasCreatedOrg(user.id));

  return (
    <div className="relative isolate grid min-h-screen place-items-center overflow-hidden p-4">
      <AuroraBackground />
      <div className="card glow-border animate-enter w-full max-w-md bg-ink-850/80 text-center backdrop-blur-xl">
        <div className="mb-6 flex justify-center"><Logo /></div>
        {canCreate ? (
          <>
            <h1 className="text-xl font-bold">أهلاً {user.full_name ?? ""} 👋</h1>
            <p className="mb-6 mt-2 text-sm leading-7 text-ink-300">
              خطوة أخيرة: اكتب اسم شركتك حتى نجهّز مساحة عملك مع تجربة مجانية {TRIAL_DAYS} يوماً.
            </p>
            <CreateWorkspaceForm />
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold">حسابك غير مرتبط بأي مساحة عمل</h1>
            <p className="mt-3 text-sm leading-7 text-ink-300">
              ربما أُزلت من فريق كنت فيه. اطلب من مدير فريقك إضافتك مجدداً باستخدام بريدك
              <span className="mx-1 font-mono text-gold-400" dir="ltr">{user.email}</span>
              أو تواصل معنا لتفعيل اشتراك.
            </p>
          </>
        )}
        <form action="/auth/signout" method="post" className="mt-6">
          <button className="btn-ghost w-full" type="submit">تسجيل الخروج</button>
        </form>
      </div>
    </div>
  );
}
