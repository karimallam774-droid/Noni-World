// Supabase Edge Function: analyze-story
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) throw new Error('Missing GEMINI_API_KEY secret');
    const { story } = await req.json();
    if (!story) throw new Error('Missing story');
    const prompt = `Split this Arabic Noni World story into strict production scenes. Return JSON only: {"scenes":[{"title":"","emotion":"","description":"","prompt":""}]}.
Rules: preserve Noni design, short visible fur, Moka smaller, Noni house and cloud world continuity. Story:\n${story}`;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
    const j = await r.json();
    const txt = j?.candidates?.[0]?.content?.parts?.map((p:any)=>p.text || '').join('') || '';
    const cleaned = txt.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return new Response(JSON.stringify(parsed), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e?.message || e) }), { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
});
