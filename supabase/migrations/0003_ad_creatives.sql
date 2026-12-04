-- تحليل بصري للإعلان (من صورة مرفوعة) + طريقة الإدخال (manual | bulk_paste | image)
alter table public.ads add column if not exists creative jsonb;
alter table public.ads add column if not exists entry_method text;

-- مخزن صور الإعلانات: قراءة عامة عبر رابط غير قابل للتخمين، والرفع عبر مفتاح الخدمة فقط (لا سياسات insert)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ad-creatives', 'ad-creatives', true, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
