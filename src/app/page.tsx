import { HeroSection } from "@/components/sections/hero";
import { CampaignTiles } from "@/components/sections/campaign-tiles";
import { ConcernGrid } from "@/components/sections/concern-grid";
import { FeaturedProducts } from "@/components/sections/featured-products";
import { BrandExperience } from "@/components/sections/brand-experience";
import { DiscoverySection } from "@/components/sections/discovery";
import { WhyFynnestlady } from "@/components/sections/why-fynnestlady";
import { EducationSection } from "@/components/sections/education";
import { BrandCTA } from "@/components/sections/brand-cta";
import { NewsletterSection } from "@/components/sections/newsletter";
import { fetchAllProducts } from "@/lib/data/products.server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await fetchAllProducts();

  return (
    <div>
      <HeroSection />
      <CampaignTiles />
      <FeaturedProducts products={products} />
      <ConcernGrid />
      <BrandExperience />
      <DiscoverySection />
      <WhyFynnestlady />
      <EducationSection />
      <BrandCTA />
      <NewsletterSection />
    </div>
  );
}
