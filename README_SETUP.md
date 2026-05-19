# NONI WORLD — Episode Production System

## Important
Never put GEMINI_API_KEY inside GitHub or browser files. Store it in Supabase Secrets only.

## Files
- `index.html` — main UI
- `src/styles.css` — Noni identity UI
- `src/app.js` — app logic, roles, episodes, prompts, local demo and Supabase mode
- `supabase/schema.sql` — database tables + RLS policies
- `supabase/functions/analyze-story` — AI story-to-scenes function
- `supabase/functions/generate-scene` — Gemini image generation function
- `assets/references` — official Noni references copied from Sources

## Supabase Setup
1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Create users in Auth.
4. Insert profile rows:
   ```sql
   insert into public.profiles(id,email,role)
   values ('USER_UUID','admin@email.com','admin');
   ```
5. Create Storage bucket if you want permanent files: `noni-scenes`.
6. Add secret:
   ```bash
   supabase secrets set GEMINI_API_KEY=YOUR_KEY
   ```
7. Deploy functions:
   ```bash
   supabase functions deploy analyze-story
   supabase functions deploy generate-scene
   ```

## GitHub Pages
Upload all frontend files. The browser uses only Supabase URL and Anon Key. Gemini key stays secret in Edge Functions.

## Roles
- Admin: add/edit/delete episodes, story, scenes, prompts, locks, sources, tasks.
- Designer: view details, generate images, save/replace scene image only.
