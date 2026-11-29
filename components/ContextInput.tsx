'use client';

import { useState, useEffect } from 'react';
import { apiUrl } from '../lib/base-path';
import { FOLLOW_UPS_UNAVAILABLE_MESSAGE, readFollowUps } from '../lib/follow-ups';

interface ContextInputProps {
  question: string;
  value: string;
  onChange: (context: string) => void;
}

function compileContext(
  situation: string,
  questions: string[],
  answers: Record<number, string>
): string {
  const parts: string[] = [];
  if (situation.trim()) parts.push(`Situation: ${situation.trim()}`);
  questions.forEach((q, i) => {
    if (answers[i]?.trim()) parts.push(`${q}: ${answers[i].trim()}`);
  });
  return parts.join('\n\n');
}

export function ContextInput({ question, value: _value, onChange }: ContextInputProps) {
  const [situationText, setSituationText] = useState('');
  const [followUpQuestions, setFollowUpQuestions] = useState<string[]>([]);
  const [followUpAnswers, setFollowUpAnswers] = useState<Record<number, string>>({});
  const [isLoadingFollowUps, setIsLoadingFollowUps] = useState(false);
  const [followUpMessage, setFollowUpMessage] = useState<string | null>(null);

  useEffect(() => {
    onChange(compileContext(situationText, followUpQuestions, followUpAnswers));
  }, [situationText, followUpAnswers, followUpQuestions, onChange]);

  async function handleGenerateFollowUps() {
    setIsLoadingFollowUps(true);
    setFollowUpMessage(null);
    try {
      const res = await fetch(apiUrl('/api/generate-follow-ups'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const result = readFollowUps(res.ok, await res.json().catch(() => null));
      setFollowUpQuestions(result.questions);
      setFollowUpMessage(result.message);
    } catch {
      setFollowUpMessage(FOLLOW_UPS_UNAVAILABLE_MESSAGE);
    } finally {
      setIsLoadingFollowUps(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Situation textarea */}
      <div>
        <label className="mono-label" htmlFor="situation" style={{ display: 'block', marginBottom: 8 }}>
          What Is Happening Right Now?
        </label>
        <textarea
          id="situation"
          className="input-field"
          rows={4}
          placeholder="Share as much or as little as you'd like. The more specific you are, the more personal your reading will be. This is private."
          value={situationText}
          onChange={(e) => setSituationText(e.target.value)}
          style={{ width: '100%', resize: 'vertical', minHeight: 100 }}
        />
        <p className="label" style={{ marginTop: 8 }}>
          Optional. Nothing you write here is stored or saved.
        </p>
      </div>

      {/* Follow-up questions section — only show if question exists */}
      {question.trim() && (
        <div>
          <p className="mono-label" style={{ marginBottom: 12 }}>
            Or Let the Oracle Ask You
          </p>

          {followUpQuestions.length === 0 ? (
            <>
              <button
                type="button"
                onClick={handleGenerateFollowUps}
                disabled={isLoadingFollowUps}
                className="btn-secondary w-full"
              >
                {isLoadingFollowUps ? 'Reading Your Question' : 'Generate Follow-Up Questions'}
              </button>
              <p className="label" role="status" style={{ marginTop: followUpMessage ? 8 : 0 }}>
                {followUpMessage}
              </p>
            </>
          ) : (
            <div className="space-y-4">
              {followUpQuestions.map((q, i) => (
                <div key={i}>
                  <label
                    htmlFor={`follow-up-${i}`}
                    style={{
                      fontSize: 15,
                      color: 'var(--fg)',
                      display: 'block',
                      marginBottom: 6,
                      lineHeight: 1.5,
                    }}
                  >
                    {q}
                  </label>
                  <input
                    id={`follow-up-${i}`}
                    type="text"
                    className="input-field"
                    placeholder="Your answer (optional)"
                    value={followUpAnswers[i] || ''}
                    onChange={(e) => {
                      const newAnswers = { ...followUpAnswers, [i]: e.target.value };
                      setFollowUpAnswers(newAnswers);
                    }}
                    style={{ width: '100%' }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
