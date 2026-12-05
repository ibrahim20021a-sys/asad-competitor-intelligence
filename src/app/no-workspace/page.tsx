import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "لا توجد مساحة عمل" };

export default async function NoWorkspace() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.org) redirect("/dashboard");
  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-md text-center">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <h1 className="text-xl font-bold">حسابك غير مرتبط بأي مساحة عمل</h1>
        <p className="mt-3 text-sm leading-7 text-ink-300">
          ربما أُزلت من فريق كنت فيه. اطلب من مدير فريقك إضافتك مجدداً باستخدام بريدك
          <span className="mx-1 font-mono text-gold-400" dir="ltr">{user.email}</span>
          أو سجّل خروجك وأنشئ مساحة عمل جديدة ببريد آخر.
        </p>
        <form action="/auth/signout" method="post" className="mt-6">
          <button className="btn-ghost w-full" type="submit">تسجيل الخروج</button>
        </form>
      </div>
    </div>
  );
}
