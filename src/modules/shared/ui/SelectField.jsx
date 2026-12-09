import React from 'react';
import { ChevronDown } from 'lucide-react';
import { controlClass } from './formStyles';
import { FieldError } from './FieldError';

export function SelectField({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  options = [],
  placeholder = 'Select…',
  error = null,
  hint = null,
  required = false,
  disabled = false,
  autoComplete,
  mono = false,
  className = '',
  ariaDescribedBy,
}) {
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy = [ariaDescribedBy, errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[12px] font-medium text-[#E6E9EF]">
        {label}
        {required && (
          <span aria-hidden="true" className="text-[#FF7A6E]">
            {' '}
            *
          </span>
        )}
      </label>
      {hint && (
        <p id={hintId} className="mt-1 text-[11px] leading-[15px] text-[#9AA3B2]">
          {hint}
        </p>
      )}
      <div className="relative mt-1.5">
        <select
          id={id}
          name={name || id}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={controlClass({
            error: Boolean(error),
            mono,
            className: `appearance-none pr-10 cursor-pointer ${value === '' ? 'text-[#9AA3B2]' : ''}`,
          })}
        >
          <option value="" disabled className="bg-[#12161D] text-[#E6E9EF]">
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#12161D] text-[#E6E9EF]">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9AA3B2]"
          aria-hidden="true"
        />
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
