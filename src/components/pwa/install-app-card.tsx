"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Smartphone } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppCard() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  const handleInstall = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  };

  return (
    <section className="rounded-3xl bg-primary p-6 text-primary-foreground">
      <div className="flex items-center gap-2 text-lime">
        <Smartphone className="h-5 w-5" />
        <span className="text-xs font-bold tracking-wider uppercase">
          Aplikasi
        </span>
      </div>
      <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">
        Go.Windy, lebih dekat.
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-primary-foreground/80">
        Tambahkan ke layar utama untuk akses yang lebih praktis. Tetap bisa
        digunakan lewat browser.
      </p>
      <button
        type="button"
        onClick={handleInstall}
        disabled={!deferred}
        className="mt-4 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-lime px-5 text-sm font-semibold text-lime-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {deferred ? "Pasang aplikasi" : "Buka di browser pendukung"}
        <ArrowUpRight className="h-4 w-4" />
      </button>
    </section>
  );
}
