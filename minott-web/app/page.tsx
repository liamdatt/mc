import { CinematicHero } from "@/components/sections/CinematicHero";
import { TrustBar } from "@/components/sections/TrustBar";
import { SourceSpotlight } from "@/components/sections/SourceSpotlight";
import { FeaturedDeals } from "@/components/sections/FeaturedDeals";
import { NumbersBar } from "@/components/sections/NumbersBar";
import { QuoteCTA } from "@/components/sections/QuoteCTA";
import { VisitShowroom } from "@/components/sections/VisitShowroom";
import { getSpotlightDeal } from "@/lib/deals";
import { getLivePromotions } from "@/lib/promotions";

// Landing, top to bottom: short photo hero, static partner strip, "#1 Source"
// intro + promo spotlight, light featured-deals grid, the one dark stats band,
// the red quote CTA, and the showroom block; the footer comes from the shared
// chrome. Sized so the promo card sits above the fold at 1440×900.
// Deliberately no pinned/scroll-hijacking sections (client request).
export default async function HomePage() {
  // The hero's "See the Promotions" points at whichever offers exist: the
  // deals grid further down, else the promotion card, else it isn't shown.
  const [deal, promotions] = await Promise.all([
    getSpotlightDeal(),
    getLivePromotions(),
  ]);
  const promoTarget = deal ? "deals" : promotions.length > 0 ? "promotions" : null;

  return (
    <>
      <span id="top" className="sr-only" />
      <CinematicHero promoTarget={promoTarget} />
      <TrustBar />
      <SourceSpotlight />
      <FeaturedDeals />
      <NumbersBar />
      <QuoteCTA />
      <VisitShowroom />
    </>
  );
}
