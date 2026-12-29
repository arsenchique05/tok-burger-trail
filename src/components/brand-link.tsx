import { Link } from "@tanstack/react-router";

export function BrandLink({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      to="/"
      search={{ home: true }}
      onClick={onClick}
      aria-label="Tok Burger — на главную"
      className="flex min-w-0 items-center gap-2.5 rounded-lg font-display text-base font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-ring sm:text-lg"
    >
      <img
        src="/tok-burger-logo.png"
        alt=""
        width={44}
        height={44}
        className="size-11 shrink-0 rounded-xl"
      />
      <span>
        TOK <span className="text-primary">BURGER</span>
      </span>
    </Link>
  );
}
