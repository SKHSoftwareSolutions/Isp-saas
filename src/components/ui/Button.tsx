type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
};

export function Button({ variant = "primary", className = "", ...props }: Props) {
  const base =
    "w-full py-2.5 rounded-xl text-sm font-semibold transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-not-allowed";
  const variantClass =
    variant === "primary"
      ? "bg-teal text-white outline-teal hover:opacity-90"
      : "bg-white text-sub border border-line outline-teal hover:bg-teal-tint";

  return <button className={`${base} ${variantClass} ${className}`} {...props} />;
}
