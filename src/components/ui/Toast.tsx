"use client";

import { Check } from "lucide-react";

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-white max-w-[92vw] bg-ink shadow-[0_8px_24px_rgba(18,36,33,0.25)] font-body">
      <Check size={16} className="text-[#6EE7B7]" /> <span className="truncate">{message}</span>
    </div>
  );
}
