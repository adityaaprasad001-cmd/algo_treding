import React from 'react';
import { ERROR_TEXT_CLASS } from './formStyles';

/** Inline, accessible field error (announced via role="alert" and tied to the input by id). */
export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className={ERROR_TEXT_CLASS}>
      <span aria-hidden="true" className="mt-[5px] w-1.5 h-1.5 rounded-full bg-[#FF7A6E] shrink-0" />
      <span>{children}</span>
    </p>
  );
}
