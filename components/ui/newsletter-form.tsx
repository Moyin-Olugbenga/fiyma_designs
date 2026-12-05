"use client";

import React, { useState, FormEvent } from "react";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          source: "footer",
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setStatusMessage({
          type: "success",
          text: data.message || "Subscribed to Fiyma updates.",
        });
        setEmail("");
      } else {
        setStatusMessage({
          type: "error",
          text: data.error || "Please enter a valid email address.",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Unable to subscribe right now. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-4">
      <p className="text-xs font-semibold mb-2 text-fiyma-taupe">
        Join our Inner Circle
      </p>
      <form onSubmit={handleSubscribe} className="flex">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          aria-label="Email address for newsletter"
          className="bg-fiyma-cream/10 border border-fiyma-taupe/30 text-xs px-3 py-2 text-fiyma-cream placeholder-fiyma-cream/50 focus:outline-none focus:border-fiyma-berry w-full"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-fiyma-berry text-fiyma-cream text-xs px-4 py-2 hover:bg-fiyma-berry-hover transition-colors font-medium shrink-0 disabled:opacity-60 cursor-pointer flex items-center gap-1.5"
        >
          {isSubmitting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            "Subscribe"
          )}
        </button>
      </form>
      {statusMessage && (
        <p
          className={`mt-2 text-[11px] flex items-center gap-1.5 ${
            statusMessage.type === "success"
              ? "text-emerald-300"
              : "text-rose-300"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </p>
      )}
    </div>
  );
}
