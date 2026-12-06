import { useLayoutEffect, useRef } from 'react';
import type { TextareaHTMLAttributes } from 'react';

type AutoResizeTextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

/**
 * Textarea that automatically grows vertically to fit its full content
 * without rendering an internal scrollbar.
 */
export function AutoResizeTextarea({ value, className = '', rows = 1, ...props }: AutoResizeTextareaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const syncHeight = () => {
      const el = ref.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };

    syncHeight();
    window.addEventListener('resize', syncHeight);
    return () => window.removeEventListener('resize', syncHeight);
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      className={`overflow-hidden resize-none ${className}`}
      {...props}
    />
  );
}
