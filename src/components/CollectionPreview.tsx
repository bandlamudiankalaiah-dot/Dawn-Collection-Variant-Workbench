import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import {
  ColorVariantCard,
  ShopifyProduct,
  buildColorVariantCards,
  parseShopifyProductsCsv,
} from '../utils/parseShopifyCsv';

interface CollectionPreviewProps {
  products: ShopifyProduct[];
  csvSourceName: string;
  onCsvLoaded: (products: ShopifyProduct[], fileName: string) => void;
  onResetCsv: () => void;
}

type TemplateMode = 'with-variants' | 'standard';
type SortOption = 'featured' | 'title-asc' | 'title-desc' | 'price-asc' | 'price-desc';

const COLOR_HEX_MAP: Record<string, string> = {
  white: '#F5F5F4',
  natural: '#EFECE6',
  green: '#2F6F4E',
  blue: '#26598E',
  red: '#A62B2B',
  black: '#18181B',
};

function getColorSwatch(color: string): string {
  const key = color.trim().toLowerCase();
  return COLOR_HEX_MAP[key] ?? '#D4D4D8';
}

interface ProductImageProps {
  src: string;
  alt: string;
  colorName: string;
}

function ProductImage({ src, alt, colorName }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const swatch = getColorSwatch(colorName);
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#F3F2EF] p-6 text-center">
        <div
          className="mb-3 h-12 w-12 rounded-full border border-black/15"
          style={{ backgroundColor: swatch }}
        />
        <span className="text-xs font-medium tracking-wide text-[#57534E]">
          {colorName || 'Variant'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
    />
  );
}

export default function CollectionPreview({
  products,
  csvSourceName,
  onCsvLoaded,
  onResetCsv,
}: CollectionPreviewProps) {
  const [templateMode, setTemplateMode] = useState<TemplateMode>('with-variants');
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [filtersOpen, setFiltersOpen] = useState<boolean>(true);
  const [inspectedCard, setInspectedCard] = useState<ColorVariantCard | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allVariantCards = useMemo(() => buildColorVariantCards(products), [products]);

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) =>
      p.variants.forEach((v) => {
        if (v.color) set.add(v.color);
      })
    );
    return Array.from(set);
  }, [products]);

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) =>
      p.variants.forEach((v) => {
        if (v.size) set.add(v.size);
      })
    );
    return Array.from(set);
  }, [products]);

  const filteredVariantCards = useMemo(() => {
    let list = allVariantCards.filter((card) => {
      const colorMatch =
        selectedColors.length === 0 || selectedColors.includes(card.colorValue);
      const sizeMatch =
        selectedSizes.length === 0 ||
        card.availableSizes.some((size) => selectedSizes.includes(size));
      return colorMatch && sizeMatch;
    });

    if (sortBy === 'title-asc') {
      list = [...list].sort((a, b) => a.displayTitle.localeCompare(b.displayTitle));
    } else if (sortBy === 'title-desc') {
      list = [...list].sort((a, b) => b.displayTitle.localeCompare(a.displayTitle));
    } else if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }

    return list;
  }, [allVariantCards, selectedColors, selectedSizes, sortBy]);

  const filteredStandardProducts = useMemo(() => {
    let list = products.filter((product) => {
      const colorMatch =
        selectedColors.length === 0 ||
        product.variants.some((v) => selectedColors.includes(v.color));
      const sizeMatch =
        selectedSizes.length === 0 ||
        product.variants.some((v) => selectedSizes.includes(v.size));
      return colorMatch && sizeMatch;
    });

    if (sortBy === 'title-asc') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'title-desc') {
      list = [...list].sort((a, b) => b.title.localeCompare(a.title));
    } else if (sortBy === 'price-asc') {
      list = [...list].sort(
        (a, b) => (a.variants[0]?.price ?? 0) - (b.variants[0]?.price ?? 0)
      );
    } else if (sortBy === 'price-desc') {
      list = [...list].sort(
        (a, b) => (b.variants[0]?.price ?? 0) - (a.variants[0]?.price ?? 0)
      );
    }

    return list;
  }, [products, selectedColors, selectedSizes, sortBy]);

  const toggleColor = (color: string) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const clearAllFilters = () => {
    setSelectedColors([]);
    setSelectedSizes([]);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const text = await file.text();
      const parsed = parseShopifyProductsCsv(text);
      if (parsed.length === 0) {
        setUploadError('No valid Shopify products were found in that CSV.');
        return;
      }
      setSelectedColors([]);
      setSelectedSizes([]);
      onCsvLoaded(parsed, file.name);
    } catch {
      setUploadError('Could not parse the uploaded CSV file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const activeCount =
    templateMode === 'with-variants'
      ? filteredVariantCards.length
      : filteredStandardProducts.length;

  const totalVariantsInCatalog = products.reduce(
    (acc, product) => acc + product.variants.length,
    0
  );

  return (
    <div className="space-y-8">
      {/* Editorial Dawn Collection Banner */}
      <section className="border-b border-[#E5E4E0] pb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#6E6D68]">
              <span>Shopify Dawn Collection Simulation</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{csvSourceName}</span>
            </div>
            <h1 className="font-serif text-3xl font-medium tracking-tight text-[#141413] sm:text-4xl [text-wrap:balance]">
              {templateMode === 'with-variants'
                ? 'Collection: With Color Variants'
                : 'Collection: Standard Grouped View'}
            </h1>
            <p className="text-sm leading-relaxed text-[#57534E]">
              {templateMode === 'with-variants'
                ? `Rendering 1 individual card per unique color (${allVariantCards.length} cards from ${totalVariantsInCatalog} total size/color variants), skipping duplicate size rows.`
                : `Standard Dawn collection.json behavior grouping all ${totalVariantsInCatalog} variants under ${products.length} product card.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Template Switcher Segmented Control */}
            <div
              role="group"
              aria-label="Collection template preview mode"
              className="inline-flex items-center rounded-lg border border-[#E5E4E0] bg-[#F3F2EF] p-1"
            >
              <button
                type="button"
                onClick={() => setTemplateMode('standard')}
                className={`rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  templateMode === 'standard'
                    ? 'bg-white text-[#141413] shadow-xs'
                    : 'text-[#57534E] hover:text-[#141413]'
                }`}
              >
                Standard (collection.json)
              </button>
              <button
                type="button"
                onClick={() => setTemplateMode('with-variants')}
                className={`rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  templateMode === 'with-variants'
                    ? 'bg-[#141413] text-white shadow-xs'
                    : 'text-[#57534E] hover:text-[#141413]'
                }`}
              >
                With Variants (collection.with-variants)
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D6D5D0] bg-white px-3.5 py-2 text-xs font-medium text-[#141413] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F3F2EF]"
            >
              <Upload className="h-3.5 w-3.5" />
              Test Another CSV
            </button>
            {csvSourceName !== 'products_export__ctrecruiting___1__47fc5be4.csv' && (
              <button
                type="button"
                onClick={onResetCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6D5D0] bg-white px-3 py-2 text-xs font-medium text-[#57534E] whitespace-nowrap shrink-0 transition-colors hover:text-[#141413]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset CSV
              </button>
            )}
          </div>
        </div>

        {uploadError && (
          <p className="mt-3 text-xs font-medium text-[#A62B2B]">{uploadError}</p>
        )}
      </section>

      {/* Dawn Facets Filter & Sort Toolbar */}
      <section aria-label="Collection filters and sorting" className="space-y-4">
        <div className="flex flex-col gap-4 border-b border-[#E5E4E0] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-[#141413] uppercase whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {filtersOpen ? 'Hide Filters' : 'Filter'}
            </button>

            {(selectedColors.length > 0 || selectedSizes.length > 0) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs text-[#57534E] underline underline-offset-4 hover:text-[#141413] whitespace-nowrap shrink-0"
              >
                Clear all ({selectedColors.length + selectedSizes.length})
              </button>
            )}
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <label
                htmlFor="dawn-sort-by"
                className="text-xs text-[#57534E] whitespace-nowrap shrink-0"
              >
                Sort by:
              </label>
              <div className="relative">
                <select
                  id="dawn-sort-by"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="appearance-none rounded-md border border-[#D6D5D0] bg-white py-1.5 pr-8 pl-3 text-xs font-medium text-[#141413] focus:border-[#141413] focus:outline-none"
                >
                  <option value="featured">Featured</option>
                  <option value="title-asc">Alphabetically, A-Z</option>
                  <option value="title-desc">Alphabetically, Z-A</option>
                  <option value="price-asc">Price, low to high</option>
                  <option value="price-desc">Price, high to low</option>
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#57534E]" />
              </div>
            </div>

            <div className="text-xs text-[#57534E] tabular-nums whitespace-nowrap shrink-0">
              {activeCount}{' '}
              {templateMode === 'with-variants'
                ? activeCount === 1
                  ? 'variant card'
                  : 'variant cards'
                : activeCount === 1
                  ? 'product'
                  : 'products'}
            </div>
          </div>
        </div>

        {/* Horizontal Facets Bar (Dawn default filter_type: horizontal) */}
        {filtersOpen && (
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-lg border border-[#E5E4E0] bg-white px-4 py-3">
            {availableColors.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-medium text-[#57534E]">Color:</span>
                {availableColors.map((color) => {
                  const active = selectedColors.includes(color);
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => toggleColor(color)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'border-[#141413] bg-[#141413] text-white'
                          : 'border-[#E5E4E0] bg-[#FAFAF9] text-[#141413] hover:border-[#A8A29E]'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{ backgroundColor: getColorSwatch(color) }}
                      />
                      {color}
                    </button>
                  );
                })}
              </div>
            )}

            {availableSizes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#57534E]">Size:</span>
                {availableSizes.map((size) => {
                  const active = selectedSizes.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => toggleSize(size)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'border-[#141413] bg-[#141413] text-white'
                          : 'border-[#E5E4E0] bg-[#FAFAF9] text-[#141413] hover:border-[#A8A29E]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Dawn Product Grid */}
      {activeCount === 0 ? (
        <div className="rounded-xl border border-[#E5E4E0] bg-white px-6 py-16 text-center">
          <p className="text-base font-medium text-[#141413]">No products match these filters</p>
          <p className="mt-1 text-sm text-[#57534E]">
            Try clearing your active Color or Size filters.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-4 rounded-lg bg-[#141413] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#292524]"
          >
            Reset Filters
          </button>
        </div>
      ) : templateMode === 'with-variants' ? (
        <ul className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
          {filteredVariantCards.map((card) => (
            <li key={card.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => setInspectedCard(card)}
                className="flex flex-1 flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#F3F2EF]">
                  <ProductImage
                    src={card.imageUrl}
                    alt={card.displayTitle}
                    colorName={card.colorValue}
                  />
                </div>
                <div className="mt-3.5 space-y-1">
                  {card.product.vendor && (
                    <p className="text-[11px] font-medium tracking-wider text-[#6E6D68] uppercase">
                      {card.product.vendor}
                    </p>
                  )}
                  <h2 className="text-sm font-medium text-[#141413] group-hover:underline group-hover:underline-offset-4">
                    {card.displayTitle}
                  </h2>
                  <div className="flex items-center gap-2 text-sm text-[#141413] tabular-nums">
                    <span>${card.price.toFixed(2)}</span>
                    {card.compareAtPrice && card.compareAtPrice > card.price && (
                      <s className="text-xs text-[#6E6D68]">
                        ${card.compareAtPrice.toFixed(2)}
                      </s>
                    )}
                  </div>
                  <p className="pt-0.5 text-xs text-[#6E6D68]">
                    Sizes: {card.availableSizes.join(', ')}
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono text-[11px]">?variant={card.variant.id.slice(-6)}</span>
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
          {filteredStandardProducts.map((product) => {
            const firstVariant = product.variants[0];
            const uniqueColors = Array.from(
              new Set(product.variants.map((v) => v.color).filter(Boolean))
            );
            return (
              <li key={product.handle} className="group flex flex-col">
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#F3F2EF]">
                  <ProductImage
                    src={product.featuredImage}
                    alt={product.title}
                    colorName={uniqueColors[0] ?? ''}
                  />
                </div>
                <div className="mt-3.5 space-y-1">
                  {product.vendor && (
                    <p className="text-[11px] font-medium tracking-wider text-[#6E6D68] uppercase">
                      {product.vendor}
                    </p>
                  )}
                  <h2 className="text-sm font-medium text-[#141413]">{product.title}</h2>
                  <p className="text-sm text-[#141413] tabular-nums">
                    ${(firstVariant?.price ?? 0).toFixed(2)}
                  </p>
                  <p className="pt-0.5 text-xs text-[#6E6D68]">
                    {uniqueColors.length} colors grouped in 1 card ({product.variants.length}{' '}
                    variants)
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Variant Inspector Drawer */}
      {inspectedCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Variant Liquid Output Inspector"
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
          onClick={() => setInspectedCard(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#E5E4E0] pb-4">
              <div>
                <p className="text-xs font-medium text-[#6E6D68]">Liquid Variant Card Data</p>
                <h3 className="mt-1 text-lg font-semibold text-[#141413]">
                  {inspectedCard.displayTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedCard(null)}
                aria-label="Close inspector"
                className="rounded-md p-1.5 text-[#57534E] hover:bg-[#F3F2EF] hover:text-[#141413]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="aspect-[3/4] w-44 overflow-hidden bg-[#F3F2EF]">
                <ProductImage
                  src={inspectedCard.imageUrl}
                  alt={inspectedCard.displayTitle}
                  colorName={inspectedCard.colorValue}
                />
              </div>

              <dl className="divide-y divide-[#E5E4E0] rounded-lg border border-[#E5E4E0] text-xs">
                <div className="flex justify-between gap-4 px-3.5 py-2.5">
                  <dt className="font-mono text-[#6E6D68]">variant.title</dt>
                  <dd className="text-right font-medium text-[#141413]">
                    {inspectedCard.displayTitle}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 px-3.5 py-2.5">
                  <dt className="font-mono text-[#6E6D68]">variant.price | money</dt>
                  <dd className="font-mono font-medium text-[#141413] tabular-nums">
                    ${inspectedCard.price.toFixed(2)}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 px-3.5 py-2.5">
                  <dt className="font-mono text-[#6E6D68]">variant.url</dt>
                  <dd className="flex items-center gap-1.5 font-mono text-[11px] break-all text-[#141413]">
                    <span>{inspectedCard.variantUrl}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#6E6D68]" />
                  </dd>
                </div>
                <div className="flex flex-col gap-1 px-3.5 py-2.5">
                  <dt className="font-mono text-[#6E6D68]">variant.image (fallback: featured)</dt>
                  <dd className="font-mono text-[11px] break-all text-[#57534E]">
                    {inspectedCard.imageUrl}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 px-3.5 py-2.5">
                  <dt className="font-mono text-[#6E6D68]">Deduplicated sizes</dt>
                  <dd className="text-right text-[#141413]">
                    Selected <span className="font-mono">{inspectedCard.variant.size}</span> · Skipped{' '}
                    {inspectedCard.skippedSizeDuplicates} size variants (
                    {inspectedCard.availableSizes.slice(1).join(', ')})
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
