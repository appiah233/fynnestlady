import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/ui/product-card";
import type { Product } from "@/lib/data/products";
import { fetchAllProducts } from "@/lib/data/products.server";

export async function FeaturedProducts({
  products: initialProducts,
}: {
  products?: Product[];
}) {
  const products = initialProducts ?? (await fetchAllProducts());
  const categories = [...new Set(products.map((product) => product.category))].slice(0, 5);

  return (
    <section
      id="catalogue"
      aria-labelledby="featured-title"
      className="border-y border-hairline bg-surface-panel py-16 sm:py-20"
    >
      <div className="container-page">
        <div className="mx-auto mb-10 max-w-[44rem] space-y-3 text-center">
          <p className="home-eyebrow">The Collection</p>
          <h2 id="featured-title" className="font-display text-heading m-0 text-ink">
            Verified Fynnestlady Formulations
          </h2>
          <p className="m-0 text-body text-ink-muted">
            Explore our authentic skincare essentials crafted for everyday clarity,
            gentle exfoliation, and radiant-looking skin.
          </p>
          <nav
            aria-label="Browse product categories"
            className="home-category-links pt-2"
          >
            <Link href="/shop" className="home-category-links__all">
              All Products ({products.length})
            </Link>
            {categories.map((category) => (
              <Link
                key={category}
                href={`/shop?category=${encodeURIComponent(category)}`}
                className="border border-hairline bg-surface text-ink transition-colors hover:border-primary"
              >
                {category}
              </Link>
            ))}
          </nav>
        </div>

        {products.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="ui-empty">Product details are being prepared.</p>
        )}

        {products.length > 0 && (
          <div className="mt-12 text-center">
            <Link
              href="/shop"
              className="ui-button rounded-full px-7 py-3 text-utility uppercase tracking-wider"
              data-variant="secondary"
            >
              <span>Shop All {products.length} Products</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
