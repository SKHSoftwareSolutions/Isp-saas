import Link from "next/link";

export function FilterChips({
  options,
  active,
  hrefFor,
}: {
  options: { label: string; value: string }[];
  active: string;
  hrefFor: (value: string) => string;
}) {
  return (
    <div className="flex gap-2 flex-wrap">
      {options.map((opt) => {
        const isActive = opt.value === active;
        return (
          <Link
            key={opt.value}
            href={hrefFor(opt.value)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
              isActive ? "bg-teal text-white" : "bg-white text-sub border border-line"
            }`}
          >
            {opt.label}
          </Link>
        );
      })}
    </div>
  );
}
