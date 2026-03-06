import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// ─── Configuration ───────────────────────────────────────────────────────────
const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY") || "";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
// Free model on OpenRouter — $0 per request
const AI_MODEL = "google/gemini-2.0-flash-lite-001";
const REQUEST_TIMEOUT_MS = 60_000;

// ─── Damage Analysis Prompt ──────────────────────────────────────────────────
function buildPrompt(vehicleInfo?: string): string {
    const vehicle = vehicleInfo || "Unknown vehicle.";
    return `You are an expert automotive damage assessor. Analyze this car damage image.

${vehicle}

Rules:
1. label MUST use snake_case (e.g. bumper_dent, hood_scratch).
2. confidence MUST be a float between 0.0 and 1.0.
3. If no car or damage is visible, set is_car_damage=false and return empty detections.
4. Be highly specific and accurate. Do not hallucinate damage that isn't clearly visible.

Example Output (Severe Damage):
{
  "is_car_damage": true,
  "detections": [
    {
      "label": "front_bumper_crack",
      "confidence": 0.95,
      "damage_type": "crack",
      "severity": "severe",
      "description": "Large vertical crack on the left side of the front bumper."
    }
  ],
  "overall_assessment": "The vehicle has severe frontal damage requiring bumper replacement."
}

Example Output (No Damage):
{
  "is_car_damage": false,
  "detections": [],
  "overall_assessment": "No visible car damage detected in the provided image."
}`;
}

// ─── Main Handler ────────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
    // CORS preflight
    if (req.method === "OPTIONS") {
        return new Response("ok", {
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Headers":
                    "authorization, x-client-info, apikey, content-type",
                "Access-Control-Allow-Methods": "POST, OPTIONS",
            },
        });
    }

    try {
        // 1. Verify authentication
        const authHeader = req.headers.get("Authorization");
        if (!authHeader) {
            return jsonResponse({ error: "Missing authorization header" }, 401);
        }

        const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
        const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
        const supabase = createClient(supabaseUrl, supabaseKey, {
            global: { headers: { Authorization: authHeader } },
        });

        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();
        if (authError || !user) {
            return jsonResponse({ error: "Unauthorized" }, 401);
        }

        // 2. Validate the OpenRouter API key is configured
        if (!OPENROUTER_API_KEY) {
            return jsonResponse(
                { error: "AI service not configured. Set OPENROUTER_API_KEY secret." },
                500
            );
        }

        // 3. Parse request body
        const body = await req.json();
        const { imageBase64, mimeType = "image/jpeg", vehicleInfo } = body;

        if (!imageBase64) {
            return jsonResponse({ error: "Missing imageBase64 in request body" }, 400);
        }

        // Validate payload size directly (~5MB hard stop to prevent edge timeouts/OOMs)
        if (imageBase64.length > 5_000_000) {
            return jsonResponse({ error: "Image file is too large. Please use a compressed image." }, 413);
        }

        // 4. Build the prompt
        const prompt = buildPrompt(vehicleInfo);

        // 5. Call OpenRouter API with retries
        const MAX_RETRIES = 2;
        let aiResponse: Response | null = null;

        for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

            try {
                aiResponse = await fetch(OPENROUTER_URL, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
                        "Content-Type": "application/json",
                        "HTTP-Referer": "https://cariq-app.com",
                        "X-Title": "CarIQ Damage Detection",
                    },
                    signal: controller.signal,
                    body: JSON.stringify({
                        model: AI_MODEL,
                        messages: [
                            {
                                role: "user",
                                content: [
                                    { type: "text", text: prompt },
                                    {
                                        type: "image_url",
                                        image_url: {
                                            url: `data:${mimeType};base64,${imageBase64}`,
                                        },
                                    },
                                ],
                            },
                        ],
                        temperature: 0.1,
                        max_tokens: 1024,
                        response_format: { type: "json_object" },
                    }),
                });

                if (aiResponse.ok) {
                    clearTimeout(timeoutId);
                    break; // Success
                }

                // If rate limited or server error, retry
                if (aiResponse.status === 429 || aiResponse.status >= 500) {
                    if (attempt < MAX_RETRIES) {
                        clearTimeout(timeoutId);
                        const delay = 2000 * Math.pow(2, attempt);
                        await new Promise(res => setTimeout(res, delay));
                        continue;
                    }
                }

                clearTimeout(timeoutId);
                break;
            } catch (error) {
                clearTimeout(timeoutId);
                if (attempt >= MAX_RETRIES) throw error;
                const delay = 2000 * Math.pow(2, attempt);
                await new Promise(res => setTimeout(res, delay));
            }
        }

        if (!aiResponse || !aiResponse.ok) {
            const errorText = aiResponse ? await aiResponse.text() : "No response";
            const status = aiResponse ? aiResponse.status : 500;
            console.error(`OpenRouter error (${status}):`, errorText);
            return jsonResponse(
                {
                    error: `AI service error (${status})`,
                    details:
                        status === 429
                            ? "Rate limit reached. Please try again in a moment."
                            : undefined,
                },
                status === 429 ? 429 : 502
            );
        }

        // 6. Parse AI response
        const result = await aiResponse.json();
        const textContent = result.choices?.[0]?.message?.content;

        if (!textContent) {
            return jsonResponse({ error: "No response from AI model" }, 502);
        }

        // Clean JSON from potential markdown wrappers
        let cleanJson = textContent.trim();
        if (cleanJson.startsWith("```")) {
            cleanJson = cleanJson
                .replace(/^```(?:json)?\s*\n?/, "")
                .replace(/\n?```\s*$/, "");
        }

        let parsed;
        try {
            parsed = JSON.parse(cleanJson);
        } catch {
            console.error("Failed to parse AI response:", cleanJson);
            return jsonResponse(
                { error: "AI returned invalid response format" },
                502
            );
        }

        // 7. Return the analysis result
        return jsonResponse({
            success: true,
            ...parsed,
            model: AI_MODEL,
            usage: result.usage || null,
        });
    } catch (err: unknown) {
        const error = err as Error;
        const isTimeout = error.name === "AbortError";
        console.error("Edge function error:", error.message);
        return jsonResponse(
            {
                error: isTimeout
                    ? "AI analysis timed out. Please try again."
                    : "Internal server error",
            },
            isTimeout ? 504 : 500
        );
    }
});

// Helper to create JSON responses with CORS headers
function jsonResponse(data: unknown, status = 200): Response {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers":
                "authorization, x-client-info, apikey, content-type",
        },
    });
}
