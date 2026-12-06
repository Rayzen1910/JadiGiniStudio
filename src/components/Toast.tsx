interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-gutter-sm px-4 py-2.5 rounded-md bg-primary text-on-primary border-2 border-accent shadow-[3px_3px_0px_#1E1F24] animate-pop"
    >
      <span className="material-symbols-outlined text-[18px] text-accent" aria-hidden="true">
        check_circle
      </span>
      <span className="font-label text-label-lg">{message}</span>
    </div>
  );
}
