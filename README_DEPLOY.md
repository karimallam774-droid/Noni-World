# Noni World System v4 Premium

## Demo login
- admin / admin123
- designer / designer123

## Important fix
The Generate Scene button never uses reference images as fake generated output. References are only shown inside Sources.

## Supabase Edge Functions from GitHub only
Add these GitHub Repository Secrets:
- SUPABASE_ACCESS_TOKEN
- SUPABASE_PROJECT_REF = qkauchlfbvqhakrxoxej

Add this Supabase Secret in Supabase Dashboard:
- GEMINI_API_KEY

Then run the GitHub Action: Deploy Supabase Edge Functions.
