// Helpers for text that mixes right-to-left languages (Hebrew, Arabic) with
// English, code and numbers.

const RTL_LETTERS = /(?=\p{L})[\p{Script=Hebrew}\p{Script=Arabic}]/gu;
const LETTERS = /\p{L}/gu;
const NON_RTL_RUNS = /[^\p{Script=Hebrew}\p{Script=Arabic}]+/gu;
const RTL_RUNS =
  /[\p{Script=Hebrew}\p{Script=Arabic}](?:[\p{Script=Hebrew}\p{Script=Arabic}\s\d'"׳״-]*[\p{Script=Hebrew}\p{Script=Arabic}])?/gu;
const HAS_WORD_OR_NUMBER = /[\p{L}\p{N}]/u;
const EDGE_PUNCTUATION = /[\s,.;:!?"'׳״“”„]/u;

const BRACKETS = { "(": ")", "[": "]", "{": "}" };
const OPENERS = new Set(Object.keys(BRACKETS));
const CLOSERS = new Map(Object.entries(BRACKETS).map(([open, close]) => [close, open]));

// A summary with many English terms can still be a Hebrew summary.
const RTL_DOCUMENT_SHARE = 0.35;
// A block leaves the document's direction only when nearly all of it differs.
const OPPOSITE_BLOCK_SHARE = 0.8;

const countOf = (text, char) => text.split(char).length - 1;

function rtlShare(text) {
  const letters = text.match(LETTERS)?.length ?? 0;

  if (!letters) return null;

  return (text.match(RTL_LETTERS)?.length ?? 0) / letters;
}

export function documentDirection(texts) {
  const share = rtlShare(texts.filter(Boolean).join(" "));

  return share !== null && share >= RTL_DOCUMENT_SHARE ? "rtl" : "ltr";
}

// Unlike dir="auto", this isn't decided by the first word, so a Hebrew
// sentence that opens with an English term still reads right to left.
export function blockDirection(text, fallback) {
  const share = rtlShare(text);

  if (share === null) return fallback;
  if (fallback === "rtl") return 1 - share >= OPPOSITE_BLOCK_SHARE ? "ltr" : "rtl";

  return share >= OPPOSITE_BLOCK_SHARE ? "rtl" : "ltr";
}

// Find the part of a non-Hebrew run worth isolating, leaving sentence
// punctuation and unmatched brackets to the surrounding text.
function coreBounds(run, followsRtlText) {
  let start = followsRtlText && /^[-–]/.test(run) ? 1 : 0; // e.g. the "-" in ה-API
  let end = run.length;
  let changed = true;

  while (changed && start < end) {
    changed = false;

    const core = run.slice(start, end);
    const first = core[0];
    const last = core.at(-1);

    if (
      EDGE_PUNCTUATION.test(first) ||
      CLOSERS.has(first) ||
      (OPENERS.has(first) && countOf(core, first) > countOf(core, BRACKETS[first]))
    ) {
      start += 1;
      changed = true;
    } else if (
      EDGE_PUNCTUATION.test(last) ||
      OPENERS.has(last) ||
      (CLOSERS.has(last) && countOf(core, last) > countOf(core, CLOSERS.get(last)))
    ) {
      end -= 1;
      changed = true;
    }
  }

  return [start, end];
}

// Split text into plain parts and parts that must be isolated in their own
// direction, so "O(n log n)" or "C++" isn't reordered inside a Hebrew sentence.
export function splitBidi(text, direction) {
  const parts = [];
  let cursor = 0;

  const addIsolated = (from, to, dir) => {
    if (from > cursor) parts.push({ text: text.slice(cursor, from) });
    parts.push({ text: text.slice(from, to), dir });
    cursor = to;
  };

  if (direction === "rtl") {
    for (const match of text.matchAll(NON_RTL_RUNS)) {
      const [start, end] = coreBounds(match[0], match.index > 0);
      const core = match[0].slice(start, end);

      if (HAS_WORD_OR_NUMBER.test(core)) {
        addIsolated(match.index + start, match.index + end, "ltr");
      }
    }
  } else {
    for (const match of text.matchAll(RTL_RUNS)) {
      addIsolated(match.index, match.index + match[0].length, "rtl");
    }
  }

  if (cursor < text.length) parts.push({ text: text.slice(cursor) });

  return parts;
}
