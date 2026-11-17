"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, UploadCloud } from "lucide-react";
import { DOC_EXTENSIONS, IMAGE_TYPES, LIMITS } from "@/lib/config";
import { loadConversations, removeConversation, saveConversation } from "@/lib/db";
import type { ChatMessage, Conversation, User } from "@/lib/types";
import { uid } from "@/lib/utils";
import { Composer, type Pending } from "./composer";
import { Message } from "./message";
import { Sidebar } from "./sidebar";
import { Button } from "./ui/button";
import { Logo } from "./logo";
import { Welcome } from "./welcome";

const blankConversation = (): Conversation => ({ id: uid(), title: "New chat", createdAt: Date.now(), updatedAt: Date.now(), messages: [] });

interface ChatProps {
  user?: User | null;
  onLogout?: () => void;
}

export function Chat({ user, onLogout }: ChatProps = {}) {
  const [convos, setConvos] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [composerText, setComposerText] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const convosRef = useRef<Conversation[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const composerInputRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef(true);
  const dragDepth = useRef(0);

  const handleSelectSuggestion = (prompt: string) => {
    setComposerText(prompt);
    setTimeout(() => {
      composerInputRef.current?.focus();
    }, 50);
  };

  const setAll = useCallback((fn: (c: Conversation[]) => Conversation[]) => {
    const next = fn(convosRef.current);
    convosRef.current = next;
    setConvos(next);
  }, []);

  useEffect(() => {
    setLoaded(false);
    loadConversations(user?.email).then((list) => {
      convosRef.current = list;
      setConvos(list);
      setLoaded(true);
      if (list[0]) setActiveId(list[0].id);
      else setActiveId(null);
    });
  }, [user?.email]);

  const active = convos.find((c) => c.id === activeId) ?? null;
  const messages = active?.messages ?? [];

  // Auto-scroll while streaming, unless the user scrolled up.
  useEffect(() => {
    if (stickRef.current) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, generating]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const patchMessage = (convId: string, msgId: string, patch: Partial<ChatMessage>) =>
    setAll((all) =>
      all.map((c) => (c.id === convId ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) } : c))
    );

  const persist = (id: string) => {
    const c = convosRef.current.find((x) => x.id === id);
    if (c) void saveConversation(c, user?.email);
  };

  /** Streams an assistant reply for the conversation's current history. */
  const generate = async (convId: string, history: ChatMessage[]) => {
    const assistantId = uid();
    const assistant: ChatMessage = { id: assistantId, role: "assistant", content: "" };
    setAll((all) => all.map((c) => (c.id === convId ? { ...c, updatedAt: Date.now(), messages: [...history, assistant] } : c)));
    setGenerating(true);
    stickRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;

    let content = "";
    let reasoning = "";
    let started = 0;
    let thinkingMs: number | undefined;
    let error: string | undefined;
    let lastFlush = 0;

    const flush = (force = false) => {
      const now = Date.now();
      if (!force && now - lastFlush < 40) return;
      lastFlush = now;
      patchMessage(convId, assistantId, { content, reasoning: reasoning || undefined, thinkingMs, error });
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: history.map((m) => ({
            role: m.role,
            content: m.content,
            attachments: m.attachments?.map((a) => ({ name: a.name, mime: a.mime, dataUrl: a.dataUrl, text: a.text })),
          })),
        }),
      });

      if (!res.ok || !res.body) {
        let msg = `Request failed (${res.status}).`;
        try { msg = (await res.json()).error ?? msg; } catch { /* not JSON */ }
        throw new Error(msg);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let sawDone = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const events = buf.split("\n\n");
        buf = events.pop() ?? "";
        for (const ev of events) {
          const line = ev.trim();
          if (!line.startsWith("data:")) continue;
          let evt: { t: string; d: string };
          try { evt = JSON.parse(line.slice(5)); } catch { continue; }
          if (evt.t === "r") {
            if (!started) started = Date.now();
            reasoning += evt.d;
          } else if (evt.t === "c") {
            if (started && thinkingMs === undefined) thinkingMs = Date.now() - started;
            content += evt.d;
          } else if (evt.t === "error") {
            error = evt.d;
          } else if (evt.t === "done") {
            sawDone = true;
          }
          flush();
        }
      }
      if (!sawDone && !error) error = "The response ended unexpectedly.";
    } catch (e) {
      if (controller.signal.aborted) {
        patchMessage(convId, assistantId, { content, reasoning: reasoning || undefined, thinkingMs, stopped: true });
      } else {
        error = e instanceof Error ? e.message : "Something went wrong.";
      }
    } finally {
      if (!controller.signal.aborted) {
        if (started && thinkingMs === undefined) thinkingMs = Date.now() - started;
        flush(true);
      }
      abortRef.current = null;
      setGenerating(false);
      persist(convId);
    }
  };

  const send = (text: string) => {
    const ready = pending.filter((p) => p.status === "ready");
    const userMsg: ChatMessage = {
      id: uid(),
      role: "user",
      content: text,
      attachments: ready.length
        ? ready.map((p) => ({ id: p.id, name: p.name, mime: p.mime, size: p.size, dataUrl: p.dataUrl, text: p.text }))
        : undefined,
    };

    let conv = active;
    if (!conv) {
      conv = blankConversation();
      const fresh = conv;
      setAll((all) => [fresh, ...all]);
      setActiveId(fresh.id);
    }
    const title = conv.messages.length === 0 ? (text || ready[0]?.name || "New chat").slice(0, 48) : conv.title;
    const history = [...conv.messages, userMsg];
    const id = conv.id;
    setAll((all) => all.map((c) => (c.id === id ? { ...c, title, messages: history } : c)));
    setPending([]);
    void generate(id, history);
  };

  const regenerate = () => {
    if (!active || generating) return;
    const msgs = active.messages;
    const lastUser = msgs.map((m) => m.role).lastIndexOf("user");
    if (lastUser < 0) return;
    void generate(active.id, msgs.slice(0, lastUser + 1));
  };

  const stop = () => abortRef.current?.abort();

  const newChat = () => {
    if (generating) stop();
    setActiveId(null);
    setPending([]);
    setComposerText("");
  };

  const select = (id: string) => {
    if (generating) stop();
    setActiveId(id);
    setPending([]);
    stickRef.current = true;
  };

  const rename = (id: string, title: string) => {
    setAll((all) => all.map((c) => (c.id === id ? { ...c, title } : c)));
    persist(id);
  };

  const remove = (id: string) => {
    if (id === activeId) { stop(); setActiveId(null); }
    setAll((all) => all.filter((c) => c.id !== id));
    void removeConversation(id, user?.email);
  };

  /* ---------- Attachments ---------- */
  const addFiles = (files: File[]) => {
    const room = LIMITS.maxFiles - pending.length;
    if (files.length > room) setNotice(`You can attach up to ${LIMITS.maxFiles} files per message.`);
    for (const file of files.slice(0, Math.max(room, 0))) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const isImage = IMAGE_TYPES.includes(file.type);
      const isDoc = DOC_EXTENSIONS.includes(ext);
      const id = uid();
      const base = { id, name: file.name, mime: file.type || ext, size: file.size };
      const fail = (error: string) => setPending((p) => [...p, { ...base, status: "error", error }]);

      if (!isImage && !isDoc) { fail("Unsupported type"); continue; }
      if (isImage && file.size > LIMITS.maxImageBytes) { fail("Over 5 MB"); continue; }
      if (isDoc && file.size > LIMITS.maxDocBytes) { fail("Over 10 MB"); continue; }

      setPending((p) => [...p, { ...base, status: "loading" }]);
      const update = (patch: Partial<Pending>) => setPending((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x)));

      if (isImage) {
        const reader = new FileReader();
        reader.onload = () => update({ status: "ready", dataUrl: String(reader.result) });
        reader.onerror = () => update({ status: "error", error: "Could not read" });
        reader.readAsDataURL(file);
      } else {
        const form = new FormData();
        form.append("file", file);
        fetch("/api/extract", { method: "POST", body: form })
          .then(async (res) => {
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error ?? "Upload failed");
            if (data.truncated) setNotice(`${file.name} is long, so only the first part will be used.`);
            update({ status: "ready", text: data.text });
          })
          .catch((e) => update({ status: "error", error: e instanceof Error ? e.message : "Upload failed" }));
      }
    }
  };

  const dragProps = {
    onDragEnter: (e: React.DragEvent) => { if (e.dataTransfer.types.includes("Files")) { dragDepth.current++; setDragging(true); } },
    onDragLeave: () => { dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false); },
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      addFiles(Array.from(e.dataTransfer.files));
    },
  };

  return (
    <div className="flex h-dvh overflow-hidden" {...dragProps}>
      <Sidebar
        conversations={convos}
        activeId={activeId}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNew={newChat}
        onSelect={select}
        onRename={rename}
        onDelete={remove}
        user={user}
        onLogout={onLogout}
      />

      <main className="relative flex min-w-0 flex-1 flex-col bg-background">
        {/* Subtle Ambient Cosmic Glow */}
        <div className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-gradient-to-br from-[#4E82EE]/10 via-[#7A52EB]/10 to-transparent blur-3xl opacity-60" />

        <header className="flex h-14 items-center justify-between border-b border-border/60 px-3.5 md:hidden bg-surface/90 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" aria-label="Open sidebar" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <Logo size={24} showWordmark />
          </div>
          <span className="truncate text-xs font-semibold text-muted-foreground/80 pl-2 max-w-[130px]">
            {active?.title ?? "New chat"}
          </span>
        </header>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto"
          onScroll={(e) => {
            const el = e.currentTarget;
            stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
        >
          {!loaded ? null : messages.length === 0 ? (
            <Welcome onSelectSuggestion={handleSelectSuggestion} />
          ) : (
            <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8">
              {messages.map((m, i) => (
                <Message key={m.id} message={m} streaming={generating} isLast={i === messages.length - 1} onRegenerate={regenerate} />
              ))}
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-2">
          {notice && <p role="status" className="mb-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">{notice}</p>}
          <Composer
            text={composerText}
            setText={setComposerText}
            inputRef={composerInputRef}
            pending={pending}
            generating={generating}
            onSend={send}
            onStop={stop}
            onFiles={addFiles}
            onRemove={(id) => setPending((p) => p.filter((x) => x.id !== id))}
          />
          <p className="mt-2 text-center text-xs text-muted-foreground">Prism AI can make mistakes. Check important information.</p>
        </div>

        {dragging && (
          <div className="pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-accent bg-background/90">
            <UploadCloud className="h-8 w-8 text-accent" />
            <p className="font-medium">Drop files to attach</p>
            <p className="text-sm text-muted-foreground">PNG, JPG, WebP, PDF, DOCX, TXT, Markdown, CSV</p>
          </div>
        )}
      </main>
    </div>
  );
}
