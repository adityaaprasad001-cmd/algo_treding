import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { TextField } from './TextField';

/** Password input with a 44px visibility toggle; password-manager friendly attributes by default. */
export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  error = null,
  hint = null,
  required = false,
  disabled = false,
  autoComplete = 'current-password',
  placeholder,
  className = '',
  inputClassName = '',
  labelAction = null,
}) {
  const [visible, setVisible] = useState(false);

  const toggle = (
    <button
      type="button"
      onClick={() => setVisible((v) => !v)}
      aria-label={visible ? 'Hide password' : 'Show password'}
      aria-pressed={visible}
      tabIndex={-1}
      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[6px] text-[#9AA3B2] hover:text-[#E6E9EF] hover:bg-[#1A1F28] transition-colors"
    >
      {visible ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
    </button>
  );

  return (
    <TextField
      id={id}
      name={name}
      label={label}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      error={error}
      hint={hint}
      required={required}
      disabled={disabled}
      autoComplete={autoComplete}
      autoCapitalize="none"
      spellCheck={false}
      placeholder={placeholder}
      trailing={toggle}
      labelAction={labelAction}
      className={className}
      inputClassName={`pr-12 ${inputClassName}`}
    />
  );
}
