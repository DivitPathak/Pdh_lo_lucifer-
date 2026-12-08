/**
 * Masks personal identifiers (Indian formats) in text before it is shown.
 * Pure and deterministic so it can run on the server after the AI answers.
 */
export type Lang = "en" | "hi";

type Rule = { key: string; en: string; hi: string; re: RegExp };

const UPI_HANDLES =
  "ok(?:axis|hdfcbank|icici|sbi)|ybl|ibl|axl|paytm|upi|apl|waicici|fbl|kotak|indus|barodampay|sbi|icici|hdfc";

// Order matters: specific formats (email/UPI, PAN, IFSC, 16-digit card) run before Aadhaar, phone, and account.
const RULES: readonly Rule[] = [
  {
    key: "email",
    en: "Email",
    hi: "ईमेल",
    re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  },
  {
    key: "upi",
    en: "Account",
    hi: "खाता",
    re: new RegExp(`[A-Za-z0-9._+-]+@(?:${UPI_HANDLES})\\b`, "gi"),
  },
  { key: "pan", en: "PAN", hi: "PAN", re: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g },
  { key: "ifsc", en: "IFSC", hi: "IFSC", re: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g },
  {
    key: "card",
    en: "Account",
    hi: "खाता",
    re: /(?<![\d,.])\d{4}[\s-]\d{4}[\s-]\d{4}[\s-]\d{4}(?!(?:\d|[,.]\d))/g,
  },
  {
    key: "aadhaar",
    en: "Aadhaar",
    hi: "आधार",
    re: /(?<![\d,.])\d{4}[\s-]\d{4}[\s-]\d{4}(?!(?:\d|[,.]\d))|(?<![\d,.])\d{12}(?!(?:\d|[,.]\d))/g,
  },
  {
    key: "phone",
    en: "Phone",
    hi: "फ़ोन",
    re: /(?<![\d,.])(?:\+?91[\s-]?|0)?[6-9](?:\d{4}[\s-]?\d{5}|\d{2}[\s-]?\d{3}[\s-]?\d{4}|\d{3}[\s-]?\d{6})(?!(?:\d|[,.]\d))/g,
  },
  { key: "account", en: "Account", hi: "खाता", re: /(?<![\d,.])\d{9,18}(?!(?:\d|[,.]\d))/g },
];

const HAS_DIGIT_RE = /\d/;

export function maskText(
  text: string,
  lang: Lang = "en",
): { text: string; count: number; types: string[] } {
  // Fast path: every rule requires either '@' (email/UPI) or at least one digit, and length >= 6.
  if (text.length < 6 || (!text.includes("@") && !HAS_DIGIT_RE.test(text))) {
    return { text, count: 0, types: [] };
  }

  let count = 0;
  let out = text;
  const isHindi = lang === "hi";
  const matchedTypes = new Set<string>();

  for (const rule of RULES) {
    const labelText = isHindi ? rule.hi : rule.en;
    const token = `[${labelText}]`;
    out = out.replace(rule.re, () => {
      count += 1;
      matchedTypes.add(labelText);
      return token;
    });
  }

  return { text: out, count, types: Array.from(matchedTypes) };
}

/** Masks every string inside a JSON-like value and returns the total count and unique masked types. */
export function maskDeep<T>(
  value: T,
  lang: Lang = "en",
): { value: T; count: number; types: string[] } {
  let total = 0;
  const matchedTypes = new Set<string>();

  const walk = (v: unknown): unknown => {
    if (typeof v === "string") {
      const result = maskText(v, lang);
      total += result.count;
      for (const typeLabel of result.types) matchedTypes.add(typeLabel);
      return result.text;
    }
    if (Array.isArray(v)) {
      const len = v.length;
      const out = new Array<unknown>(len);
      for (let i = 0; i < len; i++) out[i] = walk(v[i]);
      return out;
    }
    if (v && typeof v === "object") {
      const src = v as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      for (const key of Object.keys(src)) out[key] = walk(src[key]);
      return out;
    }
    return v;
  };

  const masked = walk(value) as T;
  return { value: masked, count: total, types: Array.from(matchedTypes) };
}
