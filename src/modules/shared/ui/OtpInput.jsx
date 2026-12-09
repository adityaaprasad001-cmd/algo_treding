import React, { useRef } from 'react';

/**
 * Six-digit one-time-code input with auto-advance, backspace navigation, arrow-key
 * movement, paste distribution and browser OTP autofill support.
 */
export function OtpInput({
  id = 'otp-code',
  label = 'Verification code',
  value = '',
  onChange,
  disabled = false,
  invalid = false,
  autoFocus = true,
  length = 6,
  className = '',
}) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length }, (_, i) => (value || '')[i] || '');

  const focusAt = (index) => {
    const el = inputsRef.current[Math.max(0, Math.min(length - 1, index))];
    if (el) el.focus();
  };

  const commit = (nextDigits, focusIndex) => {
    onChange(nextDigits.join(''));
    if (focusIndex !== null && focusIndex !== undefined) focusAt(focusIndex);
  };

  const applyFrom = (text, from) => {
    const chars = String(text)
      .replace(/\D/g, '')
      .slice(0, length - from)
      .split('');
    if (chars.length === 0) return;
    const next = [...digits];
    chars.forEach((c, k) => {
      next[from + k] = c;
    });
    const lastFilled = from + chars.length - 1;
    commit(next, Math.min(Math.max(lastFilled, 0), length - 1));
  };

  const handleChange = (index, raw) => {
    const cleaned = String(raw || '').replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      commit(next, null);
      return;
    }
    if (cleaned.length > 1) {
      applyFrom(cleaned, index === 0 ? 0 : index);
      return;
    }
    const next = [...digits];
    next[index] = cleaned;
    commit(next, Math.min(index + 1, length - 1));
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = '';
        commit(next, null);
      } else if (index > 0) {
        next[index - 1] = '';
        commit(next, index - 1);
      }
      return;
    }
    if (e.key === 'Delete') {
      const next = [...digits];
      next[index] = '';
      commit(next, null);
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusAt(index - 1);
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusAt(index + 1);
    }
  };

  const handlePaste = (index, e) => {
    e.preventDefault();
    const text = e.clipboardData?.getData('text') || '';
    if (text) applyFrom(text, 0);
  };

  return (
    <div
      role="group"
      aria-label={`${label} (${length} digits)`}
      aria-invalid={invalid || undefined}
      className={`flex gap-2 sm:gap-2.5 ${className}`}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          id={index === 0 ? id : `${id}-${index + 1}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          aria-label={`${label}, digit ${index + 1} of ${length}`}
          value={digit}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          onFocus={(e) => e.target.select()}
          className={`w-full min-w-0 min-h-[56px] text-center text-[22px] tabular-nums-mono rounded-[8px] bg-[#0E1116] border text-[#E6E9EF] transition-colors focus:border-[#4C8DFF] disabled:opacity-60 ${
            invalid ? 'border-[#FF7A6E]' : 'border-[#232833]'
          }`}
        />
      ))}
    </div>
  );
}
