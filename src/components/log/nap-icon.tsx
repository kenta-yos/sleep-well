/** A cloud with a small "z": a short sleep during the day. */
export function NapIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 19h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 11.5 3.75 3.75 0 0 0 7 19z" />
      <path d="M15 3h4l-4 4h4" />
    </svg>
  );
}
