import { Wifi } from "lucide-react";
import { Card } from "@/components/ui/Card";

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen w-full flex-1 flex items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="flex items-center gap-2.5 justify-center">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center text-white bg-teal">
            <Wifi size={18} />
          </span>
          <div>
            <p className="font-display font-bold leading-none text-lg text-ink">Rabta</p>
            <p className="text-[11px] mt-0.5 text-sub">ISP management</p>
          </div>
        </div>
        <Card className="p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-display text-xl font-bold text-ink">{title}</h1>
            <p className="text-sm mt-1 text-sub">{subtitle}</p>
          </div>
          {children}
        </Card>
      </div>
    </div>
  );
}
