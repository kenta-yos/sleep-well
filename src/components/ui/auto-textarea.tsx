"use client";

import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from "react";

/** A one-line textarea that takes newlines and grows with what is written. */
export function AutoTextarea({
  value,
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      className={`block resize-none overflow-hidden ${className}`}
      {...props}
    />
  );
}
