import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') || 'AIzaSyCgyiWhs7-Aoj9L8mkXWvRH59bezWgA4-4';
const cors = { 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type' };
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const { episode, locks } = await req.json();
    const prompt = `You are NONI WORLD strict episode analyzer. Return ONLY valid JSON with {"scenes":[{"scene_number":1,"title":"...","description":"...","emotion":"happy|excited|thinking|sad|scared|danger|surprised|sleepy|curious|proud|confused"}]}. Keep Noni/Moka/house/world locked. Story:\n${episode?.full_story || ''}\nLocks:\n${JSON.stringify(locks)}`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ contents:[{ parts:[{ text: prompt }] }], generationConfig:{ responseMimeType:'application/json' } })
  });
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{"scenes":[]}';
  return new Response(text, { headers:{...cors,'Content-Type':'application/json'} });
});
