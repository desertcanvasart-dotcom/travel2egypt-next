import assert from 'node:assert/strict';
import en from '../../../messages/en.json';
import es from '../../../messages/es.json';
import ja from '../../../messages/ja.json';
import { TRAVEL_TIP_QUESTIONS } from '../../data/travelTipQuestions';

// Six questions on the Travel Tips landing, each worded and linked in every language.
assert.equal(TRAVEL_TIP_QUESTIONS.length, 6);
for (const [locale, m] of Object.entries({ en, es, ja })) {
  const words = (m as { travelTips: { questions: Record<string, string> } }).travelTips.questions;
  for (const q of TRAVEL_TIP_QUESTIONS) {
    assert.ok(words[q.key], `${locale}.${q.key} has no wording`);
    assert.match(q.slug[locale as 'en' | 'es' | 'ja'], /^[a-z0-9-]+$/, `${locale}.${q.key} slug`);
  }
}
console.log('travel-tip-questions: ok');
