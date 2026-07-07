"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { inputClass } from "@/components/ui/input-styles";

export function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get("q") ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setValue(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set("q", next);
      else params.delete("q");
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    }, 300);
  };

  return (
    <div className="relative flex-1 max-w-md">
      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sub" />
      <input
        value={value}
        onChange={onChange}
        placeholder="Search by name, address or plan…"
        aria-label="Search clients"
        className={`${inputClass} pl-10`}
      />
    </div>
  );
}
