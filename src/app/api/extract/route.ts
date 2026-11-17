import { NextResponse } from "next/server";
import { LIMITS, DOC_EXTENSIONS } from "@/lib/config";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const rl = rateLimit(`x:${clientIp(req)}`, LIMITS.extractPerMinute);
  if (!rl.ok) return fail(`Too many uploads. Try again in ${rl.retryAfter}s.`, 429);

  let file: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get("file");
    if (f instanceof File) file = f;
  } catch {
    return fail("Invalid upload.");
  }
  if (!file) return fail("No file received.");
  if (file.size > LIMITS.maxDocBytes) return fail("File is too large (10 MB max).", 413);

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!DOC_EXTENSIONS.includes(ext)) return fail("Unsupported document type.", 415);

  try {
    // Files are processed in memory only and never written to disk.
    const buffer = Buffer.from(await file.arrayBuffer());
    let text = "";
    if (ext === "pdf") {
      const pdf = (await import("pdf-parse/lib/pdf-parse.js")).default;
      text = (await pdf(buffer)).text;
    } else if (ext === "docx") {
      const mammoth = await import("mammoth");
      text = (await mammoth.extractRawText({ buffer })).value;
    } else {
      text = buffer.toString("utf8");
    }
    text = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!text) return fail("No readable text found in this file.", 422);
    const truncated = text.length > LIMITS.maxDocChars;
    if (truncated) text = text.slice(0, LIMITS.maxDocChars);
    return NextResponse.json({ text, truncated });
  } catch {
    return fail("Could not read this file. It may be corrupted or password-protected.", 422);
  }
}
