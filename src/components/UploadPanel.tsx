import { useEffect, useRef, useState } from "react";
import { Camera, FileText, FileUp, ShieldCheck, X } from "lucide-react";
import { Segmented } from "@/components/Segmented";
import { Button } from "@/components/ui/button";
import { DOC_TYPES, LANG_OPTIONS, type Copy, type ErrorKey } from "@/lib/copy";
import { cn } from "@/lib/utils";
import { MAX_FILES, MAX_TOTAL_CHARS, type DocTypeChoice } from "@/lib/explain-schema";
import { isPdfFile, prepareFile, type PreparedFile } from "@/lib/file-prep";
import type { Lang } from "@/lib/mask";

type UploadPanelProps = {
  t: Copy;
  lang: Lang;
  onLang: (lang: Lang) => void;
  files: PreparedFile[];
  onFiles: (files: PreparedFile[]) => void;
  docType: DocTypeChoice;
  onDocType: (docType: DocTypeChoice) => void;
  loading: boolean;
  onSubmit: () => void;
  onError: (key: ErrorKey | string) => void;
};

export function UploadPanel({
  t,
  lang,
  onLang,
  files,
  onFiles,
  docType,
  onDocType,
  loading,
  onSubmit,
  onError,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msgIdx, setMsgIdx] = useState(0);

  const disabled = loading || busy;

  useEffect(() => {
    if (!loading) return;
    setMsgIdx(0);
    const id = setInterval(() => setMsgIdx((i) => (i + 1) % t.reading.length), 2600);
    return () => clearInterval(id);
  }, [loading, t.reading.length]);

  function clearInputs() {
    if (inputRef.current) inputRef.current.value = "";
    if (cameraRef.current) cameraRef.current.value = "";
  }

  async function addFiles(list: FileList | null) {
    if (disabled || !list || list.length === 0) return;

    const incoming = Array.from(list);
    if (files.length + incoming.length > MAX_FILES) {
      onError("max");
      clearInputs();
      return;
    }

    const existingHasPdf = files.some((file) => file.mime === "application/pdf");
    const incomingHasPdf = incoming.some((file) => isPdfFile(file));
    if ((existingHasPdf || incomingHasPdf) && files.length + incoming.length > 1) {
      onError("one-pdf");
      clearInputs();
      return;
    }

    setBusy(true);
    try {
      const prepared = await Promise.all(incoming.map((file, i) => prepareFile(file, i)));
      const nextFiles = [...files, ...prepared];
      const totalChars = nextFiles.reduce((sum, file) => sum + file.dataUrl.length, 0);
      if (totalChars > MAX_TOTAL_CHARS) {
        onError("too-big");
        return;
      }
      onFiles(nextFiles);
    } catch (error) {
      onError(error instanceof Error ? error.message : "failed");
    } finally {
      setBusy(false);
      clearInputs();
    }
  }

  return (
    <div className="paper-card relative overflow-hidden p-5 sm:p-7">
      {/* Step 1 */}
      <h2 className="mb-3 font-display text-lg font-semibold">
        <span className="mr-2 text-stamp">1.</span>
        {t.step1}
      </h2>

      {files.length === 0 ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (!disabled) void addFiles(e.dataTransfer.files);
          }}
          className={cn(
            "paper-lines flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-10 text-center transition-colors",
            drag ? "border-primary bg-secondary" : "border-input bg-muted",
          )}
        >
          <FileUp className="size-9 text-primary" aria-hidden="true" />
          <div>
            <p className="font-display text-lg font-semibold">{t.dropTitle}</p>
            <p className="text-sm text-muted-foreground">{t.dropHint}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              variant="default"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
            >
              <FileText /> {t.choose}
            </Button>
            <Button
              type="button"
              variant="paper"
              onClick={() => cameraRef.current?.click()}
              disabled={disabled}
            >
              <Camera /> {t.camera}
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {files.map((file, index) => (
            <div
              key={file.id}
              className="relative aspect-[3/4] overflow-hidden rounded-lg border bg-muted shadow-paper"
            >
              {file.preview ? (
                <img
                  src={file.preview}
                  alt={`Page ${index + 1}`}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-1 text-primary">
                  <FileText className="size-8" aria-hidden="true" />
                  <span className="text-xs font-semibold">PDF</span>
                </div>
              )}
              {loading && (
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[10%] animate-scan bg-gradient-to-b from-transparent via-accent/70 to-transparent" />
              )}
              <span className="absolute bottom-1 left-1 rounded bg-ink px-1.5 text-xs font-semibold text-paper">
                {index + 1}
              </span>
              {!loading && (
                <button
                  type="button"
                  aria-label={t.remove}
                  onClick={() => onFiles(files.filter((item) => item.id !== file.id))}
                  className="absolute right-1 top-1 rounded-full bg-ink p-1 text-paper transition-colors hover:bg-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
          {files.length < MAX_FILES && !loading && (
            <button
              type="button"
              aria-label={t.choose}
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className="flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-input text-muted-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileUp className="size-6" aria-hidden="true" />
              <span className="text-xs font-medium">+</span>
            </button>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
        multiple
        hidden
        onChange={(e) => void addFiles(e.target.files)}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => void addFiles(e.target.files)}
      />

      {/* Step 2 */}
      <h2 className="mb-3 mt-7 font-display text-lg font-semibold">
        <span className="mr-2 text-stamp">2.</span>
        {t.step2}
      </h2>
      <Segmented
        label={t.step2}
        value={docType}
        onChange={onDocType}
        disabled={disabled}
        options={DOC_TYPES.map((value) => ({ value, label: t.types[value] }))}
      />

      {/* Step 3 */}
      <h2 className="mb-3 mt-7 font-display text-lg font-semibold">
        <span className="mr-2 text-stamp">3.</span>
        {t.step3}
      </h2>
      <Segmented
        label={t.step3}
        value={lang}
        onChange={onLang}
        disabled={disabled}
        options={LANG_OPTIONS}
      />

      <Button
        type="button"
        variant="hero"
        size="xl"
        className="mt-8 w-full"
        disabled={files.length === 0 || disabled}
        onClick={onSubmit}
      >
        {loading ? <span aria-live="polite">{t.reading[msgIdx]}</span> : t.explain}
      </Button>

      <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        {t.privacyLong}
      </p>
    </div>
  );
}
