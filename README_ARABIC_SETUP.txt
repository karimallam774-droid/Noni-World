
# NONI WORLD SYSTEM v5 — FINAL AUTO SETUP

## Login
- admin / admin123
- designer / designer123

## Supabase SQL
افتح:
supabase/sql/NONI_WORLD_COMPLETE_SQL_EDITOR_SETUP.sql

انسخ كل الملف داخل Supabase SQL Editor واضغط Run.

## GitHub Secrets المطلوبة لتشغيل نشر Edge Functions تلقائيًا
في GitHub repo > Settings > Secrets and variables > Actions:

- SUPABASE_ACCESS_TOKEN
- SUPABASE_PROJECT_REF = qkauchlfbvqhakrxoxej

## Supabase Edge Function Secrets
في Supabase > Project Settings > Edge Functions Secrets:

- GEMINI_API_KEY
- SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY

ممنوع وضع GEMINI_API_KEY في config.js أو داخل الواجهة.

## ملاحظة مهمة
SQL Editor ينشئ الجداول والبكت والسياسات والبيانات التجريبية، لكنه لا يستطيع نشر Edge Functions.
نشر الـ Functions يتم أوتوماتيك بعد رفع المشروع على GitHub مع GitHub Actions.
