import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div>
        <div className="text-5xl font-black text-gold-500">404</div>
        <p className="mt-2 text-ink-300">الصفحة أو العنصر المطلوب غير موجود.</p>
        <Link href="/dashboard" className="btn-gold mt-6">العودة للوحة التحكم</Link>
      </div>
    </main>
  );
}
