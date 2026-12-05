import Link from "next/link";
import { Lock } from "lucide-react";
import { FEATURE_LABELS, minPlanFor, type Feature } from "@/lib/plans";

/** بطاقة تظهر مكان خدمة غير متوفرة في باقة الزبون. */
export function LockedFeature({ feature, text }: { feature: Feature; text?: string }) {
  const plan = minPlanFor(feature);
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-gold-700/60 bg-gold-500/5 p-8 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-gold-500/10">
        <Lock className="h-5 w-5 text-gold-400" />
      </div>
      <div className="font-bold">{FEATURE_LABELS[feature]} — مقفلة في باقتك</div>
      <p className="max-w-md text-sm leading-7 text-ink-300">
        {text ?? "هذه الخدمة متوفرة من باقة"} «{plan.name}» ({plan.priceUsd}$ شهرياً).
      </p>
      <Link href="/subscription" className="btn-gold">رقّي باقتك</Link>
    </div>
  );
}

/** زر صغير مقفل بدل زر خدمة. */
export function LockedButton({ feature, label }: { feature: Feature; label: string }) {
  return (
    <Link href="/subscription" className="btn-ghost opacity-80" title={`متوفرة من باقة «${minPlanFor(feature).name}»`}>
      <Lock className="h-4 w-4 text-gold-400" /> {label}
    </Link>
  );
}
