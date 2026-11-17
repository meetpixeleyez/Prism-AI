"use client";
import { AlertTriangle, FileText, RefreshCw, Sparkles } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { Markdown, CopyButton } from "./markdown";
import { SpeakButton } from "./speak-button";
import { Thinking } from "./thinking";
import { Button } from "./ui/button";
import { Logo } from "./logo";

interface Props {
  message: ChatMessage;
  streaming: boolean;
  isLast: boolean;
  onRegenerate: () => void;
}

export function Message({ message: m, streaming, isLast, onRegenerate }: Props) {
  if (m.role === "user") {
    return (
      <div className="flex flex-col items-end gap-2 my-2">
        {m.attachments && m.attachments.length > 0 && (
          <div className="flex max-w-[85%] flex-wrap justify-end gap-2">
            {m.attachments.map((a) =>
              a.dataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={a.id}
                  src={a.dataUrl}
                  alt={a.name}
                  className="max-h-52 rounded-2xl border border-border/60 object-cover shadow-sm"
                />
              ) : (
                <div
                  key={a.id}
                  className="flex items-center gap-2.5 rounded-2xl border border-border/60 bg-surface px-3.5 py-2 text-sm shadow-xs"
                >
                  <FileText className="h-4 w-4 text-[#7A52EB]" />
                  <span className="max-w-[200px] truncate font-medium">{a.name}</span>
                </div>
              )
            )}
          </div>
        )}
        {m.content && (
          <div className="max-w-[85%] sm:max-w-[78%] whitespace-pre-wrap break-words rounded-[22px] bg-muted/80 dark:bg-muted/60 border border-border/40 px-4 py-2.5 text-sm sm:text-base leading-relaxed text-foreground shadow-xs">
            {m.content}
          </div>
        )}
      </div>
    );
  }

  const live = streaming && isLast;
  const thinking = live && !!m.reasoning && !m.content;
  const waiting = live && !m.reasoning && !m.content;

  return (
    <div className="group relative my-4 flex items-start gap-3 sm:gap-4">
      {/* Gemini-Style Radiant Avatar */}
      <div className="mt-1 shrink-0 flex items-center justify-center">
        <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl bg-surface border border-border/60 shadow-xs">
          <Logo size={18} />
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        {m.reasoning && <Thinking reasoning={m.reasoning} active={thinking} ms={m.thinkingMs} />}

        {waiting && (
          <div className="flex h-7 items-center gap-1.5" role="status" aria-label="Waiting for response">
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#4E82EE]" style={{ animationDelay: "0ms" }} />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#7A52EB]" style={{ animationDelay: "150ms" }} />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#FF6584]" style={{ animationDelay: "300ms" }} />
          </div>
        )}

        {m.content && (
          <div className="leading-relaxed text-foreground text-sm sm:text-base">
            <Markdown>{m.content}</Markdown>
          </div>
        )}

        {m.stopped && !m.content && !m.reasoning && (
          <p className="text-sm text-muted-foreground italic">Generation stopped.</p>
        )}

        {m.error && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{m.error}</span>
          </div>
        )}

        {!live && (m.content || m.error) && (
          <div className="mt-2.5 flex items-center gap-1 text-muted-foreground opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
            {m.content && (
              <CopyButton
                text={m.content}
                label="Copy response"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted hover:text-foreground transition-colors"
              />
            )}
            {m.content && (
              <SpeakButton
                text={m.content}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted hover:text-foreground transition-colors"
              />
            )}
            {isLast && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Regenerate response"
                className="rounded-lg hover:bg-muted"
                onClick={onRegenerate}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
