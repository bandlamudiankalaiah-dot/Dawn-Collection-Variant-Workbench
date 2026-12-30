import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import CollectionPreview from './components/CollectionPreview';
import ShopifyAdminGuide from './components/ShopifyAdminGuide';
import ThemeFilesExplorer from './components/ThemeFilesExplorer';
import { DAWN_THEME_FILES } from './data/dawnThemeFiles';
import { ShopifyProduct, parseShopifyProductsCsv } from './utils/parseShopifyCsv';

type ActiveTab = 'preview' | 'files' | 'guide';

const DEFAULT_CSV_URL = '/assets/aistudio/products_export__ctrecruiting___1__47fc5be4.csv';
const DEFAULT_CSV_NAME = 'products_export__ctrecruiting___1__47fc5be4.csv';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('preview');
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [csvSourceName, setCsvSourceName] = useState<string>(DEFAULT_CSV_NAME);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copiedBundle, setCopiedBundle] = useState<boolean>(false);

  const loadDefaultCsv = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(DEFAULT_CSV_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const csvText = await response.text();
      const parsed = parseShopifyProductsCsv(csvText);
      setProducts(parsed);
      setCsvSourceName(DEFAULT_CSV_NAME);
    } catch {
      setLoadError('Unable to load the product CSV export.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDefaultCsv();
  }, []);

  const handleCopyAllFiles = async () => {
    const bundle = DAWN_THEME_FILES.slice(0, 3)
      .map((file) => `=== ${file.path} ===\n${file.code}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(bundle);
      setCopiedBundle(true);
      setTimeout(() => setCopiedBundle(false), 1800);
    } catch {
      setActiveTab('files');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#141413]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5E4E0] bg-[#FAFAF9]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#preview"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('preview');
            }}
            className="font-serif text-lg font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
          >
            Dawn Variant Studio
          </a>

          <nav aria-label="Primary" className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'preview'
                  ? 'border-[#141413] text-[#141413]'
                  : 'border-transparent text-[#57534E] hover:text-[#141413]'
              }`}
            >
              Collection Preview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('files')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'files'
                  ? 'border-[#141413] text-[#141413]'
                  : 'border-transparent text-[#57534E] hover:text-[#141413]'
              }`}
            >
              Theme Files
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'guide'
                  ? 'border-[#141413] text-[#141413]'
                  : 'border-transparent text-[#57534E] hover:text-[#141413]'
              }`}
            >
              Shopify Admin Guide
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleCopyAllFiles}
              className="inline-flex items-center gap-2 rounded-lg bg-[#141413] px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#292524]"
            >
              {copiedBundle ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied Theme Files
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Theme Files
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">
        {activeTab === 'preview' && (
          <>
            {loading ? (
              <div className="py-24 text-center text-sm text-[#57534E]">
                Loading Shopify CSV catalog...
              </div>
            ) : loadError ? (
              <div className="rounded-xl border border-[#E5E4E0] bg-white p-8 text-center">
                <p className="text-sm font-medium text-[#A62B2B]">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void loadDefaultCsv()}
                  className="mt-4 rounded-lg bg-[#141413] px-4 py-2 text-xs font-medium text-white"
                >
                  Retry
                </button>
              </div>
            ) : (
              <CollectionPreview
                products={products}
                csvSourceName={csvSourceName}
                onCsvLoaded={(parsed, fileName) => {
                  setProducts(parsed);
                  setCsvSourceName(fileName);
                }}
                onResetCsv={() => void loadDefaultCsv()}
              />
            )}
          </>
        )}

        {activeTab === 'files' && <ThemeFilesExplorer />}

        {activeTab === 'guide' && <ShopifyAdminGuide />}
      </main>
    </div>
  );
}
