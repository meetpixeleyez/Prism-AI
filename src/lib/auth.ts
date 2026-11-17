import crypto from "crypto";
import nodemailer from "nodemailer";

const AUTH_SECRET = process.env.AUTH_SECRET || "prism-ai-super-secret-auth-key-2026";

export interface MagicTokenPayload {
  email: string;
  exp: number; // timestamp in ms
  nonce: string;
}

/**
 * Creates a cryptographically signed HMAC token for email confirmation.
 */
export function createMagicToken(email: string, expiresInMinutes = 20): string {
  const normalizedEmail = email.trim().toLowerCase();
  const payload: MagicTokenPayload = {
    email: normalizedEmail,
    exp: Date.now() + expiresInMinutes * 60 * 1000,
    nonce: crypto.randomBytes(8).toString("hex"),
  };

  const dataB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(dataB64)
    .digest("base64url");

  return `${dataB64}.${signature}`;
}

/**
 * Verifies an HMAC signed magic token and checks expiration.
 */
export function verifyMagicToken(token: string): { valid: boolean; email?: string; error?: string } {
  try {
    if (!token || !token.includes(".")) {
      return { valid: false, error: "Malformed token" };
    }

    const [dataB64, signature] = token.split(".");
    const expectedSig = crypto
      .createHmac("sha256", AUTH_SECRET)
      .update(dataB64)
      .digest("base64url");

    if (signature !== expectedSig) {
      return { valid: false, error: "Invalid signature" };
    }

    const jsonStr = Buffer.from(dataB64, "base64url").toString("utf-8");
    const payload = JSON.parse(jsonStr) as MagicTokenPayload;

    if (Date.now() > payload.exp) {
      return { valid: false, error: "This confirmation link has expired. Please request a new one." };
    }

    return { valid: true, email: payload.email };
  } catch (err: any) {
    return { valid: false, error: err?.message || "Token verification failed" };
  }
}

/**
 * Sends a confirmation email with a magic link.
 */
export async function sendConfirmationEmail(email: string, verifyUrl: string): Promise<{ success: boolean; preview?: boolean; error?: string }> {
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  // If SMTP credentials are configured, send a real email via Nodemailer
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT || 465);
      const secure = port === 465;
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure,
        auth: { 
          user: smtpUser.trim(), 
          pass: smtpPass.replace(/\s+/g, "") 
        },
      });

      const from = process.env.SMTP_FROM || `"Prism AI" <${smtpUser}>`;

      await transporter.sendMail({
        from,
        to: email,
        subject: "Sign in to Prism AI — Confirmation Link",
        text: `Welcome to Prism AI!\n\nClick the link below to confirm your email and sign in:\n${verifyUrl}\n\nThis link is valid for 20 minutes.\n\nIf you did not request this, you can safely ignore this email.`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 40px 20px; background-color: #0b0c0e; color: #f3f4f6; border-radius: 24px;">
            <div style="text-align: center; margin-bottom: 32px;">
              <h1 style="color: #ffffff; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; margin: 0;">Prism AI</h1>
              <p style="color: #9ca3af; font-size: 13px; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 6px;">See • Speak • Think</p>
            </div>
            
            <div style="background-color: #17181c; border: 1px solid #27282b; border-radius: 20px; padding: 32px; text-align: center;">
              <h2 style="font-size: 20px; font-weight: 700; color: #ffffff; margin-top: 0;">Confirm your email address</h2>
              <p style="font-size: 14px; line-height: 1.6; color: #9ca3af; margin: 16px 0 28px;">
                Welcome! Click the button below to sign in to your private Prism AI workspace. Your chat history and memories are isolated and private to you.
              </p>
              
              <a href="${verifyUrl}" style="display: inline-block; background: linear-gradient(135deg, #4E82EE 0%, #7A52EB 100%); color: #ffffff; font-weight: 600; font-size: 15px; text-decoration: none; padding: 14px 32px; border-radius: 9999px; box-shadow: 0 4px 14px rgba(78, 130, 238, 0.4);">
                Confirm & Sign in to Prism
              </a>
              
              <p style="font-size: 12px; color: #6b7280; margin-top: 28px; line-height: 1.5;">
                Or copy and paste this link in your browser:<br>
                <a href="${verifyUrl}" style="color: #60a5fa; word-break: break-all; font-size: 11px;">${verifyUrl}</a>
              </p>
            </div>
            
            <div style="text-align: center; margin-top: 24px; font-size: 12px; color: #4b5563;">
              This confirmation link will expire in 20 minutes.<br>
              If you didn't request this email, please ignore it.
            </div>
          </div>
        `,
      });

      return { success: true };
    } catch (err: any) {
      console.error("Nodemailer error:", err);
      return { success: false, error: err?.message || "Failed to send email via SMTP" };
    }
  }

  // Fallback in dev/self-hosted without SMTP:
  // Log confirmation link to console and flag preview mode
  console.log("-----------------------------------------");
  console.log(`[PRISM AUTH MAGIC LINK] To: ${email}`);
  console.log(`Verification URL: ${verifyUrl}`);
  console.log("-----------------------------------------");

  return { success: true, preview: true };
}
