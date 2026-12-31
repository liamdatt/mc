"use client";
import { useLenis } from "lenis/react";
import { Button } from "@/components/primitives/Button";

// Primary button that scrolls to a homepage section through Lenis. The targets
// carry scroll-mt-20 for the 80px fixed nav; Lenis's scrollTo already subtracts
// the target's scroll-margin-top, so no extra offset is passed (an offset of
// -80 would double it). When Lenis is bypassed (reduced motion) it falls back
// to scrollIntoView, which honours the same scroll margin.
export function PromoAnchorButton({
  target,
  children,
  className,
}: {
  target: "deals" | "promotions";
  children: React.ReactNode;
  className?: string;
}) {
  const lenis = useLenis();
  const hash = `#${target}`;
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById(target);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(hash);
    else el.scrollIntoView({ block: "start" });
  };
  return (
    <Button
      href={hash}
      variant="primary"
      arrow
      className={className}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
