# NONI WORLD v2 — Username Login Setup

## Demo يعمل فورًا بدون Supabase
- Username: `admin` / Password: `admin123`
- Username: `designer` / Password: `designer123`

## Supabase Auth الحقيقي
الواجهة تستخدم Username لكن داخليًا يتم تحويله إلى Email وهمي:
- `admin` => `admin@noniworld.local`
- `designer` => `designer@noniworld.local`

لازم تنشئ المستخدمين دول في Supabase Authentication بنفس الباسورد، ثم تضيف صفوف profiles:

```sql
insert into public.profiles(id, email, role)
select id, email, 'admin'
from auth.users where email = 'admin@noniworld.local'
on conflict (id) do update set role='admin';

insert into public.profiles(id, email, role)
select id, email, 'designer'
from auth.users where email = 'designer@noniworld.local'
on conflict (id) do update set role='designer';
```

## Forgot Password
زر "نسيت كلمة المرور" يرسل Reset Link عبر Supabase Auth. لو تستخدم email وهمي `noniworld.local` لن يصلك الإيميل، لذلك يمكن كتابة Recovery Email حقيقي في البانل.

## Change Password
بعد الدخول من Supabase، افتح Settings واستخدم Change Password Panel.

## Gemini API Key
تم وضع المفتاح الذي أرسلته كـ fallback داخل Edge Functions، وأيضًا داخل `supabase/.env.local`.
الأفضل إنتاجيًا أن تضبطه كـ Secret:

```bash
supabase secrets set GEMINI_API_KEY="YOUR_KEY"
supabase functions deploy analyze-story --no-verify-jwt
supabase functions deploy generate-scene --no-verify-jwt
```
