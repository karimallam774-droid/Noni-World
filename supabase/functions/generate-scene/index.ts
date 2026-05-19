
// supabase/functions/generate-scene/index.ts
// Deploy name: generate-scene
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const { episodeId, sceneId, prompt } = await req.json();

    if (!prompt || !sceneId) throw new Error("Missing prompt or sceneId.");

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY in Supabase Secrets.");
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("Missing Supabase service secrets.");

    const strictPrompt = `${prompt}

ABSOLUTE OUTPUT RULES:
- Generate a NEW image only.
- Do not return or reuse any reference image.
- Keep Noni short fine fur texture.
- Keep Noni, Moka, house, and cloud city continuity locked.
- 16:9 cinematic premium child-friendly 3D animated scene.`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: strictPrompt }]
          }],
          generationConfig: {
            responseModalities: ["IMAGE", "TEXT"]
          }
        })
      }
    );

    const geminiData = await geminiRes.json();
    if (!geminiRes.ok) throw new Error(JSON.stringify(geminiData));

    const parts = geminiData?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find((p: any) => p.inlineData?.data);
    if (!imagePart) throw new Error("Gemini returned no image data.");

    const bytes = Uint8Array.from(atob(imagePart.inlineData.data), c => c.charCodeAt(0));
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const filePath = `${episodeId || "general"}/${sceneId}-${Date.now()}.png`;

    const upload = await supabase.storage.from("noni-generated").upload(filePath, bytes, {
      contentType: "image/png",
      upsert: true
    });
    if (upload.error) throw upload.error;

    const { data: publicUrl } = supabase.storage.from("noni-generated").getPublicUrl(filePath);
    const imageUrl = publicUrl.publicUrl;

    await supabase.from("generated_images").insert({
      episode_id: episodeId,
      scene_id: sceneId,
      image_url: imageUrl,
      prompt_used: strictPrompt,
      provider: "gemini",
      approved: false
    });

    await supabase.from("scenes").update({
      image_url: imageUrl,
      image_prompt_used: strictPrompt,
      status: "needs_review"
    }).eq("id", sceneId);

    return new Response(JSON.stringify({ ok: true, imageUrl }), {
      headers: { ...cors, "Content-Type": "application/json" }
    });

  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: e.message }), {
      status: 400,
      headers: { ...cors, "Content-Type": "application/json" }
    });
  }
});
