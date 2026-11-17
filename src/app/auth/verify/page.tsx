"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";

function VerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const email = searchParams.get("email");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setErrorMessage("No confirmation token was found in the link.");
      return;
    }

    async function verify() {
      try {
        const res = await fetch("/api/auth/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
          setStatus("error");
          setErrorMessage(data.error || "The confirmation link is invalid or has expired.");
          return;
        }

        // Store user in localStorage
        localStorage.setItem("prism_user", JSON.stringify(data.user));
        setStatus("success");

        // Smooth redirect to chat page after 1.2s
        setTimeout(() => {
          router.push("/");
        }, 1200);
      } catch (err: any) {
        setStatus("error");
        setErrorMessage(err?.message || "Verification request failed. Please check your connection.");
      }
    }

    void verify();
  }, [token, router]);

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center p-4 bg-background select-none overflow-hidden">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-[#4E82EE]/15 via-[#7A52EB]/15 to-[#FF6584]/15 blur-3xl opacity-60 pointer-events-none rounded-full" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-border/80 bg-surface/90 backdrop-blur-xl p-8 sm:p-10 shadow-2xl text-center">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface border border-border/80 shadow-md">
            <Logo size={36} />
          </div>
        </div>

        {status === "loading" && (
          <div className="space-y-4">
            <div className="flex justify-center">
              <Loader2 className="h-8 w-8 text-[#4E82EE] animate-spin" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Confirming your email…
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Verifying your magic link and unlocking your private Prism AI workspace.
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
                <CheckCircle2 className="h-7 w-7" />
              </div>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Email Confirmed!
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Welcome back {email ? `(${email})` : ""}! Redirecting you into Prism AI…
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
                <AlertTriangle className="h-6 w-6" />
              </div>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Unable to Sign In
              </h2>
              <p className="text-xs text-danger/90 leading-relaxed px-4">
                {errorMessage}
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex w-full items-center justify-center rounded-xl bg-foreground text-background py-3 text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="h-8 w-8 text-muted-foreground animate-spin" />
        </div>
      }
    >
      <VerifyContent />
    </Suspense>
  );
}
