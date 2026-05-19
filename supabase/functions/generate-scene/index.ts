// Supabase Edge Function: generate-scene
// Deploy with --no-verify-jwt. Keep GEMINI_API_KEY in Supabase Secrets only.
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
    const { prompt } = await req.json();
    if (!prompt) throw new Error('Missing prompt');
    const strictPrompt = `${prompt}\n\nCRITICAL: Generate a NEW image. Do not return, copy, or reuse any reference image as the final output. References are only for identity/style continuity.`;
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent?key=${apiKey}`;
    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: strictPrompt }] }],
        generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
      })
    });
    const json = await geminiRes.json();
    if (!geminiRes.ok) return new Response(JSON.stringify({ error: json }), { status: geminiRes.status, headers: { ...cors, 'Content-Type': 'application/json' } });
    let base64 = null;
    const parts = json?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part?.inlineData?.data) { base64 = part.inlineData.data; break; }
      if (part?.inline_data?.data) { base64 = part.inline_data.data; break; }
    }
    if (!base64) throw new Error('Gemini returned no image data');
    return new Response(JSON.stringify({ imageDataUrl: `data:image/png;base64,${base64}` }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e?.message || e) }), { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
});
