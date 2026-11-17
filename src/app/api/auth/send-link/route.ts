import { NextRequest, NextResponse } from "next/server";
import { createMagicToken, sendConfirmationEmail } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    // Determine the host origin
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
    const proto = req.headers.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
    const origin = `${proto}://${host}`;

    // Create 20-minute secure HMAC token
    const token = createMagicToken(email, 20);
    const verifyUrl = `${origin}/auth/verify?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`;

    // Send confirmation email
    const result = await sendConfirmationEmail(email, verifyUrl);

    if (!result.success && !result.preview) {
      return NextResponse.json(
        { error: result.error || "Could not send confirmation email. Please check server SMTP settings." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Confirmation link generated.",
      // Include previewUrl if SMTP isn't configured so developers can test in 1 click
      previewUrl: result.preview ? verifyUrl : undefined,
    });
  } catch (error: any) {
    console.error("send-link error:", error);
    return NextResponse.json({ error: error?.message || "Internal server error." }, { status: 500 });
  }
}
