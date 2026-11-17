import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { verifyMagicToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";

    const check = verifyMagicToken(token);
    if (!check.valid || !check.email) {
      return NextResponse.json({ error: check.error || "Invalid or expired token." }, { status: 401 });
    }

    const email = check.email;
    const userId = crypto.createHash("md5").update(email).digest("hex").slice(0, 16);

    const user = {
      id: userId,
      email,
      name: email.split("@")[0],
      createdAt: Date.now(),
    };

    const response = NextResponse.json({ ok: true, user });

    // Set secure HTTP-only session cookie
    response.cookies.set("prism_session", JSON.stringify({ userId, email }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("verify error:", error);
    return NextResponse.json({ error: error?.message || "Verification failed." }, { status: 500 });
  }
}
