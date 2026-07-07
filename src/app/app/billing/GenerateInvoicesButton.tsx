"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { generateInvoicesAction } from "./actions";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/components/ui/useToast";

export function GenerateInvoicesButton({
  year,
  month,
  monthLabel,
}: {
  year: number;
  month: number;
  monthLabel: string;
}) {
  const router = useRouter();
  const { message, showToast } = useToast();
  const [pending, setPending] = useState(false);

  const onClick = async () => {
    setPending(true);
    const result = await generateInvoicesAction({ year, month });
    setPending(false);
    if (result.error) showToast(result.error);
    else if (result.message) showToast(result.message);
    router.refresh();
  };

  return (
    <>
      <button
        onClick={onClick}
        disabled={pending}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal transition-transform hover:-translate-y-0.5 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 outline-teal"
      >
        <Plus size={15} /> {pending ? "Generating…" : `Generate invoices for ${monthLabel}`}
      </button>
      <Toast message={message} />
    </>
  );
}
