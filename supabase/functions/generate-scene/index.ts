import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') || 'AIzaSyCgyiWhs7-Aoj9L8mkXWvRH59bezWgA4-4';
const cors = { 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type' };
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const { scene } = await req.json();
    const prompt = `${scene.prompt}\n\n${scene.negative_prompt}\nReturn one 16:9 image.`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${GEMINI_API_KEY}`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ contents:[{ parts:[{ text: prompt }] }] })
  });
  const data = await res.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p:any)=>p.inlineData?.data);
  if (!part) return new Response(JSON.stringify({ error:'No image returned from Gemini', raw:data }), { status:502, headers:{...cors,'Content-Type':'application/json'} });
  return new Response(JSON.stringify({ image_base64: part.inlineData.data, mime_type: part.inlineData.mimeType, image_url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` }), { headers:{...cors,'Content-Type':'application/json'} });
});
