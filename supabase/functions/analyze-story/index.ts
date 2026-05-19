
// supabase/functions/analyze-story/index.ts
// Deploy name: analyze-story
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function fallbackScenes(story: string) {
  return [
    {
      scene_number: 1,
      title: "بداية الاكتشاف",
      description: story.slice(0, 220) || "نوني وموكا يبدآن مغامرة جديدة أمام بيت نوني فوق السحاب.",
      emotion: "curious"
    },
    {
      scene_number: 2,
      title: "لحظة التجربة",
      description: "نوني يحاول فهم الشيء الغريب بينما موكا يراقب بحماس.",
      emotion: "thinking"
    },
    {
      scene_number: 3,
      title: "النهاية السعيدة",
      description: "نوني وموكا يتعلمان درسًا لطيفًا وتنتهي الحلقة بمشهد دافئ.",
      emotion: "happy"
    }
  ];
}

function orbColor(emotion: string) {
  const map: Record<string,string> = {
    happy:"golden yellow", excited:"orange", thinking:"light blue", sad:"deep blue",
    scared:"purple", danger:"red", surprised:"bright white", sleepy:"soft blue",
    curious:"turquoise", proud:"strong gold", confused:"pink violet"
  };
  return map[emotion] || "golden yellow";
}

function promptFor(scene: any) {
  return `STRICT NONI WORLD IMAGE PROMPT
Apply NONI_MASTER_CHARACTER_LOCK.
Apply MOKA_MASTER_CHARACTER_LOCK.
Apply NONI_HOUSE_MASTER_LOCK.
Apply NONI_WORLD_MASTER_LOCK.

SCENE:
${scene.description}

EMOTION:
${scene.emotion}

ORB COLOR:
${orbColor(scene.emotion)}

CHARACTER LOCK:
Noni must remain the exact cyan-blue round character with visible very short fine fur texture, large glossy black eyes, small floating glowing orb above his head, same proportions, not plastic, not long fur.
Moka must remain a smaller brown-and-white puppy with cyan collar.
Noni is larger than Moka but smaller than the house door and furniture.

WORLD LOCK:
Magical city above clouds, soft pastel colors, rounded forms, warm safe child-friendly mood, premium 3D animated film quality.

CAMERA:
16:9 cinematic composition, soft global illumination, high quality, no redesign, no extra unrelated friends.`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const { episodeId, story } = await req.json();
    if (!episodeId) throw new Error("Missing episodeId.");

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("Missing Supabase service secrets.");

    // Reliable fallback parser. Gemini text analysis can be added later.
    const scenes = fallbackScenes(story || "");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    await supabase.from("scenes").delete().eq("episode_id", episodeId);

    for (const s of scenes) {
      await supabase.from("scenes").insert({
        episode_id: episodeId,
        scene_number: s.scene_number,
        title: s.title,
        description: s.description,
        emotion: s.emotion,
        orb_color: orbColor(s.emotion),
        prompt: promptFor(s),
        negative_prompt: "character redesign, different Noni, smooth plastic skin, long fur, wrong size, realistic horror, dark scary mood, extra friends, cars, city not above clouds",
        status: "not_started"
      });
    }

    return new Response(JSON.stringify({ ok: true, scenes }), {
      headers: { ...cors, "Content-Type": "application/json" }
    });

  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: e.message }), {
      status: 400,
      headers: { ...cors, "Content-Type": "application/json" }
    });
  }
});
