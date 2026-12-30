export interface ShopifyVariant {
  id: string;
  productHandle: string;
  size: string;
  color: string;
  option1Name: string;
  option1Value: string;
  option2Name: string;
  option2Value: string;
  option3Name: string;
  option3Value: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  inventoryQty: number;
  variantImage: string;
  url: string;
}

export interface ShopifyProduct {
  handle: string;
  title: string;
  bodyHtml: string;
  vendor: string;
  productCategory: string;
  type: string;
  tags: string[];
  published: boolean;
  featuredImage: string;
  galleryImages: string[];
  option1Name: string;
  option2Name: string;
  option3Name: string;
  variants: ShopifyVariant[];
}

export interface ColorVariantCard {
  id: string;
  product: ShopifyProduct;
  variant: ShopifyVariant;
  colorValue: string;
  displayTitle: string;
  imageUrl: string;
  price: number;
  compareAtPrice: number | null;
  variantUrl: string;
  availableSizes: string[];
  skippedSizeDuplicates: number;
}

/**
 * RFC 4180 compliant CSV parser that properly supports multiline quoted fields
 * (such as Shopify's `Body (HTML)` column) and escaped double quotes.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    const nextChar = normalized[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (char === '\n') {
        currentRow.push(currentField);
        if (currentRow.some((cell) => cell.trim() !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim() !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function deterministicVariantId(handle: string, index: number): string {
  let hash = 442109876;
  const seed = `${handle}-${index}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 900000000;
  }
  return String(44000000000000 + hash + index);
}

export function parseShopifyProductsCsv(csvText: string): ShopifyProduct[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim());
  const colIndex = (name: string) => headers.indexOf(name);

  const idxHandle = colIndex('Handle');
  const idxTitle = colIndex('Title');
  const idxBody = colIndex('Body (HTML)');
  const idxVendor = colIndex('Vendor');
  const idxCategory = colIndex('Product Category');
  const idxType = colIndex('Type');
  const idxTags = colIndex('Tags');
  const idxPublished = colIndex('Published');
  const idxOpt1Name = colIndex('Option1 Name');
  const idxOpt1Val = colIndex('Option1 Value');
  const idxOpt2Name = colIndex('Option2 Name');
  const idxOpt2Val = colIndex('Option2 Value');
  const idxOpt3Name = colIndex('Option3 Name');
  const idxOpt3Val = colIndex('Option3 Value');
  const idxSku = colIndex('Variant SKU');
  const idxInvQty = colIndex('Variant Inventory Qty');
  const idxPrice = colIndex('Variant Price');
  const idxComparePrice = colIndex('Variant Compare At Price');
  const idxImageSrc = colIndex('Image Src');
  const idxVariantImage = colIndex('Variant Image');

  const productMap = new Map<string, ShopifyProduct>();

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const handle = (row[idxHandle] ?? '').trim();
    if (!handle) continue;

    let product = productMap.get(handle);
    if (!product) {
      const rawTags = (row[idxTags] ?? '').trim();
      product = {
        handle,
        title: (row[idxTitle] ?? '').trim() || handle,
        bodyHtml: (row[idxBody] ?? '').trim(),
        vendor: (row[idxVendor] ?? '').trim(),
        productCategory: (row[idxCategory] ?? '').trim(),
        type: (row[idxType] ?? '').trim(),
        tags: rawTags ? rawTags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        published: (row[idxPublished] ?? 'true').toLowerCase() === 'true',
        featuredImage: (row[idxImageSrc] ?? '').trim(),
        galleryImages: [],
        option1Name: (row[idxOpt1Name] ?? '').trim(),
        option2Name: (row[idxOpt2Name] ?? '').trim(),
        option3Name: (row[idxOpt3Name] ?? '').trim(),
        variants: [],
      };
      productMap.set(handle, product);
    } else {
      if (!product.title && row[idxTitle]) product.title = row[idxTitle].trim();
      if (!product.option1Name && row[idxOpt1Name]) product.option1Name = row[idxOpt1Name].trim();
      if (!product.option2Name && row[idxOpt2Name]) product.option2Name = row[idxOpt2Name].trim();
      if (!product.option3Name && row[idxOpt3Name]) product.option3Name = row[idxOpt3Name].trim();
    }

    const imageSrc = (row[idxImageSrc] ?? '').trim();
    if (imageSrc && !product.galleryImages.includes(imageSrc)) {
      product.galleryImages.push(imageSrc);
      if (!product.featuredImage) product.featuredImage = imageSrc;
    }

    const opt1Val = (row[idxOpt1Val] ?? '').trim();
    const opt2Val = (row[idxOpt2Val] ?? '').trim();
    const opt3Val = (row[idxOpt3Val] ?? '').trim();
    const rawPrice = parseFloat((row[idxPrice] ?? '').trim());
    const rawCompare = parseFloat((row[idxComparePrice] ?? '').trim());

    if (!opt1Val && !opt2Val && !opt3Val && Number.isNaN(rawPrice)) {
      continue;
    }

    const opt1Name = (row[idxOpt1Name] ?? '').trim() || product.option1Name;
    const opt2Name = (row[idxOpt2Name] ?? '').trim() || product.option2Name;
    const opt3Name = (row[idxOpt3Name] ?? '').trim() || product.option3Name;

    const findOptionValue = (target: string[]) => {
      if (target.includes(opt1Name.toLowerCase())) return opt1Val;
      if (target.includes(opt2Name.toLowerCase())) return opt2Val;
      if (target.includes(opt3Name.toLowerCase())) return opt3Val;
      return '';
    };

    const variantId = deterministicVariantId(handle, product.variants.length + 1);
    const variantImage = (row[idxVariantImage] ?? '').trim();
    const invQty = parseInt((row[idxInvQty] ?? '1').trim(), 10);

    product.variants.push({
      id: variantId,
      productHandle: handle,
      size: findOptionValue(['size']),
      color: findOptionValue(['color', 'colour']),
      option1Name: opt1Name,
      option1Value: opt1Val,
      option2Name: opt2Name,
      option2Value: opt2Val,
      option3Name: opt3Name,
      option3Value: opt3Val,
      sku: (row[idxSku] ?? '').trim(),
      price: Number.isNaN(rawPrice) ? 0 : rawPrice,
      compareAtPrice: Number.isNaN(rawCompare) ? null : rawCompare,
      inventoryQty: Number.isNaN(invQty) ? 1 : invQty,
      variantImage,
      url: `/products/${handle}?variant=${variantId}`,
    });
  }

  return Array.from(productMap.values());
}

/**
 * Mirrors the exact Liquid logic in `sections/main-collection-product-grid-variants.liquid`:
 * iterates `collection.products`, inspects `product.variants`, and emits one card per
 * unique Color option (skipping duplicate sizes like XS, S, M, L).
 */
export function buildColorVariantCards(products: ShopifyProduct[]): ColorVariantCard[] {
  const cards: ColorVariantCard[] = [];

  for (const product of products) {
    const colorGroups = new Map<string, ShopifyVariant[]>();

    for (const variant of product.variants) {
      const colorKey = variant.color.trim() || 'Default';
      const existing = colorGroups.get(colorKey) ?? [];
      existing.push(variant);
      colorGroups.set(colorKey, existing);
    }

    if (colorGroups.size === 0) continue;

    for (const [colorValue, groupVariants] of colorGroups.entries()) {
      const primaryVariant = groupVariants[0];
      const hasColor = colorValue !== 'Default';
      const availableSizes = Array.from(
        new Set(groupVariants.map((v) => v.size).filter(Boolean))
      );

      cards.push({
        id: `${product.handle}-${colorValue.toLowerCase()}`,
        product,
        variant: primaryVariant,
        colorValue,
        displayTitle: hasColor ? `${product.title} - ${colorValue}` : product.title,
        imageUrl: primaryVariant.variantImage || product.featuredImage,
        price: primaryVariant.price,
        compareAtPrice: primaryVariant.compareAtPrice,
        variantUrl: primaryVariant.url,
        availableSizes,
        skippedSizeDuplicates: Math.max(0, groupVariants.length - 1),
      });
    }
  }

  return cards;
}
