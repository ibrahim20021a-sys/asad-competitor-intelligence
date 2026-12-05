/** تعريف الإعدادات المسموح بها (مشترك بين الخادم والواجهة — بدون أسرار). */
export interface SettingDef {
  key: string;
  label: string;
  help: string;
  secret: boolean;
  env?: string;
  defaultValue?: string;
  options?: string[];
}

export const SETTING_DEFS: SettingDef[] = [
  {
    key: "meta_access_token",
    label: "Meta Access Token",
    help: "رمز وصول مستخدم/نظام من تطبيق Meta مُفعَّل عليه Ad Library API بعد تأكيد الهوية.",
    secret: true,
    env: "META_ACCESS_TOKEN",
  },
  {
    key: "meta_api_version",
    label: "إصدار Graph API",
    help: "مثال: v26.0 — راجع توثيق Meta لأحدث إصدار مدعوم.",
    secret: false,
    env: "META_API_VERSION",
    defaultValue: "v26.0",
  },
  {
    key: "meta_countries",
    label: "الدول (ad_reached_countries)",
    help: "رموز ISO مفصولة بفواصل مثل IQ,AE أو ALL.",
    secret: false,
    env: "META_COUNTRIES",
    defaultValue: "ALL",
  },
  {
    key: "ai_provider",
    label: "مزوّد الذكاء الاصطناعي",
    help: "gemini (فئة مجانية من Google) أو anthropic أو openai",
    secret: false,
    env: "AI_PROVIDER",
    defaultValue: "gemini",
    options: ["gemini", "anthropic", "openai"],
  },
  {
    key: "ai_model",
    label: "النموذج",
    help: "يُترك فارغاً للافتراضي: gemini-3.5-flash-lite / claude-sonnet-5-5 / gpt-5.",
    secret: false,
    env: "AI_MODEL",
  },
  {
    key: "gemini_api_key",
    label: "Gemini API Key (مجاني)",
    help: "من aistudio.google.com ← Get API key. الفئة المجانية لا تحتاج بطاقة، لكن لها حدود طلبات يومية.",
    secret: true,
    env: "GEMINI_API_KEY",
  },
  {
    key: "anthropic_api_key",
    label: "Anthropic API Key",
    help: "من console.anthropic.com",
    secret: true,
    env: "ANTHROPIC_API_KEY",
  },
  {
    key: "openai_api_key",
    label: "OpenAI API Key",
    help: "من platform.openai.com",
    secret: true,
    env: "OPENAI_API_KEY",
  },
  {
    key: "image_model",
    label: "نموذج توليد الصور",
    help: "الافتراضي bfl/flux-3.1-image عبر Vercel AI Gateway (يُدفع من رصيد Vercel). أو اكتب نموذج Gemini مثل gemini-3.1-flash-image ليستخدم مفتاح Gemini (يحتاج دفع على Google).",
    secret: false,
    env: "IMAGE_MODEL",
    defaultValue: "bfl/flux-3.1-image",
  },
  {
    key: "resend_api_key",
    label: "مفتاح Resend (إرسال الإيميلات)",
    help: "من resend.com ← API Keys. يُستخدم للتقرير الأسبوعي وتذكيرات الاشتراك. بدونه لا تُرسل أي رسالة.",
    secret: true,
    env: "RESEND_API_KEY",
  },
  {
    key: "email_from",
    label: "عنوان المرسل",
    help: "مثال: اصعد CI <reports@ibrahimiq.tech> — يجب أن يكون النطاق موثّقاً في Resend.",
    secret: false,
    env: "EMAIL_FROM",
    defaultValue: "اصعد CI <onboarding@resend.dev>",
  },
  {
    key: "site_url",
    label: "رابط المنصة",
    help: "يُستخدم في روابط الإيميلات. مثال: https://ci.ibrahimiq.tech",
    secret: false,
    env: "NEXT_PUBLIC_SITE_URL",
    defaultValue: "https://asad-competitor-intelligence.vercel.app",
  },
  {
    key: "billing_whatsapp",
    label: "واتساب الاشتراكات",
    help: "رقم واتساب بصيغة دولية بدون + (مثال: 9647700000000) يظهر للعملاء في صفحة الاشتراك.",
    secret: false,
    env: "BILLING_WHATSAPP",
    defaultValue: "9647711094000",
  },
  {
    key: "billing_instructions",
    label: "تعليمات الدفع",
    help: "تظهر للعملاء في صفحة الاشتراك: رقم زين كاش، الحساب المصرفي، أو أي طريقة دفع تقبلها.",
    secret: false,
    env: "BILLING_INSTRUCTIONS",
  },
  {
    key: "budget_assumptions",
    label: "افتراضات تقدير الميزانية (JSON)",
    help: "افتراضات قابلة للتعديل يعتمد عليها المقدّر — ليست بيانات سوق موثّقة.",
    secret: false,
  },
];

export const SETTING_KEYS = SETTING_DEFS.map((d) => d.key);

export function getSettingDef(key: string): SettingDef | undefined {
  return SETTING_DEFS.find((d) => d.key === key);
}
