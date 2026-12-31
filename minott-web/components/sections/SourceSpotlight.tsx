import Link from "next/link";
import { ArrowRight, Building2, Cog, FlaskConical } from "lucide-react";
import { PromotionCarousel } from "@/components/sections/PromotionCarousel";
import { DEFAULT_PROMO_SLIDE, getLivePromotions } from "@/lib/promotions";

const PILLARS = [
  {
    icon: FlaskConical,
    title: "Chemicals",
    body: "Locally manufactured and certified by the Bureau of Standards, as well as imported solutions.",
  },
  {
    icon: Cog,
    title: "Equipment",
    body: "World-class brands and budget-friendly, reliable options.",
  },
  {
    icon: Building2,
    title: "Facility Solutions",
    body: "Tailored solutions for your industry.",
  },
];

// "#1 Source" intro beside the rotating admin-managed promotion card
// (/portal/promotions). With no live promotion the card falls back to a
// neutral featured range. No prices, ever.
export async function SourceSpotlight() {
  const live = await getLivePromotions();
  const slides = live.length > 0 ? live : [DEFAULT_PROMO_SLIDE];

  return (
    <section
      id="promotions"
      className="relative scroll-mt-20 bg-[#FAFAFA] py-10 text-mec-ink lg:pb-10 lg:pt-6"
    >
      <div className="mx-auto w-full max-w-[1440px] px-6 md:px-10">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-12">
          <div>
            <p className="eyebrow text-mec-red">
              Cleaner Spaces. Healthier People.
            </p>
            <h2 className="mt-3 font-display-tight text-[clamp(2.25rem,3.4vw,3.25rem)] uppercase leading-[0.92] text-balance text-mec-ink">
              Your #1 Source for All Your Cleaning Solutions.
            </h2>

            <p className="mt-3 max-w-[60ch] text-[15px] leading-normal text-mec-ink/75">
              From our in-house chemical manufacturing to world-class equipment
              brands, we help businesses maintain cleaner, safer and more
              productive spaces.
            </p>

            <ul className="mt-5 grid gap-5 sm:grid-cols-[1.35fr_1.05fr_1.1fr] sm:gap-0 sm:divide-x sm:divide-mec-ink/15">
              {PILLARS.map(({ icon: Icon, title, body }) => (
                <li
                  key={title}
                  className="flex gap-3 sm:px-4 lg:max-xl:flex-col lg:max-xl:gap-2 sm:first:pl-0 sm:last:pr-0"
                >
                  <Icon
                    aria-hidden
                    strokeWidth={1.5}
                    className="h-9 w-9 shrink-0 text-mec-red"
                  />
                  <div>
                    <h3 className="text-[12px] font-bold uppercase tracking-[0.04em] text-mec-ink">
                      {title}
                    </h3>
                    <p className="mt-1 text-[13px] leading-snug text-mec-ink/70">
                      {body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <Link
              href="/products"
              data-cursor="View"
              className="group mt-4 inline-flex items-center gap-2 border-b border-mec-red pb-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-mec-red"
            >
              Explore Our Products
              <ArrowRight
                aria-hidden
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </div>

          <PromotionCarousel slides={slides} />
        </div>
      </div>
    </section>
  );
}
