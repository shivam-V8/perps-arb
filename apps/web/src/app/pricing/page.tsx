import { PricingTable } from "@/components/site/pricing-table";
import { PublicPage } from "@/components/site/site-chrome";
import { billingEnabled } from "@/lib/billing/stripe";

export const metadata = { title: "Pricing", description: "Start free. Go Pro for every match, weekly job emails with cover notes, and résumé fixes." };

export default function PricingPage() {
  const billingOpen = billingEnabled();
  return (
    <PublicPage width="max-w-6xl">
      <h1 className="poster text-center text-[clamp(3rem,8vw,6rem)]">
        Start free.
        <span className="block text-brand">Go Pro when it works.</span>
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-center text-lg text-foreground/65">
        {billingOpen
          ? "Every search shows your top 3 matches free. Unlock the rest when you're ready."
          : "Every search shows your top 3 matches free. Pro is coming soon: join the waitlist to hear the day it opens."}
      </p>
      <div className="mt-12">
        <PricingTable billingOpen={billingOpen} />
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        {billingOpen
          ? "Prices in USD. Pro renews automatically; cancel anytime from your profile and keep Pro until the end of the period you paid for."
          : "Paid plans are coming soon. Prices in USD; nothing is charged until they open."}
      </p>
    </PublicPage>
  );
}
