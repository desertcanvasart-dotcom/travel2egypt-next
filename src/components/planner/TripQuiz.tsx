'use client';

import { useEffect, useRef, useState } from 'react';

import { findMyEgypt, MAX_INTERESTS, QUESTIONS, type Answers, type Interest, type QuizResult } from '@/lib/planner/quiz';
import type { RouteState } from '@/lib/planner/route';

type Draft = Partial<Answers>;

/** "Find my Egypt": seven questions, then a starting route in the planner below. It stores and sends nothing. */
export function TripQuiz({ current, onRoute }: { current: string; onRoute: (route: RouteState) => void }) {
  /** null = closed, 0–6 = a question, 7 = the result. */
  const [step, setStep] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Draft>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Each new screen takes the focus, so keyboards and screen readers start at its heading.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    heading.current?.focus({ preventScroll: true });
    root.current?.scrollIntoView({ block: 'nearest' });
  }, [step]);
  const go = (to: number | null) => { moved.current = true; setStep(to); };

  const next = (a: Draft, from: number) => {
    setAnswers(a);
    if (from < QUESTIONS.length - 1) return go(from + 1);
    const r = findMyEgypt(a as Answers);
    setResult(r);
    onRoute(r.state);
    go(QUESTIONS.length);
  };

  if (step === null) {
    return (
      <section className="tp-quiz" ref={root} aria-labelledby="tp-quiz-h">
        <h2 id="tp-quiz-h" ref={heading} tabIndex={-1}>Not sure where to start?</h2>
        <p>Answer seven short questions and we’ll draw you a route. You can change anything on it afterwards.</p>
        <div className="tp-actions"><button type="button" className="tp-btn" onClick={() => go(0)}>Find my Egypt</button></div>
      </section>
    );
  }

  if (step === QUESTIONS.length && result) {
    const changed = current !== result.route;
    return (
      <section className="tp-quiz" ref={root} aria-labelledby="tp-quiz-h">
        <p className="tp-quiz__step">{changed ? 'We suggested' : 'Your Egypt'}</p>
        <h2 id="tp-quiz-h" ref={heading} tabIndex={-1}>{result.title}, {result.days} days</h2>
        {changed ? <p>You’ve changed the route since.</p> : (
          <>
            <ul className="tp-quiz__why">{result.why.map((w) => <li key={w}>{w}</li>)}</ul>
            <p>It’s on the map below. Add places, take some out or change the nights.</p>
          </>
        )}
        <div className="tp-actions">
          {changed ? <button type="button" className="tp-btn" onClick={() => onRoute(result.state)}>Go back to this route</button> : null}
          <button type="button" className="tp-text" onClick={() => go(QUESTIONS.length - 1)}>Change my answers</button>
          <button type="button" className="tp-text" onClick={() => { setAnswers({}); go(0); }}>Start the questions again</button>
        </div>
      </section>
    );
  }

  const q = QUESTIONS[step];
  const picked = answers.interests ?? [];
  const multi = q.key === 'interests';
  const last = step === QUESTIONS.length - 1;
  const choose = (value: string) => {
    if (multi) {
      const i = value as Interest;
      setAnswers({ ...answers, interests: picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i] });
    } else next({ ...answers, [q.key]: q.key === 'month' ? Number(value) : value }, step);
  };
  const isOn = (value: string) => (multi ? picked.includes(value as Interest) : answers[q.key] !== undefined && String(answers[q.key]) === value);

  return (
    <section className="tp-quiz" ref={root} aria-labelledby="tp-quiz-h">
      <p className="tp-quiz__step">Question {step + 1} of {QUESTIONS.length}</p>
      <h2 id="tp-quiz-h" ref={heading} tabIndex={-1}>{q.title}</h2>
      {q.hint ? <p>{q.hint}</p> : null}
      <ul className="tp-quiz__options" data-short={q.key === 'month' ? '' : undefined}>
        {q.options.map((o) => (
          <li key={o.value}>
            <button type="button" aria-pressed={isOn(o.value)} disabled={multi && picked.length >= MAX_INTERESTS && !isOn(o.value)} onClick={() => choose(o.value)}>
              {o.label}{o.hint ? <small>{o.hint}</small> : null}
            </button>
          </li>
        ))}
      </ul>
      {last && current ? <p>Your answer draws a new route in place of the one below.</p> : null}
      <div className="tp-actions">
        {multi ? <button type="button" className="tp-btn" disabled={!picked.length} onClick={() => next(answers, step)}>Next</button> : null}
        <button type="button" className="tp-text" onClick={() => go(step === 0 ? null : step - 1)}>{step === 0 ? 'Close' : 'Back'}</button>
      </div>
    </section>
  );
}
