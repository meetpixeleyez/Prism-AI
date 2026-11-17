"use client";
import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, FileText, Loader2, Mic, MicOff, Paperclip, Square, X } from "lucide-react";
import { ACCEPT } from "@/lib/config";
import { cn, formatBytes } from "@/lib/utils";
import { Button } from "./ui/button";

export interface Pending {
  id: string;
  name: string;
  mime: string;
  size: number;
  dataUrl?: string;
  text?: string;
  status: "loading" | "ready" | "error";
  error?: string;
}

interface Props {
  text?: string;
  setText?: React.Dispatch<React.SetStateAction<string>>;
  inputRef?: React.RefObject<HTMLTextAreaElement>;
  pending: Pending[];
  generating: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  onFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
}

export function Composer({
  text: controlledText,
  setText: controlledSetText,
  inputRef: externalRef,
  pending,
  generating,
  onSend,
  onStop,
  onFiles,
  onRemove,
}: Props) {
  const [internalText, setInternalText] = useState("");
  const text = controlledText !== undefined ? controlledText : internalText;
  const setText = controlledSetText || setInternalText;

  const [listening, setListening] = useState(false);
  const internalRef = useRef<HTMLTextAreaElement>(null);
  const ref = externalRef || internalRef;
  const fileRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          /* ignore */
        }
      }
    };
  }, []);

  const toggleListening = () => {
    if (listening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          /* ignore */
        }
      }
      setListening(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || "en-US";

      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = () => setListening(false);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setText((prev) => (prev ? `${prev} ${finalTranscript.trim()}` : finalTranscript.trim()));
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [text, ref]);

  const busy = pending.some((p) => p.status === "loading");
  const ready = pending.filter((p) => p.status === "ready");
  const canSend = !generating && !busy && (text.trim().length > 0 || ready.length > 0);

  const submit = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <div className="rounded-[28px] border border-border/80 bg-surface/90 backdrop-blur-xl p-2.5 shadow-md transition-all duration-300 focus-within:border-[#4E82EE]/40 focus-within:gemini-glow">
      {pending.length > 0 && (
        <ul className="flex flex-wrap gap-2 p-2 pb-2">
          {pending.map((p) => (
            <li
              key={p.id}
              className={cn(
                "relative flex items-center gap-2 rounded-2xl border bg-background py-1.5 pl-1.5 pr-8 text-xs shadow-xs",
                p.status === "error" && "border-danger/50"
              )}
            >
              {p.dataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.dataUrl} alt="" className="h-10 w-10 rounded-xl object-cover" />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
                  {p.status === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  ) : (
                    <FileText className="h-4 w-4 text-[#7A52EB]" />
                  )}
                </span>
              )}
              <span className="min-w-0">
                <span className="block max-w-[150px] truncate font-medium">{p.name}</span>
                <span className={cn("block text-[11px]", p.status === "error" ? "text-danger" : "text-muted-foreground")}>
                  {p.status === "error" ? p.error : p.status === "loading" ? "Reading…" : formatBytes(p.size)}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Remove ${p.name}`}
                onClick={() => onRemove(p.id)}
                className="absolute right-1.5 top-1.5 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-1.5">
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            onFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
          aria-label="Attach files"
          title="Attach photos, PDFs, or docs"
          onClick={() => fileRef.current?.click()}
        >
          <Paperclip className="h-5 w-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          type="button"
          className={cn(
            "h-9 w-9 rounded-full shrink-0 transition-colors",
            listening
              ? "bg-danger/15 text-danger hover:bg-danger/25 hover:text-danger animate-pulse"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
          )}
          aria-label={listening ? "Stop voice input" : "Voice input"}
          title={listening ? "Listening... (click to stop)" : "Voice typing"}
          onClick={toggleListening}
        >
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </Button>
        <textarea
          ref={ref}
          rows={1}
          value={text}
          autoFocus
          placeholder={listening ? "Listening to your voice..." : "Ask Prism AI anything..."}
          aria-label="Message Prism AI"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files);
            if (files.length) {
              e.preventDefault();
              onFiles(files);
            }
          }}
          className="max-h-[220px] min-h-[42px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-sm sm:text-base leading-relaxed outline-none placeholder:text-muted-foreground/70 focus-visible:ring-0 focus-visible:ring-offset-0"
        />
        {generating ? (
          <Button
            size="icon"
            className="h-9 w-9 rounded-full shrink-0 bg-muted hover:bg-muted/80 text-foreground transition-all"
            aria-label="Stop generating"
            onClick={onStop}
          >
            <Square className="h-4 w-4 fill-current" />
          </Button>
        ) : (
          <Button
            size="icon"
            className={cn(
              "h-9 w-9 rounded-full shrink-0 transition-all duration-200",
              canSend
                ? "bg-gradient-to-r from-[#4E82EE] via-[#7A52EB] to-[#FF6584] text-white shadow-sm hover:opacity-95 hover:scale-105 active:scale-95"
                : "bg-muted text-muted-foreground/50 opacity-60 cursor-not-allowed"
            )}
            aria-label="Send message"
            disabled={!canSend}
            onClick={submit}
          >
            <ArrowUp className="h-4 w-4 stroke-[2.5]" />
          </Button>
        )}
      </div>
    </div>
  );
}
