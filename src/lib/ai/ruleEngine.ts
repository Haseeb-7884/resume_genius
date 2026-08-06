// Free, instant, rule-based pass — runs before any model call is ever even
// considered. Catches the most common ATS-resume issues (weak verbs,
// passive voice, filler words, missing quantified results) at zero compute
// cost, so the actual model (once hosted) is only invoked when genuine
// generative rewriting is truly needed. This is the first half of the
// low-compute strategy described in the project notes.

export type RuleSuggestionType = 'weak_verb' | 'passive_voice' | 'filler_word' | 'missing_metric';

export interface RuleSuggestion {
  type: RuleSuggestionType;
  match: string;
  message: string;
}

const WEAK_VERBS = [
  'helped', 'assisted', 'worked on', 'was responsible for', 'responsible for',
  'involved in', 'participated in', 'did', 'handled', 'dealt with',
];

const FILLER_WORDS = ['very', 'really', 'basically', 'actually', 'just', 'quite', 'a lot of', 'various'];

const PASSIVE_VOICE_PATTERN = /\b(?:was|were|is|are|been|being)\s+\w+ed\b/i;

function stripHtml(input: string): string {
  return input.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findWholeWord(text: string, phrase: string): RegExpMatchArray | null {
  return text.match(new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'i'));
}

// Runs every check against a single field's text (e.g. one experience
// bullet, or the summary) and returns every issue found — the caller
// decides how to surface them (inline hints, a toolbar badge, etc.).
export function analyzeText(rawText: string): RuleSuggestion[] {
  const text = stripHtml(rawText || '');
  const suggestions: RuleSuggestion[] = [];

  for (const verb of WEAK_VERBS) {
    const match = findWholeWord(text, verb);
    if (match) {
      suggestions.push({
        type: 'weak_verb',
        match: match[0],
        message: `"${match[0]}" is a weak, vague verb — replace it with a specific action verb (e.g. "led", "built", "reduced").`,
      });
    }
  }

  for (const filler of FILLER_WORDS) {
    const match = findWholeWord(text, filler);
    if (match) {
      suggestions.push({
        type: 'filler_word',
        match: match[0],
        message: `"${match[0]}" adds no information for an ATS or a recruiter — consider cutting it.`,
      });
    }
  }

  const passiveMatch = text.match(PASSIVE_VOICE_PATTERN);
  if (passiveMatch) {
    suggestions.push({
      type: 'passive_voice',
      match: passiveMatch[0],
      message: `"${passiveMatch[0]}" reads as passive voice — rewrite it in active voice with you as the subject.`,
    });
  }

  const hasDigit = /\d/.test(text);
  const isSubstantial = text.trim().length > 20;
  if (isSubstantial && !hasDigit) {
    suggestions.push({
      type: 'missing_metric',
      match: '',
      message: 'No numbers here — a quantified result (%, $, team size, time saved) makes this line far more convincing.',
    });
  }

  return suggestions;
}
