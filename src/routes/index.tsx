import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ResultView } from "@/components/ResultView";
import { Segmented } from "@/components/Segmented";
import { TrafficLight } from "@/components/TrafficLight";
import { UploadPanel } from "@/components/UploadPanel";
import { LANG_OPTIONS, copy, getErrorMessage } from "@/lib/copy";
import { explainDoc } from "@/lib/explain.functions";
import type { Analysis, DocTypeChoice } from "@/lib/explain-schema";
import type { PreparedFile } from "@/lib/file-prep";
import type { Lang } from "@/lib/mask";
import { riskStyles } from "@/lib/risk";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Padh Lo — Understand rent, loan & insurance papers before you sign" },
      {
        name: "description",
        content:
          "Upload a photo or PDF of your rent agreement, loan or insurance policy. Get a simple English or Hindi explanation, red/amber/green warnings and questions to ask. Private: nothing is stored.",
      },
      { property: "og:title", content: "Padh Lo — Read it before you sign it" },
      {
        property: "og:description",
        content:
          "Simple English or Hindi explanations of rent, loan and insurance documents, with red/amber/green warnings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function scrollToTop() {
  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
}

function Index() {
  const [lang, setLang] = useState<Lang>("en");
  const [docType, setDocType] = useState<DocTypeChoice>("auto");
  const [files, setFiles] = useState<PreparedFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    analysis: Analysis;
    maskedCount: number;
    lang: Lang;
  } | null>(null);
  const requestIdRef = useRef(0);
  const explain = useServerFn(explainDoc);
  const activeLang = result ? result.lang : lang;
  const t = copy[activeLang];

  useEffect(() => {
    document.documentElement.lang = activeLang;
  }, [activeLang]);

  const showError = (key: string) => toast.error(getErrorMessage(t, key));

  async function submit() {
    if (files.length === 0 || loading) return;
    const submitLang = lang;
    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const res = await explain({
        data: {
          language: submitLang,
          docType,
          files: files.map((file) => ({ mime: file.mime, dataUrl: file.dataUrl })),
        },
      });
      if (requestIdRef.current !== requestId) return;
      if (res.ok) {
        setResult({ analysis: res.analysis, maskedCount: res.maskedCount, lang: submitLang });
        setFiles([]); // drop the document from memory once explained
        scrollToTop();
      } else {
        showError(res.error);
      }
    } catch {
      if (requestIdRef.current === requestId) {
        showError("failed");
      }
    } finally {
      if (requestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  }

  function reset() {
    requestIdRef.current += 1;
    setLoading(false);
    setResult(null);
    setFiles([]);
    setDocType("auto");
    scrollToTop();
  }

  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        {t.skipToMain}
      </a>

      <header className="border-b bg-card/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <TrafficLight className="-mx-1.5 -my-4 scale-[0.55]" />
            <span className="leading-none">
              <span className="block font-display text-2xl font-bold tracking-tight">Padh Lo</span>
              <span className="block text-xs text-muted-foreground">पढ़ लो · {t.tagline}</span>
            </span>
          </button>
          <Segmented
            variant="bar"
            label={t.langLabel}
            value={activeLang}
            options={LANG_OPTIONS}
            disabled={Boolean(result) || loading}
            onChange={setLang}
          />
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {result ? (
          <ResultView t={t} a={result.analysis} maskedCount={result.maskedCount} onReset={reset} />
        ) : (
          <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
            <section className="animate-rise lg:sticky lg:top-10">
              <span className="stamp text-stamp">{t.tagline}</span>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-[3.4rem]">
                {t.heroTitle}
              </h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
                {t.heroSub}
              </p>

              <ul className="mt-8 space-y-3">
                {(["red", "amber", "green"] as const).map((level) => (
                  <li key={level} className="flex items-center gap-3">
                    <span className={cn("risk-dot size-4", riskStyles[level].dot)} aria-hidden />
                    <span className="font-medium">{t.legend[level]}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex max-w-lg items-start gap-3 rounded-xl border border-dashed border-primary/40 bg-card p-4">
                <Lock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                <p className="text-sm">
                  <span className="font-semibold">{t.privacy}</span>
                </p>
              </div>
            </section>

            <section className="animate-rise" style={{ animationDelay: "120ms" }}>
              <UploadPanel
                t={t}
                lang={lang}
                onLang={setLang}
                files={files}
                onFiles={setFiles}
                docType={docType}
                onDocType={setDocType}
                loading={loading}
                onSubmit={() => void submit()}
                onError={showError}
              />
            </section>
          </div>
        )}
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        <p className="flex items-center justify-center gap-1.5 px-4">
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" /> {t.disclaimer}
        </p>
      </footer>
    </div>
  );
}
