"use client";
import React, { useState } from "react";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  Mail,
  Mic,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

interface LandingProps {
  onLoginSuccess?: (user: any) => void;
}

export function Landing({ onLoginSuccess }: LandingProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmed || !emailRegex.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not send confirmation link.");
      }

      setSent(true);
      if (data.previewUrl) {
        setPreviewUrl(data.previewUrl);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to send confirmation email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col bg-background text-foreground overflow-x-hidden selection:bg-[#4E82EE]/25">
      {/* Classical Radiant Atmosphere & Aurora Gradients */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[600px] w-[950px] bg-gradient-to-tr from-[#4E82EE]/15 via-[#7A52EB]/15 to-[#FF6584]/15 blur-[120px] rounded-full opacity-70" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[450px] w-[450px] bg-gradient-to-tl from-[#00C9A7]/10 via-[#4E82EE]/10 to-transparent blur-[100px] rounded-full opacity-60" />

      {/* Classical Top Navigation */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-12 py-5 border-b border-border/50 bg-background/70 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Logo size={28} showWordmark />
        </div>

        <div className="flex items-center gap-3.5">
          <ThemeToggle />
          <a
            href="#auth-section"
            className="hidden sm:inline-flex items-center justify-center rounded-full bg-foreground text-background px-4 py-2 text-xs font-semibold hover:opacity-90 transition-opacity active:scale-95 shadow-sm"
          >
            Sign in
          </a>
        </div>
      </header>

      {/* Hero Content Section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-10 sm:pt-16 pb-20">
        <div className="w-full max-w-4xl text-center flex flex-col items-center">
          {/* Subtle Tag Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-surface/80 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-md shadow-xs mb-6 sm:mb-8 animate-fade-in">
            <Sparkles className="h-3.5 w-3.5 text-[#7A52EB]" />
            <span className="font-semibold text-foreground/90">Prism AI 2.0</span>
            <span className="text-muted-foreground/50">•</span>
            <span>Private Multimodal Intelligence</span>
          </div>

          {/* Grand Classical Headline */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-[-0.04em] leading-[1.08] sm:leading-[1.08] text-foreground max-w-3xl">
            Your Mind, Refracted into{" "}
            <span className="text-brand-gradient">Pure Intelligence.</span>
          </h1>

          {/* Subtitle */}
          <p className="mt-6 text-base sm:text-xl text-muted-foreground/80 max-w-2xl leading-relaxed font-normal">
            A private AI workspace designed to <strong className="text-foreground/90 font-semibold">See</strong>,{" "}
            <strong className="text-foreground/90 font-semibold">Speak</strong>, and{" "}
            <strong className="text-foreground/90 font-semibold">Think</strong>.
            With vision analysis, FLUX.1 neural art studio, and chat history strictly isolated to your email account.
          </p>

          {/* Interactive Secure Magic Link Login Box */}
          <div
            id="auth-section"
            className="mt-10 sm:mt-12 w-full max-w-md mx-auto"
          >
            <div className="relative rounded-3xl border border-border/80 bg-surface/90 backdrop-blur-xl p-3 sm:p-3.5 shadow-xl transition-all duration-300 focus-within:border-[#4E82EE]/50 focus-within:gemini-glow">
              {!sent ? (
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-center gap-2">
                  <div className="relative flex-1 w-full flex items-center">
                    <Mail className="absolute left-3.5 h-4 w-4 text-muted-foreground/60 pointer-events-none" />
                    <input
                      type="email"
                      required
                      placeholder="Enter your email to sign in…"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      className="w-full rounded-2xl bg-muted/40 dark:bg-muted/30 border border-transparent px-3.5 py-3 pl-10 text-sm text-foreground placeholder:text-muted-foreground/60 focus:bg-background focus:border-border/80 outline-none transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-foreground text-background px-6 py-3 text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 shrink-0 shadow-md"
                  >
                    <span>{loading ? "Sending link…" : "Continue"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                /* Success / Link Sent State */
                <div className="p-4 sm:p-5 text-center flex flex-col items-center animate-fade-in space-y-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 mb-1">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">
                    Confirmation Link Sent!
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-xs">
                    We sent a secure sign-in link to <span className="font-semibold text-foreground">{email}</span>. Click the link in your email to enter your chat.
                  </p>

                  {/* 1-Click Test Button for Immediate Local Testing */}
                  {previewUrl && (
                    <div className="pt-2 w-full">
                      <a
                        href={previewUrl}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4E82EE] to-[#7A52EB] text-white py-2.5 px-4 text-xs font-semibold shadow-md hover:opacity-95 transition-all"
                      >
                        <span>Open Magic Link (1-Click Test)</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setPreviewUrl(null);
                    }}
                    className="text-xs text-muted-foreground/80 hover:text-foreground underline underline-offset-2 transition-colors pt-1"
                  >
                    Use a different email
                  </button>
                </div>
              )}

              {error && (
                <div className="mt-2.5 px-3 py-1.5 text-xs text-danger text-center font-medium">
                  {error}
                </div>
              )}
            </div>

            <p className="mt-3 text-[11px] text-muted-foreground/70 flex items-center justify-center gap-1.5 select-none">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00C9A7]" />
              <span>Passwordless authentication. No passwords to remember.</span>
            </p>
          </div>
        </div>

        {/* Classical Bento Grid Features */}
        <div className="mt-20 sm:mt-28 w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 px-2">
          {/* Feature 1 */}
          <div className="group rounded-3xl border border-border/70 bg-surface/80 backdrop-blur-md p-6 flex flex-col justify-between transition-all duration-200 hover:border-[#4E82EE]/40 hover:shadow-lg hover:-translate-y-1">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500 mb-4 transition-transform group-hover:scale-110">
              <ImageIcon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground tracking-tight">
                Multimodal Vision
              </h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Upload photos, charts, screenshots, and documents for deep instant visual comprehension.
              </p>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="group rounded-3xl border border-border/70 bg-surface/80 backdrop-blur-md p-6 flex flex-col justify-between transition-all duration-200 hover:border-[#7A52EB]/40 hover:shadow-lg hover:-translate-y-1">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-500 mb-4 transition-transform group-hover:scale-110">
              <Mic className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground tracking-tight">
                Natural Speech
              </h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Speak directly through your microphone and listen to human-grade voice narration.
              </p>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="group rounded-3xl border border-border/70 bg-surface/80 backdrop-blur-md p-6 flex flex-col justify-between transition-all duration-200 hover:border-[#FF6584]/40 hover:shadow-lg hover:-translate-y-1">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-500/10 text-pink-500 mb-4 transition-transform group-hover:scale-110">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground tracking-tight">
                FLUX.1 Neural Studio
              </h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Generate and edit photorealistic artwork from text or uploaded reference photos without watermarks.
              </p>
            </div>
          </div>

          {/* Feature 4 */}
          <div className="group rounded-3xl border border-border/70 bg-surface/80 backdrop-blur-md p-6 flex flex-col justify-between transition-all duration-200 hover:border-[#00C9A7]/40 hover:shadow-lg hover:-translate-y-1">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-500 mb-4 transition-transform group-hover:scale-110">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground tracking-tight">
                Isolated Private Vault
              </h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Your conversations, uploaded files, and memories are encrypted and scoped only to your email.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Classical Footer */}
      <footer className="relative z-10 border-t border-border/50 py-6 px-6 sm:px-12 text-center flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground/80">
        <div className="flex items-center gap-2">
          <Logo size={18} />
          <span className="font-semibold text-foreground/80">Prism AI</span>
          <span>© 2026. All rights reserved.</span>
        </div>
        <div className="text-[11px] text-muted-foreground/60">
          Private • Encrypted • Isolated User History
        </div>
      </footer>
    </div>
  );
}
