"use client";
import { useEffect, useState } from "react";
import { Chat } from "@/components/chat";
import { Landing } from "@/components/landing";
import { Logo } from "@/components/logo";
import type { User } from "@/lib/types";

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("prism_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.email) {
          setUser(parsed);
        }
      }
    } catch {
      localStorage.removeItem("prism_user");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem("prism_user");
      // clear session cookie
      document.cookie = "prism_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;";
    } catch {}
    setUser(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-background select-none">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface border border-border/80 shadow-md animate-pulse">
          <Logo size={32} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Landing onLoginSuccess={(u) => setUser(u)} />;
  }

  return <Chat user={user} onLogout={handleLogout} />;
}
