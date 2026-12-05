import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { requireUser } from "@/lib/auth";
import { daysLeft, orgState } from "@/lib/plans";
import { NotificationBell } from "@/components/NotificationBell";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import { listNotifications } from "@/lib/notifications-inapp";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const org = user.org!;
  const state = orgState(org);
  const left = daysLeft(org);
  const notes = await listNotifications(org.id, user.id);

  let banner: React.ReactNode = null;
  if (state === "trialing" && left !== null) {
    banner = (
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold-700/60 bg-gold-500/5 px-4 py-2.5 text-sm">
        <span>
          أنت بالتجربة المجانية — باقي <b className="text-gold-400">{left}</b> {left === 1 ? "يوم" : "أيام"}.
        </span>
        <Link href="/subscription" className="font-semibold text-gold-400 hover:underline">اختر باقتك ←</Link>
      </div>
    );
  } else if (state === "active_paid" && left !== null && left <= 5) {
    banner = (
      <div className="no-print mb-6 rounded-xl border border-gold-700/60 bg-gold-500/5 px-4 py-2.5 text-sm">
        اشتراكك ينتهي خلال {left} {left === 1 ? "يوم" : "أيام"}. <Link href="/subscription" className="font-semibold text-gold-400 hover:underline">جدّد الآن</Link>
      </div>
    );
  } else if (state === "expired" || state === "suspended") {
    banner = (
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-800 bg-red-950/40 px-4 py-2.5 text-sm text-red-200">
        <span>
          {state === "expired"
            ? "انتهت فترة التجربة أو الاشتراك. بياناتك محفوظة ويمكنك تصفّحها، لكن الإضافة والتحليل متوقفان."
            : "مساحة العمل موقوفة مؤقتاً. تواصل مع الدعم."}
        </span>
        <Link href="/subscription" className="font-semibold underline">فعّل اشتراكك</Link>
      </div>
    );
  }

  return (
    <div className="relative isolate min-h-screen lg:flex">
      <AuroraBackground intensity={0.45} particles={false} grid={false} />
      <Sidebar
        name={user.full_name ?? user.email ?? ""}
        role={user.role}
        orgName={org.name}
        isPlatformAdmin={user.is_platform_admin}
      />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="no-print mb-4 flex justify-end">
          <NotificationBell items={notes.items} unread={notes.unread} readAt={notes.readAt} />
        </div>
        {banner}
        {children}
      </main>
    </div>
  );
}
