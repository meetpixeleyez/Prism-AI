"use client";
import { useState } from "react";
import { Check, LogOut, MessageSquare, Pencil, Plus, Trash2, X } from "lucide-react";
import type { Conversation, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./logo";

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  open: boolean;
  onClose: () => void;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  user?: User | null;
  onLogout?: () => void;
}

export function Sidebar({
  conversations,
  activeId,
  open,
  onClose,
  onNew,
  onSelect,
  onRename,
  onDelete,
  user,
  onLogout,
}: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);

  const commit = () => {
    if (editing && draft.trim()) onRename(editing, draft.trim().slice(0, 80));
    setEditing(null);
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs md:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-border/70 bg-surface/95 backdrop-blur-md transition-transform duration-300 md:static md:translate-x-0 shadow-lg md:shadow-none",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Top Branding */}
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3.5">
          <Logo size={26} showWordmark />
        </div>

        {/* Gemini-Style + New Chat Pill Button */}
        <div className="p-3">
          <button
            type="button"
            onClick={() => {
              onNew();
              onClose();
            }}
            className="group flex w-full items-center justify-center gap-2 rounded-full border border-border/80 bg-background/80 px-4 py-2.5 text-sm font-semibold text-foreground shadow-2xs transition-all duration-200 hover:border-[#4E82EE]/50 hover:bg-muted/80 hover:shadow-xs active:scale-[0.99]"
          >
            <Plus className="h-4 w-4 text-[#4E82EE] transition-transform duration-200 group-hover:rotate-90" />
            <span>New chat</span>
          </button>
        </div>

        {/* Conversation List */}
        <nav className="flex-1 overflow-y-auto px-2.5 pb-2" aria-label="Conversations">
          {conversations.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground/80 leading-relaxed">
              Your chat history will appear here.
            </p>
          ) : (
            <div className="space-y-1">
              <span className="block px-2.5 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
                Recent
              </span>
              <ul className="space-y-0.5">
                {conversations.map((c) => (
                  <li key={c.id}>
                    {editing === c.id ? (
                      <div className="flex items-center gap-1 rounded-xl bg-muted p-1">
                        <input
                          autoFocus
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          aria-label="Conversation title"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commit();
                            if (e.key === "Escape") setEditing(null);
                          }}
                          className="min-w-0 flex-1 rounded-lg bg-background px-2.5 py-1 text-sm outline-none"
                        />
                        <Button variant="ghost" size="icon-sm" aria-label="Save title" onClick={commit}>
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : confirming === c.id ? (
                      <div className="flex items-center justify-between gap-1 rounded-xl bg-muted px-3 py-1.5 text-xs">
                        <span>Delete chat?</span>
                        <span className="flex gap-1">
                          <Button
                            variant="danger"
                            size="sm"
                            className="h-6 rounded-md px-2 text-xs"
                            onClick={() => {
                              onDelete(c.id);
                              setConfirming(null);
                            }}
                          >
                            Delete
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Cancel"
                            onClick={() => setConfirming(null)}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </span>
                      </div>
                    ) : (
                      <div
                        className={cn(
                          "group flex items-center rounded-xl transition-all duration-150",
                          c.id === activeId
                            ? "bg-muted font-medium text-foreground shadow-2xs"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelect(c.id);
                            onClose();
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-sm"
                        >
                          <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          <span className="truncate">{c.title}</span>
                        </button>
                        <span className="mr-1 flex opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Rename ${c.title}`}
                            className="h-6 w-6 rounded-md"
                            onClick={() => {
                              setEditing(c.id);
                              setDraft(c.title);
                            }}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Delete ${c.title}`}
                            className="h-6 w-6 rounded-md"
                            onClick={() => setConfirming(c.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </span>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>

        {/* Footer with User Account Card & Logout */}
        <div className="border-t border-border/60 p-2.5 space-y-2">
          {user ? (
            <div className="flex items-center justify-between rounded-2xl bg-muted/40 p-2 border border-border/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#4E82EE] to-[#7A52EB] text-white text-xs font-bold shadow-xs">
                  {user.email.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {user.name || user.email.split("@")[0]}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {user.email}
                  </p>
                </div>
              </div>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title="Sign out"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <span className="px-2 text-[11px] font-medium text-muted-foreground/75 block">
              Guest Session
            </span>
          )}

          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-medium text-muted-foreground/60">
              Private History
            </span>
            <ThemeToggle />
          </div>
        </div>
      </aside>
    </>
  );
}
