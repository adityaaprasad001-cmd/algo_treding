import React from 'react';
import { Check, X } from 'lucide-react';
import { evaluatePasswordStrength } from '../utils/passwordStrength';
import { ProgressBar } from '../../shared/ui/ProgressBar';

const TONE_TEXT = {
  neutral: 'text-[#9AA3B2]',
  danger: 'text-[#FF7A6E]',
  warning: 'text-[#F5A524]',
  accent: 'text-[#4C8DFF]',
  success: 'text-[#3DD68C]',
};

/** Live password guidance: strength meter + rule checklist (UX aid, not a security control). */
export function PasswordStrengthMeter({ password = '', className = '' }) {
  const strength = evaluatePasswordStrength(password);

  if (!password) {
    return (
      <ul className={`grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 ${className}`} aria-label="Password requirements">
        {strength.checks.map((rule) => (
          <li key={rule.id} className="flex items-center gap-2 text-[11px] leading-[15px] text-[#9AA3B2]">
            <X className="w-3 h-3 shrink-0 text-[#9AA3B2]/70" aria-hidden="true" />
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={`space-y-2 ${className}`} aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <span className={`text-[12px] font-medium ${TONE_TEXT[strength.tone] || TONE_TEXT.neutral}`}>
          Password strength: {strength.label}
        </span>
        {strength.isAcceptable && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3DD68C]">
            <Check className="w-3 h-3" aria-hidden="true" />
            Meets requirements
          </span>
        )}
      </div>
      <ProgressBar value={strength.percentage} tone={strength.tone === 'neutral' ? 'neutral' : strength.tone} size="sm" showValue={false} />
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1" aria-label="Password requirements">
        {strength.checks.map((rule) => (
          <li
            key={rule.id}
            className={`flex items-center gap-2 text-[11px] leading-[15px] ${rule.passed ? 'text-[#3DD68C]' : 'text-[#9AA3B2]'}`}
          >
            {rule.passed ? (
              <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : (
              <X className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
