import React from 'react';
import { controlClass } from './formStyles';
import { FieldError } from './FieldError';

/**
 * Labelled text input with inline, accessible validation feedback.
 * Native `required` is intentionally not set (forms use noValidate + aria-required)
 * so custom inline errors are the single source of validation messaging.
 */
export function TextField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  error = null,
  hint = null,
  required = false,
  disabled = false,
  autoComplete,
  autoCapitalize,
  spellCheck,
  placeholder,
  inputMode,
  maxLength,
  minLength,
  min,
  max,
  mono = false,
  trailing = null,
  labelAction = null,
  className = '',
  inputClassName = '',
  ariaDescribedBy,
  rows,
}) {
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy = [ariaDescribedBy, errorId, hintId].filter(Boolean).join(' ') || undefined;

  const sharedProps = {
    id,
    name: name || id,
    value,
    onChange,
    onBlur,
    disabled,
    autoComplete,
    autoCapitalize,
    spellCheck,
    placeholder,
    inputMode,
    maxLength,
    minLength,
    'aria-required': required || undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    className: controlClass({ error: Boolean(error), mono, className: inputClassName }),
  };

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="block text-[12px] font-medium text-[#E6E9EF]">
          {label}
          {required && (
            <span aria-hidden="true" className="text-[#FF7A6E]">
              {' '}
              *
            </span>
          )}
        </label>
        {labelAction && <div className="shrink-0">{labelAction}</div>}
      </div>
      {hint && (
        <p id={hintId} className="mt-1 text-[11px] leading-[15px] text-[#9AA3B2]">
          {hint}
        </p>
      )}
      <div className={`relative ${hint ? 'mt-1.5' : 'mt-1.5'}`}>
        {type === 'textarea' ? (
          <textarea rows={rows || 3} {...sharedProps} className={`${sharedProps.className} py-2.5 min-h-[44px] leading-[20px] resize-y`} />
        ) : (
          <input type={type} {...sharedProps} min={min} max={max} />
        )}
        {trailing && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-0.5">{trailing}</div>
        )}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
