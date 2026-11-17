import { NextRequest, NextResponse } from "next/server";
import { Client } from "@gradio/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let cachedClient: any = null;

async function getFluxClient(token: string) {
  if (!cachedClient) {
    cachedClient = await Client.connect("black-forest-labs/FLUX.1-schnell", {
      token: token as any,
    });
  }
  return cachedClient;
}

export async function GET(req: NextRequest) {
  const token = process.env.HF_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "HF_TOKEN is not configured in .env" }, { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const prompt = searchParams.get("prompt");
  if (!prompt || !prompt.trim()) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  const rawSeed = searchParams.get("seed");
  const seed = rawSeed ? parseInt(rawSeed, 10) : Math.floor(Math.random() * 1000000);
  const width = Math.min(1024, Math.max(512, parseInt(searchParams.get("width") || "768", 10)));
  const height = Math.min(1024, Math.max(512, parseInt(searchParams.get("height") || "768", 10)));

  try {
    const client = await getFluxClient(token);
    const result: any = await client.predict("/infer", {
      prompt: prompt.trim(),
      seed: isNaN(seed) ? 0 : seed,
      randomize_seed: !rawSeed,
      width,
      height,
      num_inference_steps: 4,
    });

    const fileUrl = result?.data?.[0]?.url;
    if (!fileUrl) {
      throw new Error("No image URL returned by FLUX model.");
    }

    const imageRes = await fetch(fileUrl);
    if (!imageRes.ok) {
      throw new Error(`Failed to download generated image (${imageRes.status})`);
    }

    const arrayBuffer = await imageRes.arrayBuffer();
    const contentType = imageRes.headers.get("content-type") || "image/webp";

    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=604800, immutable",
      },
    });
  } catch (error: any) {
    console.error("FLUX Generation error:", error);
    // Reset cached client if connection dropped
    cachedClient = null;
    return NextResponse.json(
      { error: error?.message || "Failed to generate image with FLUX.1" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const token = process.env.HF_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "HF_TOKEN is not configured in .env" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const prompt = body?.prompt;
    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const seed = body.seed ?? Math.floor(Math.random() * 1000000);
    const width = body.width ?? 768;
    const height = body.height ?? 768;

    const client = await getFluxClient(token);
    const result: any = await client.predict("/infer", {
      prompt: prompt.trim(),
      seed,
      randomize_seed: !body.seed,
      width,
      height,
      num_inference_steps: 4,
    });

    const fileUrl = result?.data?.[0]?.url;
    return NextResponse.json({
      success: true,
      url: `/api/generate-image?prompt=${encodeURIComponent(prompt)}&seed=${seed}`,
      directUrl: fileUrl,
      seed,
    });
  } catch (error: any) {
    console.error("FLUX POST error:", error);
    cachedClient = null;
    return NextResponse.json({ error: error?.message || "Generation error" }, { status: 500 });
  }
}
