"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div className="max-w-md">
        <div className="text-xl font-bold text-red-300">حدث خطأ غير متوقع</div>
        <p className="mt-2 text-sm text-ink-400">{error.digest ? `رمز الخطأ: ${error.digest}` : "حاول مرة أخرى."}</p>
        <button onClick={reset} className="btn-gold mt-6">إعادة المحاولة</button>
      </div>
    </main>
  );
}
