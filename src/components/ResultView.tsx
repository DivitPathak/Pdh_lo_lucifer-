import { useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy as CopyIcon,
  EyeOff,
  MessageCircleQuestion,
  OctagonAlert,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MaskedText } from "@/components/MaskedText";
import { TrafficLight } from "@/components/TrafficLight";
import { cn } from "@/lib/utils";
import type { Copy } from "@/lib/copy";
import type { Analysis, RiskLevel } from "@/lib/explain-schema";
import { riskStyles } from "@/lib/risk";

const WARNING_ICONS: Record<RiskLevel, typeof OctagonAlert> = {
  red: OctagonAlert,
  amber: AlertTriangle,
  green: CheckCircle2,
};

function UnreadableCard({ t, reason, onReset }: { t: Copy; reason: string; onReset: () => void }) {
  return (
    <div className="paper-card mx-auto max-w-xl animate-rise p-8 text-center">
      <TrafficLight className="mx-auto" active="amber" />
      <h2 className="mt-4 text-2xl font-semibold">{t.unreadable}</h2>
      <p className="mt-2 text-muted-foreground">
        <MaskedText text={reason} />
      </p>
      <Button type="button" variant="hero" size="lg" className="mt-6" onClick={onReset}>
        <RotateCcw /> {t.tryAgain}
      </Button>
    </div>
  );
}

function VerdictBanner({
  t,
  analysis,
  counts,
  hiddenTotal,
}: {
  t: Copy;
  analysis: Analysis;
  counts: Record<RiskLevel, number>;
  hiddenTotal: number;
}) {
  const verdictStyle = riskStyles[analysis.verdict];

  return (
    <section
      aria-labelledby="verdict-heading"
      className={cn("paper-card animate-rise overflow-hidden border-l-8", verdictStyle.border)}
    >
      <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
        <TrafficLight active={analysis.verdict} className="self-start" />
        <div className="min-w-0 flex-1">
          <span className={cn("stamp", verdictStyle.text)}>{t.verdict[analysis.verdict]}</span>
          <h2
            id="verdict-heading"
            className="mt-3 break-words text-3xl font-semibold leading-tight sm:text-4xl"
          >
            <MaskedText text={analysis.title} />
          </h2>
          <p className="mt-2 break-words text-lg text-muted-foreground">
            <MaskedText text={analysis.verdict_reason} />
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            {(["red", "amber", "green"] as const).map((level) => (
              <span key={level} className="inline-flex items-center gap-1.5 font-medium">
                <span className={cn("risk-dot", riskStyles[level].dot)} aria-hidden="true" />
                {counts[level]} · {t.legend[level]}
              </span>
            ))}
          </div>
        </div>
      </div>
      {(hiddenTotal > 0 || analysis.masked_types.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 border-t bg-muted px-6 py-3 text-sm sm:px-8">
          <EyeOff className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="font-medium">
            {analysis.masked_types.length > 0 ? t.hiddenTypes : t.hiddenCount(hiddenTotal)}
          </span>
          {analysis.masked_types.map((maskedType) => (
            <span key={maskedType} className="masked-chip">
              {maskedType}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function WarningsSection({ t, warnings }: { t: Copy; warnings: Analysis["warnings"] }) {
  return (
    <section
      aria-labelledby="warnings-heading"
      className="animate-rise lg:col-span-3"
      style={{ animationDelay: "200ms" }}
    >
      <h3 id="warnings-heading" className="mb-3 text-xl font-semibold">
        {t.warnings}
      </h3>
      {warnings.length === 0 ? (
        <p className="paper-card p-4 text-sm text-muted-foreground">{t.noWarnings}</p>
      ) : (
        <ul className="space-y-3">
          {warnings.map((warning, index) => {
            const warningStyle = riskStyles[warning.level];
            const Icon = WARNING_ICONS[warning.level];
            return (
              <li
                key={index}
                className={cn(
                  "rounded-xl border-l-4 p-4 shadow-paper",
                  warningStyle.soft,
                  warningStyle.border,
                )}
              >
                <div className="flex items-start gap-3">
                  <Icon
                    className={cn("mt-0.5 size-5 shrink-0", warningStyle.text)}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 break-words">
                    <p className="font-semibold leading-snug">
                      <span
                        className={cn(
                          "mr-2 text-xs font-bold uppercase tracking-wider",
                          warningStyle.text,
                        )}
                      >
                        {t.legend[warning.level]}
                      </span>
                      <br className="sm:hidden" />
                      <MaskedText text={warning.title} />
                    </p>
                    <p className="mt-1 leading-relaxed">
                      <MaskedText text={warning.explanation} />
                    </p>
                    {warning.clause && (
                      <p className="mt-2 border-l-2 border-input pl-3 text-sm italic text-muted-foreground">
                        “<MaskedText text={warning.clause} />”
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function QuestionsSection({
  t,
  questions,
  onCopy,
}: {
  t: Copy;
  questions: Analysis["questions"];
  onCopy: () => void;
}) {
  return (
    <section
      aria-labelledby="questions-heading"
      className="paper-card paper-lines animate-rise p-6 sm:p-8"
      style={{ animationDelay: "260ms" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="questions-heading" className="flex items-center gap-2 text-2xl font-semibold">
          <MessageCircleQuestion className="size-6 shrink-0 text-stamp" aria-hidden="true" />
          {t.questions}
        </h3>
        <Button type="button" variant="paper" size="sm" onClick={onCopy}>
          <CopyIcon /> {t.copyQs}
        </Button>
      </div>
      <ol className="mt-4 space-y-3 pl-10 sm:pl-14">
        {questions.map((question, index) => (
          <li key={index} className="relative break-words text-[1.05rem] leading-relaxed">
            <span
              className="absolute -left-9 font-display text-lg font-bold text-stamp sm:-left-12"
              aria-hidden="true"
            >
              {index + 1}.
            </span>
            <MaskedText text={question} />
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ResultView({
  t,
  a: analysis,
  maskedCount,
  onReset,
}: {
  t: Copy;
  a: Analysis;
  maskedCount: number;
  onReset: () => void;
}) {
  const counts = useMemo(() => {
    const out: Record<RiskLevel, number> = { red: 0, amber: 0, green: 0 };
    for (const warning of analysis.warnings) out[warning.level] += 1;
    return out;
  }, [analysis.warnings]);

  if (!analysis.readable) {
    return <UnreadableCard t={t} reason={analysis.unreadable_reason} onReset={onReset} />;
  }

  const hiddenTotal = Math.max(maskedCount, 0);

  async function copyQuestions() {
    const text = analysis.questions
      .map((question, index) => `${index + 1}. ${question}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t.copied);
    } catch {
      toast.error(t.errors.failed);
    }
  }

  return (
    <div className="space-y-6">
      <VerdictBanner t={t} analysis={analysis} counts={counts} hiddenTotal={hiddenTotal} />

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Summary + key facts */}
        <div className="space-y-6 lg:col-span-2">
          <section
            aria-labelledby="summary-heading"
            className="paper-card animate-rise p-6"
            style={{ animationDelay: "80ms" }}
          >
            <h3 id="summary-heading" className="text-xl font-semibold">
              {t.summary}
            </h3>
            <p className="mt-3 break-words text-[1.05rem] leading-relaxed">
              <MaskedText text={analysis.summary} />
            </p>
          </section>

          {analysis.key_facts.length > 0 && (
            <section
              aria-labelledby="facts-heading"
              className="paper-card animate-rise p-6"
              style={{ animationDelay: "140ms" }}
            >
              <h3 id="facts-heading" className="text-xl font-semibold">
                {t.keyFacts}
              </h3>
              <dl className="mt-3 divide-y divide-dashed">
                {analysis.key_facts.map((fact, index) => (
                  <div key={index} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="w-28 shrink-0 text-sm text-muted-foreground">
                      <MaskedText text={fact.label} />
                    </dt>
                    <dd className="min-w-0 break-words text-right font-semibold leading-snug">
                      <MaskedText text={fact.value} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <WarningsSection t={t} warnings={analysis.warnings} />
      </div>

      {analysis.questions.length > 0 && (
        <QuestionsSection
          t={t}
          questions={analysis.questions}
          onCopy={() => void copyQuestions()}
        />
      )}

      <div className="flex flex-col items-center gap-2 pt-2 text-center">
        <Button type="button" variant="hero" size="lg" onClick={onReset}>
          <RotateCcw /> {t.startOver}
        </Button>
        <p className="text-xs text-muted-foreground">{t.clearNote}</p>
        <p className="mt-4 max-w-xl text-sm text-muted-foreground">{t.disclaimer}</p>
      </div>
    </div>
  );
}
