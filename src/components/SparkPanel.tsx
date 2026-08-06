'use client';

import { useState } from 'react';
import { Sparkles, Loader2, Check, X, Lock } from 'lucide-react';

interface RuleSuggestion {
  type: string;
  match: string;
  message: string;
}

export type SparkFieldName = 'profile_summary' | 'profile_experience_bullets' | 'resume_summary' | 'resume_experience_bullets';

interface Props {
  text: string; // current value of the field being improved
  field: SparkFieldName;
  creditsRemaining: number;
  onAccept: (rewrittenText: string) => void;
  onCreditsChange: (remaining: number) => void;
  // Set true for fields that are already plain text (e.g. bullets joined
  // by newlines) so line breaks aren't collapsed the way HTML whitespace
  // would be. Defaults to false (HTML fields like the rich-text Summary).
  isPlainText?: boolean;
  // Raises the output cap for fields with more than one line of content
  // (e.g. several bullets at once). Defaults to the chokepoint's standard
  // single-sentence cap.
  maxTokens?: number;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

// The Spark UI trigger — free rule-based hints always show; the generative
// rewrite only runs (and only costs a credit) when the user explicitly
// asks for it and has credits left. Every accept/reject gets logged via
// /api/ai/feedback, per the project's plan to use that history for real
// fine-tuning later.
export default function SparkPanel({ text, field, creditsRemaining, onAccept, onCreditsChange, isPlainText = false, maxTokens }: Props) {
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<RuleSuggestion[]>([]);
  const [rewritten, setRewritten] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkedOnce, setCheckedOnce] = useState(false);

  const plainText = isPlainText ? text.trim() : stripHtml(text);
  const hasText = plainText.length > 0;
  const outOfCredits = creditsRemaining <= 0;

  const runSpark = async () => {
    if (!hasText || loading) return;
    setLoading(true);
    setNotice(null);
    setRewritten(null);

    try {
      const res = await fetch('/api/ai/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: plainText, mode: outOfCredits ? 'rules' : 'generative', maxTokens }),
      });
      const data = await res.json();
      setCheckedOnce(true);
      setSuggestions(data.suggestions || []);
      if (typeof data.creditsRemaining === 'number') onCreditsChange(data.creditsRemaining);

      if (data.code === 'NO_CREDITS') {
        setNotice("You're out of Spark credits — showing free suggestions only.");
      } else if (data.code === 'AI_NOT_CONFIGURED') {
        setNotice(data.error);
      } else if (data.rewritten) {
        setRewritten(data.rewritten);
      } else if (!data.suggestions?.length) {
        setNotice('Looks solid — no suggestions.');
      }
    } catch {
      setNotice('Something went wrong reaching Spark. Try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  const logDecision = (accepted: boolean, suggestedText: string) => {
    fetch('/api/ai/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ field, originalText: plainText, suggestedText, accepted }),
    }).catch(() => {});
  };

  const handleAccept = () => {
    if (!rewritten) return;
    onAccept(rewritten);
    logDecision(true, rewritten);
    setRewritten(null);
  };

  const handleDiscard = () => {
    if (rewritten) logDecision(false, rewritten);
    setRewritten(null);
  };

  return (
    <div className="mt-2.5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={runSpark}
          disabled={loading || !hasText}
          className="flex items-center gap-1.5 text-xs font-medium text-accent hover:text-accent/80 transition disabled:opacity-40"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {loading ? 'Spark is regenerating…' : 'Regenerate with Spark'}
        </button>
        <span className="text-[11px] text-muted flex items-center gap-1">
          {outOfCredits && <Lock className="w-3 h-3" />} {creditsRemaining} credit{creditsRemaining === 1 ? '' : 's'} left
        </span>
      </div>

      {notice && <p className="text-xs text-muted mt-2">{notice}</p>}

      {checkedOnce && suggestions.length > 0 && (
        <ul className="mt-2 space-y-1">
          {suggestions.map((s, i) => (
            <li key={i} className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-1.5">
              {s.message}
            </li>
          ))}
        </ul>
      )}

      {rewritten && (
        <div className="mt-3 border border-accent/30 bg-accent/5 rounded-xl p-4">
          <p className="text-[11px] font-medium text-accent tracking-wide mb-1.5">SPARK SUGGESTS</p>
          <p className="text-sm text-graphite mb-3">{rewritten}</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleAccept}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-graphite text-white hover:bg-accent transition"
            >
              <Check className="w-3.5 h-3.5" /> Use this
            </button>
            <button
              type="button"
              onClick={handleDiscard}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-line text-muted hover:text-graphite transition"
            >
              <X className="w-3.5 h-3.5" /> Discard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
