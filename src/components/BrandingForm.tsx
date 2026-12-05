"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImageUp } from "lucide-react";

export function BrandingForm({ name, logoUrl, color }: { name: string; logoUrl: string | null; color: string | null }) {
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(logoUrl);
  const [file, setFile] = useState<File | null>(null);
  const [c, setC] = useState(color ?? "#d4af37");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [remove, setRemove] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const fd = new FormData();
    fd.set("color", c);
    if (file) fd.set("logo", file);
    if (remove && !file) fd.set("removeLogo", "1");
    const res = await fetch("/api/branding", { method: "POST", body: fd });
    const b = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: b.error ?? "تعذّر الحفظ" });
    setMsg({ ok: true, text: "انحفظت هويتك ✅ تطلع هسه على كل التقارير والروابط المشتركة." });
    setFile(null);
    setRemove(false);
    router.refresh();
  }

  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");

  return (
    <form onSubmit={save} className="grid gap-6 lg:grid-cols-2">
      <div className="card space-y-5">
        <div>
          <div className="label">الشعار (PNG أو JPG أو WEBP، حتى 1MB)</div>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-ink-600 p-4 hover:border-gold-600">
            <ImageUp className="h-5 w-5 text-gold-400" />
            <span className="text-sm text-ink-300">{file ? file.name : "اختر ملف الشعار"}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              setRemove(false);
              if (f) setPreview(URL.createObjectURL(f));
            }} />
          </label>
          {preview && !file ? (
            <button type="button" onClick={() => { setRemove(true); setPreview(null); }} className="mt-2 text-xs text-red-400 hover:underline">إزالة الشعار</button>
          ) : null}
        </div>
        <div>
          <label className="label" htmlFor="brand-color">اللون الأساسي</label>
          <div className="flex items-center gap-3">
            <input id="brand-color" type="color" value={c} onChange={(e) => setC(e.target.value)} className="h-10 w-16 cursor-pointer rounded border border-ink-600 bg-transparent" />
            <code dir="ltr" className="text-sm text-ink-300">{c}</code>
          </div>
        </div>
        {msg ? <p className={`rounded-lg p-3 text-sm ${msg.ok ? "bg-emerald-950/50 text-emerald-200" : "bg-red-950/50 text-red-300"}`}>{msg.text}</p> : null}
        <button className="btn-gold w-full" disabled={busy}>{busy ? "جارٍ الحفظ…" : "احفظ الهوية"}</button>
      </div>

      <div>
        <div className="mb-2 text-sm text-ink-400">معاينة غلاف التقرير</div>
        <div className="rounded-3xl border p-6" style={{ borderColor: c, background: `radial-gradient(ellipse at top right, ${c}2e, transparent 60%)` }}>
          <div className="flex items-center gap-3">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="الشعار" className="h-16 w-16 rounded-2xl bg-white object-contain p-1" />
            ) : (
              <div className="grid h-16 w-16 place-items-center rounded-2xl text-2xl font-black text-black" style={{ background: c }}>{initials}</div>
            )}
            <div>
              <div className="text-xl font-bold">{name}</div>
              <div className="text-xs text-ink-400">تقرير تحليل المنافسين</div>
            </div>
          </div>
          <div className="mt-10 text-xs font-semibold" style={{ color: c }}>تقرير تحليل المنافسين الإعلاني</div>
          <div className="mt-1 text-2xl font-black">تقرير المنافسين — اسم عميلك</div>
          <div className="mt-8 border-t-2 pt-3 text-xs text-ink-400" style={{ borderColor: c }}>مُعدّ من {name}</div>
        </div>
      </div>
    </form>
  );
}
