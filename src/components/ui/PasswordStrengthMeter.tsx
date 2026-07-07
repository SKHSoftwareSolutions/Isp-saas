import { getPasswordStrength } from "@/lib/format";

const COLORS = ["bg-red", "bg-amber", "bg-blue", "bg-green"];

export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const { label, score } = getPasswordStrength(password);

  return (
    <div className="flex items-center gap-2 -mt-1">
      <div className="flex gap-1 flex-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i <= score ? COLORS[score] : "bg-line"}`} />
        ))}
      </div>
      <span className="text-[11px] text-sub">{label}</span>
    </div>
  );
}
