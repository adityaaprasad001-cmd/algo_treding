import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock, TriangleAlert } from 'lucide-react';

function StepIndicator({ step, index, size = 'md' }) {
  const base = `shrink-0 inline-flex items-center justify-center rounded-full border ${
    size === 'sm' ? 'w-7 h-7 text-[12px]' : 'w-8 h-8 text-[13px]'
  } tabular-nums-mono font-semibold`;

  if (step.state === 'complete') {
    return (
      <span className={`${base} bg-[#3DD68C]/15 border-[#3DD68C]/60 text-[#3DD68C]`}>
        <Check className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} aria-hidden="true" />
        <span className="sr-only">Completed</span>
      </span>
    );
  }
  if (step.state === 'locked') {
    return (
      <span className={`${base} bg-[#1A1F28] border-[#232833] text-[#9AA3B2]`}>
        <Lock className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} aria-hidden="true" />
        <span className="sr-only">Locked</span>
      </span>
    );
  }
  if (step.state === 'current') {
    return (
      <span className={`${base} bg-[#4C8DFF]/15 border-[#4C8DFF] text-[#4C8DFF]`} aria-current="step">
        {index + 1}
      </span>
    );
  }
  return (
    <span className={`${base} bg-[#0E1116] border-[#232833] text-[#9AA3B2]`}>{index + 1}</span>
  );
}

const STATE_TEXT = {
  complete: { text: 'Complete', cls: 'text-[#3DD68C]' },
  current: { text: 'In progress', cls: 'text-[#4C8DFF]' },
  pending: { text: 'Pending', cls: 'text-[#9AA3B2]' },
  locked: { text: 'Locked', cls: 'text-[#9AA3B2]' },
};

/**
 * Responsive stepper: full vertical list on desktop (lg+), compact horizontal strip on mobile.
 * `steps` = [{ id, label, shortLabel, path, state: 'complete'|'current'|'pending'|'locked', actionRequired }]
 */
export function KycStepper({ steps, orientation = 'vertical', completionPercent = null }) {
  if (orientation === 'horizontal') {
    return (
      <nav aria-label="KYC steps" className="lg:hidden">
        <ol className="grid grid-cols-5 gap-1">
          {steps.map((step, index) => {
            const isCurrent = step.state === 'current';
            return (
              <li key={step.id}>
                <Link
                  to={step.path}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`flex flex-col items-center gap-1 rounded-[8px] border px-1 py-2 min-h-[60px] ${
                    isCurrent ? 'border-[#4C8DFF]/60 bg-[#4C8DFF]/10' : 'border-[#232833] bg-[#12161D]'
                  }`}
                >
                  <span className="relative">
                    <StepIndicator step={step} index={index} size="sm" />
                    {step.actionRequired && (
                      <TriangleAlert className="absolute -top-1 -right-1.5 w-3 h-3 text-[#F5A524]" aria-label="Action required" />
                    )}
                  </span>
                  <span
                    className={`text-[10px] font-medium leading-tight text-center truncate w-full ${
                      isCurrent ? 'text-[#E6E9EF]' : step.state === 'complete' ? 'text-[#3DD68C]' : 'text-[#9AA3B2]'
                    }`}
                  >
                    {step.shortLabel}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        {completionPercent !== null && (
          <p className="mt-2 text-[11px] text-[#9AA3B2] tabular-nums-mono">{completionPercent}% complete</p>
        )}
      </nav>
    );
  }

  return (
    <nav aria-label="KYC steps" className="hidden lg:block">
      <ol className="space-y-1">
        {steps.map((step, index) => {
          const stateMeta = STATE_TEXT[step.state] || STATE_TEXT.pending;
          const isCurrent = step.state === 'current';
          return (
            <li key={step.id}>
              <Link
                to={step.path}
                aria-current={isCurrent ? 'step' : undefined}
                className={`min-h-[48px] px-2.5 py-2 rounded-[8px] flex items-center gap-3 border transition-colors ${
                  isCurrent
                    ? 'border-[#4C8DFF]/60 bg-[#4C8DFF]/10'
                    : 'border-transparent hover:bg-[#1A1F28]/60 hover:border-[#232833]'
                }`}
              >
                <span className="relative">
                  <StepIndicator step={step} index={index} />
                  {step.actionRequired && (
                    <TriangleAlert className="absolute -top-1 -right-1.5 w-3.5 h-3.5 text-[#F5A524]" aria-label="Action required" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[13px] font-medium truncate ${isCurrent ? 'text-[#E6E9EF]' : 'text-[#E6E9EF]'}`}>
                    {step.label}
                  </span>
                  <span className={`block text-[11px] ${step.actionRequired ? 'text-[#F5A524]' : stateMeta.cls}`}>
                    {step.actionRequired ? 'Action required' : stateMeta.text}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
