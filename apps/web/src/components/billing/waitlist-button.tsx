"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PaywallDialog } from "@/components/billing/paywall";
import type { PLAN_COPY } from "@/lib/billing/plans";

/** "Join the waitlist" for a paid tier while payments aren't open. */
export function WaitlistButton({ product, className, variant }: { product: keyof typeof PLAN_COPY; className?: string; variant?: "default" | "outline" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" className={className} variant={variant} onClick={() => setOpen(true)}>
        Join the waitlist
      </Button>
      <PaywallDialog open={open} onOpenChange={setOpen} billingOpen={false} initialProduct={product} source="pricing" />
    </>
  );
}
