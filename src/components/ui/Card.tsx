export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl bg-white border border-line shadow-[0_1px_3px_rgba(18,36,33,0.05)] ${className}`}
    >
      {children}
    </div>
  );
}
