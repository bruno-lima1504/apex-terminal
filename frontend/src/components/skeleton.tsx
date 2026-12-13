/** Placeholder bar shown while server data loads. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded-[2px] bg-[#ece6df] ${className}`} />;
}
