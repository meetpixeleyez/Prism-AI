"use client";
import React from "react";
import { ArrowUpRight, Brain, Code2, FileText, Image as ImageIcon, Lightbulb, Mic, Sparkles } from "lucide-react";
import { Logo } from "./logo";

interface WelcomeProps {
  onSelectSuggestion: (prompt: string) => void;
}

const HIGHLIGHTS = [
  { icon: ImageIcon, text: "FLUX.1 Image Studio", color: "text-[#4E82EE] bg-[#4E82EE]/10" },
  { icon: Mic, text: "Voice Speech Input", color: "text-[#7A52EB] bg-[#7A52EB]/10" },
  { icon: Brain, text: "Visible Reasoning", color: "text-[#FF6584] bg-[#FF6584]/10" },
];

const SUGGESTIONS = [
  {
    icon: Sparkles,
    title: "Generate or edit images",
    subtitle: "Create art with FLUX.1 or attach a photo to modify it",
    iconBg: "bg-pink-500/10 text-pink-500 dark:text-pink-400",
    prompt: "Generate an image of a majestic lion with crystal wings in a glowing neon forest, cinematic lighting, 8k",
  },
  {
    icon: FileText,
    title: "Summarize a PDF or document",
    subtitle: "Extract key takeaways and action items instantly",
    iconBg: "bg-purple-500/10 text-purple-500 dark:text-purple-400",
    prompt: "Summarize this document and highlight the top 5 key takeaways",
  },
  {
    icon: Code2,
    title: "Help me write or debug code",
    subtitle: "Explain logic, fix errors, and optimize functions",
    iconBg: "bg-teal-500/10 text-teal-500 dark:text-teal-400",
    prompt: "Write a complete C++ program to check if a number or string is a palindrome",
  },
  {
    icon: Lightbulb,
    title: "Brainstorm creative concepts",
    subtitle: "Generate fresh ideas, roadmaps, and solutions",
    iconBg: "bg-amber-500/10 text-amber-500 dark:text-amber-400",
    prompt: "Give me 5 unique product ideas combining AI vision and smart home hardware",
  },
];

export function Welcome({ onSelectSuggestion }: WelcomeProps) {
  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col items-center justify-center px-4 py-8 sm:py-12 animate-fade-in">
      {/* Top Ambient Logo */}
      <div className="mb-6 flex items-center justify-center">
        <div className="relative flex items-center justify-center rounded-3xl bg-surface/80 p-4 shadow-sm border border-border/60 backdrop-blur-md">
          <Logo size={48} />
          <div className="absolute -inset-1 -z-10 rounded-3xl bg-gradient-to-r from-[#4E82EE]/20 via-[#7A52EB]/20 to-[#FF6584]/20 blur-xl opacity-70" />
        </div>
      </div>

      {/* Gemini-Style Dynamic Shimmering Greeting */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-tight">
          <span className="text-gemini-animated">Hello, there</span>
        </h1>
        <p className="text-xl sm:text-3xl font-medium tracking-tight text-muted-foreground/75">
          What would you like to explore today?
        </p>
      </div>

      {/* Feature Badges */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2 max-w-xl">
        {HIGHLIGHTS.map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={index}
              className="flex items-center gap-2 rounded-full border border-border/60 bg-surface/70 px-3.5 py-1.5 text-xs text-foreground/80 backdrop-blur-sm shadow-xs"
            >
              <span className={`flex h-5 w-5 items-center justify-center rounded-full ${item.color}`}>
                <Icon className="h-3 w-3 shrink-0" />
              </span>
              <span className="font-medium">{item.text}</span>
            </div>
          );
        })}
      </div>

      {/* Gemini-Style 2x2 Suggestion Cards */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
        {SUGGESTIONS.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={index}
              type="button"
              aria-label={`Suggestion: ${item.title}`}
              onClick={() => onSelectSuggestion(item.prompt || item.title)}
              className="group relative flex items-start gap-3.5 rounded-2xl border border-border/70 bg-surface/80 p-4 text-left transition-all duration-200 hover:border-[#7A52EB]/40 hover:bg-muted/60 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#4E82EE]"
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconBg} transition-transform duration-200 group-hover:scale-110`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-semibold text-foreground group-hover:text-accent transition-colors">
                    {item.title}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground/40 transition-transform duration-200 group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                </div>
                <p className="mt-1 text-xs text-muted-foreground line-clamp-1 leading-relaxed">
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
