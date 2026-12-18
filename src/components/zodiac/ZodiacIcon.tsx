export function ZodiacIcon({
  symbol,
  active,
}: {
  symbol: string;
  active: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`font-display-serif inline-flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none transition-all duration-300 ${
        active
          ? "bg-gold/20 text-gold shadow-[0_0_16px_rgba(214,182,108,0.45)] scale-110"
          : "text-muted/75 group-hover:text-gold-light group-hover:scale-105"
      }`}
    >
      {symbol}
    </span>
  );
}
