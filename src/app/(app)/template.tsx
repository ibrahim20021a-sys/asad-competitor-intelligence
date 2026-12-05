/** يعيد تشغيل حركة الظهور مع كل تنقّل بين صفحات لوحة التحكم. */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-enter">{children}</div>;
}
