export default function ShopifyAdminGuide() {
  const steps = [
    {
      number: '01',
      title: 'Open Dawn Theme Code Editor',
      description:
        'In Shopify Admin, navigate to Online Store > Themes. On your Dawn theme (from Shopify-Skill-Test.zip), click the "..." menu and select Edit code.',
    },
    {
      number: '02',
      title: 'Create snippets/card-variant.liquid',
      description:
        'Under the Snippets folder, click Add a new snippet and name it card-variant. Paste the snippet code from the Theme Files tab. It renders the variant image (with product.featured_image fallback), "Product Title - Color", variant.price | money, and direct variant.url link using Dawn card CSS.',
    },
    {
      number: '03',
      title: 'Create sections/main-collection-product-grid-variants.liquid',
      description:
        'Under the Sections folder, click Add a new section and name it main-collection-product-grid-variants. Paste the section code. It preserves Dawn’s CSS grid, facets filter bar, sort bar, and pagination while iterating collection.products -> product.variants and deduplicating by Color.',
    },
    {
      number: '04',
      title: 'Create templates/collection.with-variants.json (or .liquid)',
      description:
        'Under the Templates folder, click Add a new template, select Resource type: collection, choose JSON (recommended for Dawn OS 2.0) or Liquid, and enter "with-variants" as the file name. Paste the template file so Shopify registers the "with-variants" template suffix.',
    },
    {
      number: '05',
      title: 'Assign collection.with-variants in Shopify Admin',
      description:
        'Go to Products > Collections and open the collection you want to customize. In the right-hand sidebar under Theme template, change Default collection to with-variants and click Save.',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5E4E0] pb-6">
        <h2 className="font-serif text-2xl font-medium text-[#141413] sm:text-3xl">
          Shopify Theme Structure & Admin Assignment
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#57534E]">
          Exact file placement inside your Dawn theme directory and step-by-step instructions to assign the <span className="font-mono text-[#141413]">with-variants</span> template to any collection.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Step-by-Step Instructions */}
        <div className="space-y-4 lg:col-span-7">
          {steps.map((step) => (
            <div
              key={step.number}
              className="rounded-xl border border-[#E5E4E0] bg-white p-5"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-medium text-[#6E6D68] tabular-nums">
                  {step.number}.
                </span>
                <h3 className="text-base font-semibold text-[#141413]">{step.title}</h3>
              </div>
              <p className="mt-2 pl-7 text-sm leading-relaxed text-[#57534E]">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* Folder Tree & Implementation Notes */}
        <aside className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-[#E5E4E0] bg-white p-5">
            <h3 className="text-sm font-semibold text-[#141413]">
              Dawn Theme Folder Tree
            </h3>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-[#161615] p-4 font-mono text-xs leading-6 text-[#E7E5E4]">
{`dawn-theme/
├── templates/
│   ├── collection.json                     (existing)
│   └── collection.with-variants.json       (CREATE)
│       # or collection.with-variants.liquid (alt)
├── sections/
│   ├── main-collection-product-grid.liquid (existing)
│   └── main-collection-product-grid-variants.liquid (CREATE)
└── snippets/
    ├── card-product.liquid                 (existing)
    └── card-variant.liquid                 (CREATE)`}
            </pre>
          </div>

          <div className="rounded-xl border border-[#E5E4E0] bg-white p-5">
            <h3 className="text-sm font-semibold text-[#141413]">
              How Color Deduplication Works in Liquid
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#57534E]">
              <li>
                1. Inspects <span className="font-mono text-xs text-[#141413]">product.options_with_values</span> to locate the <span className="font-mono text-xs text-[#141413]">Color</span> option dynamically (index <span className="font-mono text-xs text-[#141413]">1</span> for Size/Color products).
              </li>
              <li>
                2. Uses delimiter-wrapped tokens (<span className="font-mono text-xs text-[#141413]">||white||</span>) in <span className="font-mono text-xs text-[#141413]">seen_colors</span> so colors like Red and Dark Red never collide.
              </li>
              <li>
                3. Emits one <span className="font-mono text-xs text-[#141413]">card-variant</span> on the first variant of each unique color, skipping duplicate size rows (S, M, L).
              </li>
              <li>
                4. Falls back cleanly to Dawn&apos;s <span className="font-mono text-xs text-[#141413]">card-product</span> for products without a Color option.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
