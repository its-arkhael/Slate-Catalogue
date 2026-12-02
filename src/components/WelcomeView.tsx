import React, { useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import type { RoutePath, SlateUser } from '../types/slate';

interface WelcomeViewProps {
  user: SlateUser | null;
  materialCount: number;
  onNavigate: (route: RoutePath) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/drafting_blueprint_hero_1796209471570.jpg';

const SlateGridMark: React.FC = () => (
  <svg
    width="40"
    height="40"
    viewBox="0 0 40 40"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect x="2" y="2" width="32" height="32" fill="#2F3640" stroke="#FBF8EF" strokeWidth="1.5" />
    <line x1="12" y1="2" x2="12" y2="34" stroke="#FBF8EF" strokeWidth="1" />
    <line x1="22" y1="2" x2="22" y2="34" stroke="#FBF8EF" strokeWidth="1" />
    <line x1="2" y1="12" x2="34" y2="12" stroke="#FBF8EF" strokeWidth="1" />
    <line x1="2" y1="22" x2="34" y2="22" stroke="#FBF8EF" strokeWidth="1" />
    {/* Right-edge scale ruler ticks */}
    <line x1="30" y1="6" x2="34" y2="6" stroke="#FFB606" strokeWidth="1.2" />
    <line x1="28" y1="10" x2="34" y2="10" stroke="#FFB606" strokeWidth="1.2" />
    <line x1="30" y1="16" x2="34" y2="16" stroke="#FFB606" strokeWidth="1.2" />
    <line x1="28" y1="20" x2="34" y2="20" stroke="#FFB606" strokeWidth="1.2" />
    <line x1="30" y1="26" x2="34" y2="26" stroke="#FFB606" strokeWidth="1.2" />
    <line x1="28" y1="30" x2="34" y2="30" stroke="#FFB606" strokeWidth="1.2" />
    {/* Isometric bottom & right thickness */}
    <polyline points="2,34 6,38 38,38 38,6 34,2" stroke="#FFB606" strokeWidth="1.5" fill="none" />
    <line x1="34" y1="34" x2="38" y2="38" stroke="#FFB606" strokeWidth="1.5" />
  </svg>
);

export const WelcomeView: React.FC<WelcomeViewProps> = ({
  user,
  materialCount,
  onNavigate,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <main className="drafting-grid-bg min-h-[calc(100vh-4rem)] border-b border-[#6c7476]/40">
      <div className="max-w-[1440px] mx-auto px-6 py-10 lg:py-14">
        {/* Main 2-column split with matched height */}
        <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
          <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-between border-b-2 lg:border-b-0 lg:border-r-2 border-[#1b1e20] dark:border-[#6c7476]">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-display uppercase tracking-widest text-[#4e3629] dark:text-[#ffb606] mb-5">
                <span>SLATE INC.</span>
                <span aria-hidden="true">·</span>
                <span>Cagayan de Oro City, Philippines</span>
              </div>

              <h1 className="font-ui text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.08] tracking-tight text-[#1b1e20] dark:text-[#fbf8ef] mb-6">
                <span className="block">Precision estimating.</span>
                <span className="inline-block bg-[#ffb606] text-[#1b1e20] px-3 py-1 mt-2 border border-[#1b1e20]">
                  Live material data.
                </span>
              </h1>

              <p className="font-serif-prose text-base text-[#2f3640] dark:text-[#f3eedc] leading-relaxed max-w-[60ch] mb-8">
                SLATE Catalogue helps civil engineers, engineering students, and builders in
                Cagayan de Oro build a mathematically rigid Bill of Quantities from live regional
                prices across local hardware depots.
              </p>
            </div>

            <div className="pt-6 border-t border-[#6c7476]/50">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/catalogue')}
                  className="font-display inline-flex items-center justify-center gap-3 px-7 py-3.5 text-sm tracking-wider uppercase bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Show Catalogue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate(user ? '/dashboard' : '/auth')}
                  className="font-display inline-flex items-center justify-center gap-3 px-7 py-3.5 text-sm tracking-wider uppercase bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border-2 border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#fbf8ef] dark:hover:text-[#1b1e20] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{user ? 'Open Dashboard' : 'Account Entry'}</span>
                </button>
              </div>

              <p className="mt-4 text-xs font-mono-tabular text-[#6c7476] dark:text-[#fbf8ef]/70">
                {materialCount} {materialCount === 1 ? 'material' : 'materials'} currently in catalogue
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#2f3640] relative min-h-[340px] lg:min-h-full overflow-hidden flex flex-col justify-between">
            <div className="relative flex-1 min-h-[260px]">
              {!imgError ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Architectural engineering drafting table with steel T-square, brass compass, and structural concrete blueprint"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover block"
                />
              ) : (
                <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 bg-[#2f3640] text-[#fbf8ef]">
                  <Compass className="w-12 h-12 text-[#ffb606] mb-4" />
                  <p className="font-display text-xl tracking-wide uppercase">
                    Structural Drafting Sheet
                  </p>
                </div>
              )}
            </div>

            <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-5 py-4 border-t-2 border-[#ffb606] flex items-center gap-4">
              <SlateGridMark />
              <div className="min-w-0">
                <div className="font-display text-sm tracking-wider uppercase text-[#ffb606]">
                  SLATE BOQ &amp; Material Registry
                </div>
                <div className="font-mono-tabular text-xs text-[#fbf8ef]/80 mt-0.5 truncate">
                  &ldquo;Precision Estimating. Live Material Data.&rdquo;
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Full-width 4-column Citrus Garden workflow strip */}
        <section
          aria-label="Workflow Architecture"
          className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]"
        >
          <div className="flex flex-col border-b-2 sm:border-b-2 lg:border-b-0 sm:border-r-2 border-[#1b1e20] dark:border-[#6c7476]">
            <div className="px-5 py-2.5 bg-[#3b5a4a] text-[#fbf8ef] font-display text-xs tracking-widest uppercase border-b border-[#1b1e20] dark:border-[#6c7476]">
              01. Browse Catalogue
            </div>
            <div className="p-5 flex-1">
              <h2 className="font-ui text-base font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-1.5">
                CDO Barangay Price Feed
              </h2>
              <p className="font-serif-prose text-xs text-[#2f3640] dark:text-[#f3eedc] leading-relaxed">
                Inspect live unit rates across Carmen, Lapasan, Bulua, Agora, Puerto, Tablon, and
                Kauswagan depots without an account.
              </p>
            </div>
          </div>

          <div className="flex flex-col border-b-2 lg:border-b-0 lg:border-r-2 border-[#1b1e20] dark:border-[#6c7476]">
            <div className="px-5 py-2.5 bg-[#005f73] text-[#fbf8ef] font-display text-xs tracking-widest uppercase border-b border-[#1b1e20] dark:border-[#6c7476]">
              02. Guided Defaults
            </div>
            <div className="p-5 flex-1">
              <h2 className="font-ui text-base font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-1.5">
                DPWH Mix &amp; CHB Takeoffs
              </h2>
              <p className="font-serif-prose text-xs text-[#2f3640] dark:text-[#f3eedc] leading-relaxed">
                Apply Class AA–C concrete ratios, 4&quot;/5&quot;/6&quot; CHB mortar &amp; plaster
                factors, and 5%–10% waste allowances.
              </p>
            </div>
          </div>

          <div className="flex flex-col border-b-2 sm:border-b-0 sm:border-r-2 border-[#1b1e20] dark:border-[#6c7476]">
            <div className="px-5 py-2.5 bg-[#0081a7] text-[#fbf8ef] font-display text-xs tracking-widest uppercase border-b border-[#1b1e20] dark:border-[#6c7476]">
              03. Calculate &amp; Save
            </div>
            <div className="p-5 flex-1">
              <h2 className="font-ui text-base font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-1.5">
                Saved BOQs Ledger
              </h2>
              <p className="font-serif-prose text-xs text-[#2f3640] dark:text-[#f3eedc] leading-relaxed">
                Build tabular Bills of Quantities in PHP (₱), persist estimates to your ledger, and
                update supplier rates anytime.
              </p>
            </div>
          </div>

          <div className="flex flex-col">
            <div className="px-5 py-2.5 bg-[#4e3629] text-[#fbf8ef] font-display text-xs tracking-widest uppercase border-b border-[#1b1e20] dark:border-[#6c7476]">
              04. Bulk Order
            </div>
            <div className="p-5 flex-1">
              <h2 className="font-ui text-base font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-1.5">
                Supplier-Grouped Checkout
              </h2>
              <p className="font-serif-prose text-xs text-[#2f3640] dark:text-[#f3eedc] leading-relaxed">
                Consolidate BOQ lines by hardware depot, confirm RA 8792 terms via Banking Proxy,
                and print 90-degree receipts.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};
