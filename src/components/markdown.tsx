"use client";
import { memo, useState, useMemo, useEffect, type ReactNode, isValidElement } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Download,
  Sparkles,
  RefreshCw,
  X,
} from "lucide-react";
import { Logo } from "./logo";

function nodeText(n: ReactNode): string {
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(nodeText).join("");
  if (isValidElement(n)) return nodeText((n.props as { children?: ReactNode }).children);
  return "";
}

const LANGUAGE_LABELS: Record<string, string> = {
  cpp: "C++",
  "c++": "C++",
  c: "C",
  cs: "C#",
  csharp: "C#",
  js: "JavaScript",
  javascript: "JavaScript",
  jsx: "React JSX",
  ts: "TypeScript",
  typescript: "TypeScript",
  tsx: "React TSX",
  py: "Python",
  python: "Python",
  java: "Java",
  html: "HTML",
  css: "CSS",
  scss: "SCSS",
  json: "JSON",
  sql: "SQL",
  rust: "Rust",
  rs: "Rust",
  go: "Go",
  golang: "Go",
  bash: "Bash",
  sh: "Shell",
  shell: "Shell",
  zsh: "Zsh",
  powershell: "PowerShell",
  ps1: "PowerShell",
  yaml: "YAML",
  yml: "YAML",
  markdown: "Markdown",
  md: "Markdown",
  php: "PHP",
  ruby: "Ruby",
  rb: "Ruby",
  swift: "Swift",
  kotlin: "Kotlin",
  kt: "Kotlin",
  xml: "XML",
  dockerfile: "Dockerfile",
  graphql: "GraphQL",
};

export function CopyButton({ text, className = "", label = "Copy" }: { text: string; className?: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch { /* clipboard unavailable */ }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
      {className.includes("with-label") && <span>{copied ? "Copied" : "Copy"}</span>}
    </button>
  );
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const code = isValidElement(children) ? (children.props as { className?: string }) : {};
  const rawLang = /language-([\w-]+)/.exec(code.className ?? "")?.[1] ?? "";
  const langKey = rawLang.toLowerCase();
  const displayLang = LANGUAGE_LABELS[langKey] || (rawLang ? rawLang.toUpperCase() : "CODE");

  const textContent = nodeText(children).replace(/\n$/, "");
  const lines = textContent ? textContent.split("\n") : [];
  const lineCount = lines.length;
  const isLong = lineCount > 18;

  return (
    <div className="my-4 overflow-hidden rounded-2xl border border-border/80 bg-[hsl(var(--code-bg))] shadow-xs transition-shadow duration-200">
      {/* Code Header */}
      <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-4 py-2 text-xs font-mono select-none">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground/90 tracking-wide">{displayLang}</span>
          {lineCount > 1 && (
            <span className="text-[11px] font-sans text-muted-foreground/80">
              • {lineCount} lines
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {isLong && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-label={isExpanded ? "Collapse code" : "Expand code"}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-sans font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              {isExpanded ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Collapse</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Expand</span>
                </>
              )}
            </button>
          )}
          <CopyButton
            text={textContent}
            label="Copy code"
            className="with-label inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-sans font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          />
        </div>
      </div>

      {/* Code Body with controlled max-height, sleek scrollbars & proper padding */}
      <pre
        className={`code-block-scroll m-0 block overflow-auto text-[13px] sm:text-[13.5px] leading-relaxed font-mono whitespace-pre ${
          isExpanded ? "max-h-none" : "max-h-[460px]"
        }`}
      >
        {children}
      </pre>
    </div>
  );
}

function ImageCard({ src, alt }: { src?: string; alt?: string }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const cleanSrc = useMemo(() => {
    if (!src) return "";
    try {
      return src.replace(/ /g, "%20");
    } catch {
      return src;
    }
  }, [src]);

  const activeSrc = retryKey > 0 ? `${cleanSrc}${cleanSrc.includes("?") ? "&" : "?"}retry=${retryKey}` : cleanSrc;

  // Keyboard shortcut: Escape to close lightbox
  useEffect(() => {
    if (!lightbox) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightbox]);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setDownloading(true);
      const res = await fetch(activeSrc);
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `prism-flux-${Date.now()}.webp`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(activeSrc, "_blank");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyPrompt = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!alt) return;
    try {
      await navigator.clipboard.writeText(alt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  if (!cleanSrc) return null;

  return (
    <>
      <div className="group relative my-4 overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-md transition-all hover:border-border hover:shadow-xl max-w-2xl">
        {/* Gemini-Style Shimmer Generating State */}
        {!loaded && !error && (
          <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] max-h-[440px] flex flex-col items-center justify-center p-6 sm:p-8 overflow-hidden rounded-3xl bg-gradient-to-br from-surface via-muted/30 to-surface select-none">
            {/* Ambient Shimmer Glow */}
            <div className="absolute -inset-10 bg-gradient-to-tr from-[#4E82EE]/15 via-[#7A52EB]/20 to-[#FF6584]/15 blur-3xl opacity-70 animate-pulse pointer-events-none" />

            <div className="relative z-10 flex flex-col items-center text-center max-w-sm">
              {/* Pulsing Radiant Icon */}
              <div className="relative mb-4 flex items-center justify-center">
                <div className="absolute -inset-2.5 rounded-2xl bg-gradient-to-r from-[#4E82EE] via-[#7A52EB] to-[#FF6584] opacity-30 blur-md animate-pulse" />
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-surface/90 border border-border/80 shadow-md backdrop-blur-md">
                  <Logo size={28} />
                </div>
              </div>

              {/* Shimmering Animated Title */}
              <h4 className="text-base sm:text-lg font-bold tracking-tight">
                <span className="text-gemini-animated">Generating image…</span>
              </h4>

              {/* Prompt Subtitle */}
              <p className="mt-1.5 text-xs text-muted-foreground/90 line-clamp-2 px-3 leading-relaxed">
                {alt || "Crafting high-definition visual with FLUX.1 neural engine…"}
              </p>

              {/* Animated Gemini Bouncing Dots */}
              <div className="mt-4 flex items-center gap-1.5" role="status" aria-label="Loading">
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#4E82EE]" style={{ animationDelay: "0ms" }} />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#7A52EB]" style={{ animationDelay: "150ms" }} />
                <span className="h-2 w-2 animate-bounce rounded-full bg-[#FF6584]" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}

        {/* Error Fallback */}
        {error ? (
          <div className="flex flex-col items-center justify-center p-8 text-center min-h-[220px]">
            <p className="text-xs font-semibold text-danger mb-2">Could not generate the image.</p>
            <button
              type="button"
              onClick={() => {
                setError(false);
                setLoaded(false);
                setRetryKey((k) => k + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted shadow-xs transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Generation</span>
            </button>
          </div>
        ) : (
          /* Rendered Image Container */
          <div className={`relative overflow-hidden ${!loaded ? "hidden" : "block"}`}>
            {/* Top-left Gemini-style badge */}
            <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-semibold text-white shadow-sm pointer-events-none">
              <Sparkles className="h-3 w-3 text-[#4E82EE]" />
              <span>Prism Visual</span>
            </div>

            {/* Top-right Floating Action Bar */}
            <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
              {alt && (
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  title="Copy Prompt"
                  className="flex items-center justify-center h-8 w-8 rounded-full bg-black/55 hover:bg-black/75 active:scale-95 text-white backdrop-blur-md border border-white/15 shadow-sm transition-all"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              )}
              <button
                type="button"
                onClick={handleDownload}
                title="Download HD"
                disabled={downloading}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/55 hover:bg-black/75 active:scale-95 text-white backdrop-blur-md px-3 py-1.5 text-xs font-medium border border-white/15 shadow-sm transition-all"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{downloading ? "Saving…" : "Download"}</span>
              </button>
              <button
                type="button"
                onClick={() => setLightbox(true)}
                title="View Fullscreen"
                className="flex items-center justify-center h-8 w-8 rounded-full bg-black/55 hover:bg-black/75 active:scale-95 text-white backdrop-blur-md border border-white/15 shadow-sm transition-all"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeSrc}
              alt={alt || "Generated Artwork"}
              onLoad={() => setLoaded(true)}
              onError={() => setError(true)}
              onClick={() => loaded && setLightbox(true)}
              className="w-full max-h-[560px] object-cover cursor-zoom-in transition-all duration-700 ease-out"
            />

            {/* Bottom Prompt Caption Bar */}
            {alt && (
              <div className="border-t border-border/50 bg-surface/90 backdrop-blur-sm px-4 py-2.5 text-xs text-muted-foreground flex items-center justify-between gap-3">
                <span className="font-medium text-foreground/85 line-clamp-2">{alt}</span>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="shrink-0 text-[11px] text-muted-foreground hover:text-foreground font-medium transition-colors"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox Modal (Fixed & Safe Viewport) */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl p-4 sm:p-6 select-none animate-fade-in"
          onClick={() => setLightbox(false)}
        >
          {/* Fixed Top Bar (Always visible, never cut off) */}
          <div
            className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 sm:px-8 py-4 bg-gradient-to-b from-black/90 via-black/50 to-transparent pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 max-w-[55%] sm:max-w-[70%]">
              <span className="shrink-0 flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 border border-white/15 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-[#4E82EE]" />
                Prism AI
              </span>
              {alt && (
                <span className="text-xs text-white/70 truncate hidden sm:inline-block">
                  {alt}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {alt && (
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white px-3 py-1.5 text-xs font-medium backdrop-blur-md transition-all border border-white/15"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{copied ? "Copied" : "Copy Prompt"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 active:scale-95 text-white px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition-all border border-white/20 shadow-md"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{downloading ? "Saving…" : "Download HD"}</span>
              </button>
              <button
                type="button"
                onClick={() => setLightbox(false)}
                className="rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white p-2 backdrop-blur-md transition-all border border-white/15"
                aria-label="Close viewer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Centered High-Definition Image */}
          <div
            className="relative flex flex-col items-center justify-center max-h-[82vh] max-w-[92vw] mt-12"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeSrc}
              alt={alt || "Generated Artwork"}
              className="max-h-[80vh] max-w-[90vw] object-contain rounded-2xl shadow-2xl border border-white/10"
            />
            {alt && (
              <p className="mt-3 text-center text-xs text-white/70 max-w-2xl px-4 truncate">
                {alt}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function sanitizeMarkdownImages(text: string): string {
  if (!text) return "";
  return text.replace(/!\[([^\]]*)\]\((\/api\/generate-image\?[^)]+)\)/g, (_match, alt, fullUrl) => {
    try {
      return `![${alt}](${fullUrl.replace(/ /g, "%20")})`;
    } catch {
      return `![${alt}](${fullUrl})`;
    }
  });
}

const components: Components = {
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  img: ({ src, alt }) => <ImageCard src={typeof src === "string" ? src : undefined} alt={alt} />,
};

export const Markdown = memo(function Markdown({ children }: { children: string }) {
  const content = useMemo(() => sanitizeMarkdownImages(children), [children]);
  return (
    <div className="md prose prose-neutral max-w-none dark:prose-invert prose-p:leading-7 prose-headings:font-semibold prose-pre:m-0">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
});
