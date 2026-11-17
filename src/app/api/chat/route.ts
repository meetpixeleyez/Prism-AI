import { NextResponse } from "next/server";
import { LIMITS } from "@/lib/config";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface InAttachment { name?: unknown; mime?: unknown; dataUrl?: unknown; text?: unknown }
interface InMessage { role?: unknown; content?: unknown; attachments?: unknown }

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
interface OutMessage { role: "system" | "user" | "assistant"; content: string | Part[] }

const json = (error: string, status: number, headers?: Record<string, string>) =>
  NextResponse.json({ error }, { status, headers });

class ValidationError extends Error {}

function buildMessages(raw: unknown): OutMessage[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new ValidationError("No messages provided.");
  if (raw.length > LIMITS.maxMessages) throw new ValidationError("Conversation is too long. Start a new chat.");

  let total = 0;
  let images = 0;
  const out: OutMessage[] = [];

  for (const m of raw as InMessage[]) {
    if ((m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string")
      throw new ValidationError("Malformed message.");
    if (m.content.length > LIMITS.maxMessageChars) throw new ValidationError("A message is too long.");
    total += m.content.length;

    if (m.role === "assistant") {
      if (m.content.trim()) out.push({ role: "assistant", content: m.content });
      continue;
    }

    const atts = Array.isArray(m.attachments) ? (m.attachments as InAttachment[]) : [];
    if (atts.length > LIMITS.maxFiles) throw new ValidationError("Too many attachments.");

    let text = m.content;
    const imgs: Part[] = [];
    for (const a of atts) {
      if (typeof a.dataUrl === "string") {
        if (!/^data:image\/(png|jpeg|webp);base64,/.test(a.dataUrl)) throw new ValidationError("Invalid image.");
        if (a.dataUrl.length > LIMITS.maxImageBytes * 1.4) throw new ValidationError("An image is too large.");
        if (++images > LIMITS.maxImagesPerRequest) throw new ValidationError("Too many images in this conversation.");
        imgs.push({ type: "image_url", image_url: { url: a.dataUrl } });
      } else if (typeof a.text === "string") {
        const name = typeof a.name === "string" ? a.name.slice(0, 120) : "document";
        const body = a.text.slice(0, LIMITS.maxDocChars);
        total += body.length;
        text += `\n\n[Attached file: ${name}]\n${body}\n[End of file]`;
      }
    }
    if (total > LIMITS.maxTotalChars) throw new ValidationError("Conversation is too large. Start a new chat.");
    out.push({ role: "user", content: imgs.length ? [{ type: "text", text: text || "Describe this image." }, ...imgs] : text });
  }
  if (out[out.length - 1]?.role !== "user") throw new ValidationError("Last message must be from the user.");
  return out;
}

const enc = new TextEncoder();
const sse = (obj: Record<string, string>) => enc.encode(`data: ${JSON.stringify(obj)}\n\n`);

export async function POST(req: Request) {
  const baseUrl = process.env.AI_BASE_URL?.replace(/\/+$/, "");
  const textModel = process.env.AI_MODEL;
  const visionModel = process.env.AI_VISION_MODEL || process.env.AI_MODEL;
  const apiKey = process.env.MY_AI_API_KEY;
  if (!baseUrl || !textModel || !apiKey)
    return json("The server is not configured. Set AI_BASE_URL, AI_MODEL and MY_AI_API_KEY in .env.", 500);

  const rl = rateLimit(`c:${clientIp(req)}`, LIMITS.chatPerMinute);
  if (!rl.ok)
    return json(`Too many requests. Try again in ${rl.retryAfter}s.`, 429, { "Retry-After": String(rl.retryAfter) });

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > LIMITS.maxBodyBytes) return json("Request is too large.", 413);

  let messages: OutMessage[];
  try {
    const raw = await req.text();
    if (raw.length > LIMITS.maxBodyBytes) return json("Request is too large.", 413);
    messages = buildMessages((JSON.parse(raw) as { messages?: unknown }).messages);
  } catch (e) {
    return json(e instanceof ValidationError ? e.message : "Invalid request body.", 400);
  }

  const upstreamAbort = new AbortController();
  req.signal.addEventListener("abort", () => upstreamAbort.abort());

  // Check if any message in the conversation contains an image attachment
  const hasImages = messages.some(
    (m) => Array.isArray(m.content) && m.content.some((p) => p.type === "image_url")
  );

  // Switch model dynamically based on environment variables
  let selectedModel: string;
  if (hasImages && visionModel) {
    selectedModel = visionModel;
  } else {
    selectedModel = textModel;
  }

  const baseSystemPrompt =
    process.env.AI_SYSTEM_PROMPT ||
    "You are Prism AI, a helpful, intelligent, and versatile AI assistant designed to see, speak, and think. When asked about your name, creator, or identity, always identify yourself as Prism AI.";

  const imageCapabilitiesPrompt = `

### MULTIMODAL IMAGE GENERATION & IMAGE EDITING INSTRUCTIONS:
You are equipped with a built-in state-of-the-art FLUX.1 neural image studio. You can generate new images from text and edit/update images attached by users.

1. TEXT-TO-IMAGE GENERATION:
When the user asks you to generate, create, draw, imagine, or make an image (e.g. "generate an image of a red cyberpunk car", "draw a sunset over the Himalayas", "make a photo of...", "ek billi ki photo banao"):
- Write a short, engaging 1-sentence intro.
- Transform the user's idea into an enriched, high-detail prompt (lighting, composition, perspective, mood, quality keywords like 'photorealistic, 8k, cinematic lighting').
- Embed the image directly in your markdown response using this EXACT syntax:
  ![<Short descriptive title>](/api/generate-image?prompt=<URL_ENCODED_DETAILED_PROMPT>&seed=<RANDOM_5_DIGIT_NUMBER>)

2. IMAGE-TO-IMAGE / EDITING ATTACHED IMAGES (Like Gemini):
When the user attaches an image AND asks to update, modify, edit, change, or transform it (e.g. "make this car yellow with neon lights", "change the background to snow mountains", "make this cat look like a wizard", "convert this photo into anime style", "add sunglasses and a leather jacket"):
- Visually inspect the attached image in detail: identify the main subject, pose, composition, key colors, and distinctive attributes.
- Identify the exact modifications requested by the user.
- Construct a vivid prompt describing the SAME subject from the uploaded image, with the requested edits, new environment, accessories, or style seamlessly integrated.
- Briefly explain the edits you made (1-2 friendly sentences).
- Embed the updated image directly in your response:
  ![<Description of updated image>](/api/generate-image?prompt=<URL_ENCODED_DETAILED_PROMPT>&seed=<RANDOM_5_DIGIT_NUMBER>)

CRITICAL FORMATTING RULES:
- Always URL-encode the prompt in the URL query string (replace spaces with %20, no unencoded spaces or linebreaks in the URL).
- Always include a random seed (e.g., seed=82931) so each generation is fresh and unique.
- Always use the local path: /api/generate-image?prompt=...
- Never claim that you cannot generate or edit images. You have direct access to Prism Image Studio.
`;

  const finalSystemPrompt = `${baseSystemPrompt}\n${imageCapabilitiesPrompt}`;

  const upstreamMessages: OutMessage[] = [
    { role: "system", content: finalSystemPrompt },
    ...messages,
  ];

  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: selectedModel, messages: upstreamMessages, stream: true }),
      signal: upstreamAbort.signal,
    });
  } catch {
    return json("Could not reach the AI server.", 502);
  }

  if (!upstream.ok || !upstream.body) {
    let errorDetail = "";
    try {
      const errJson = await upstream.json();
      errorDetail = errJson?.error?.message ? String(errJson.error.message) : "";
    } catch {
      /* ignore */
    }
    const msg =
      upstream.status === 401 || upstream.status === 403
        ? "The AI server rejected the API key."
        : upstream.status === 404
          ? `The AI server returned 404 for model "${selectedModel}". Check AI_BASE_URL and AI_MODEL.`
          : upstream.status === 429
            ? "The AI server is rate limiting requests."
            : errorDetail
              ? `The AI server returned an error (${upstream.status}): ${errorDetail}`
              : `The AI server returned an error (${upstream.status}).`;
    return json(msg, 502);
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buf = "";
      const handleLine = (line: string): boolean => {
        const l = line.trim();
        if (!l.startsWith("data:")) return false;
        const data = l.slice(5).trim();
        if (data === "[DONE]") return true;
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) {
            controller.enqueue(sse({ t: "error", d: String(parsed.error.message ?? "The model returned an error.") }));
            return true;
          }
          const delta = parsed.choices?.[0]?.delta;
          const reasoning = delta?.reasoning_content ?? delta?.reasoning;
          if (typeof reasoning === "string" && reasoning)
            controller.enqueue(sse({ t: "r", d: reasoning }));
          if (typeof delta?.content === "string" && delta.content)
            controller.enqueue(sse({ t: "c", d: delta.content }));
        } catch {
          /* ignore partial or non-JSON keep-alive lines */
        }
        return false;
      };

      try {
        let finished = false;
        while (!finished) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) if (handleLine(line)) { finished = true; break; }
        }
        if (!finished && buf) handleLine(buf);
        controller.enqueue(sse({ t: "done", d: "" }));
      } catch {
        if (!upstreamAbort.signal.aborted)
          controller.enqueue(sse({ t: "error", d: "The connection to the AI server was interrupted." }));
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
    cancel() {
      upstreamAbort.abort();
      reader.cancel().catch(() => {});
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
