import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  ArrowRight,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Check,
  Table2,
  Images,
  HardDrive,
} from 'lucide-react';
import {
  MaterialHoverPreviewCard,
  toMaterialPreviewSubject,
  useMaterialHoverPreview,
} from './MaterialHoverPreview';
import type {
  MaterialCategory,
  MaterialItem,
  RoutePath,
  SlateUser,
} from '../types/slate';
import {
  CDO_BARANGAYS,
  MATERIAL_CATEGORIES,
  formatDateCDO,
  formatPHP,
} from '../utils/dpwhCalculations';
import { queryMaterials } from '../services/dataService';

interface CatalogueViewProps {
  materials: MaterialItem[];
  user: SlateUser | null;
  onNavigate: (route: RoutePath) => void;
}

export const CatalogueView: React.FC<CatalogueViewProps> = ({
  materials,
  user,
  onNavigate,
}) => {
  const [lookupMode, setLookupMode] = useState<'table' | 'album'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<MaterialCategory[]>([]);
  const [selectedBarangay, setSelectedBarangay] = useState<string>('All Barangays');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<20 | 50>(20);

  const [pagedItems, setPagedItems] = useState<MaterialItem[]>(() =>
    materials.slice(0, 20)
  );
  const [totalCount, setTotalCount] = useState<number>(materials.length);
  const [filteredCount, setFilteredCount] = useState<number>(materials.length);
  const [totalPages, setTotalPages] = useState<number>(
    Math.max(1, Math.ceil(materials.length / 20))
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Uniform 1.7-second row hover 480px photo preview state
  const {
    previewSubject,
    previewAnchor,
    handleHoverStart,
    handleHoverMove,
    handleHoverEnd,
  } = useMaterialHoverPreview(1700);

  // Scroll threshold for conversion footnote (10th row scrolled or reached bottom)
  const tenthRowRef = useRef<HTMLTableRowElement | null>(null);
  const tableBottomRef = useRef<HTMLDivElement | null>(null);
  const [showConversionBar, setShowConversionBar] = useState<boolean>(false);

  // Debounce free-text search to keep large SQL queries snappy
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (lookupMode !== 'table') {
      handleHoverEnd();
    }
  }, [lookupMode, handleHoverEnd]);

  // Fetch indexed paginated slice from SQL backend
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    queryMaterials({
      search: debouncedSearch,
      categories: selectedCategories,
      barangay: selectedBarangay,
      page,
      limit: pageSize,
    })
      .then((res) => {
        if (cancelled) return;
        setPagedItems(res.items);
        setTotalCount(res.total);
        setFilteredCount(res.filteredTotal);
        setTotalPages(res.totalPages);
        if (res.page !== page) {
          setPage(res.page);
        }
      })
      .catch((err) => {
        console.error('Failed to load paginated catalogue:', err);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, selectedCategories, selectedBarangay, page, pageSize, materials]);

  // Evaluate scroll trigger for bottom conversion bar (scrolled 10 rows or reached bottom)
  useEffect(() => {
    const evaluateVisibility = () => {
      const viewportBottom = window.innerHeight;
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;

      const atBottom =
        scrollTop + viewportBottom >= docHeight - 40 ||
        (tableBottomRef.current !== null &&
          tableBottomRef.current.getBoundingClientRect().bottom <= viewportBottom + 16);

      const scrolledTenRows =
        tenthRowRef.current !== null &&
        scrollTop > 40 &&
        tenthRowRef.current.getBoundingClientRect().bottom <= viewportBottom;

      setShowConversionBar(Boolean(atBottom || scrolledTenRows));
    };

    const raf = window.requestAnimationFrame(evaluateVisibility);
    window.addEventListener('scroll', evaluateVisibility, { passive: true });
    window.addEventListener('resize', evaluateVisibility);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', evaluateVisibility);
      window.removeEventListener('resize', evaluateVisibility);
    };
  }, [pagedItems, lookupMode, isLoading]);

  const handleRowMouseEnter = (
    item: MaterialItem,
    e: React.MouseEvent<HTMLTableRowElement>
  ) => {
    handleHoverStart(toMaterialPreviewSubject(item), e);
  };

  const handleRowMouseMove = (e: React.MouseEvent<HTMLTableRowElement>) => {
    handleHoverMove(e);
  };

  const handleRowMouseLeave = () => {
    handleHoverEnd();
  };

  const toggleCategory = (category: string) => {
    setPage(1);
    if (category === 'All Categories') {
      setSelectedCategories([]);
      return;
    }
    const typed = category as MaterialCategory;
    setSelectedCategories((prev) =>
      prev.includes(typed) ? prev.filter((c) => c !== typed) : [...prev, typed]
    );
  };

  const resetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedCategories([]);
    setSelectedBarangay('All Barangays');
    setPage(1);
  };

  const startIndex = filteredCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex = Math.min(filteredCount, page * pageSize);

  return (
    <div className="drafting-grid-bg min-h-[calc(100vh-4rem)] flex flex-col justify-between">
      <main className="max-w-[1440px] w-full mx-auto px-6 py-8 pb-24">
        {/* Page Title & Lookup Mode Toggle */}
        <div className="border-b border-[#1b1e20] dark:border-[#6c7476] pb-6 mb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70 mb-2">
              <span>Public Reference Feed</span>
              <span aria-hidden="true">·</span>
              <span>Read-Only Index</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
              Construction Material Price Catalogue
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Dual Lookup Mode Toggle */}
            <div
              role="tablist"
              aria-label="Catalogue Lookup Mode"
              className="inline-flex border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={lookupMode === 'table'}
                onClick={() => setLookupMode('table')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider border-r border-[#1b1e20] dark:border-[#6c7476] cursor-pointer transition-colors duration-150 ${
                  lookupMode === 'table'
                    ? 'bg-[#1b1e20] text-[#fbf8ef] dark:bg-[#ffb606] dark:text-[#1b1e20]'
                    : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Tabular Lookup</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={lookupMode === 'album'}
                onClick={() => setLookupMode('album')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors duration-150 ${
                  lookupMode === 'album'
                    ? 'bg-[#1b1e20] text-[#fbf8ef] dark:bg-[#ffb606] dark:text-[#1b1e20]'
                    : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
                }`}
              >
                <Images className="w-3.5 h-3.5" />
                <span>Album Search</span>
              </button>
            </div>

            <div className="font-mono-tabular text-xs font-semibold text-[#2f3640] dark:text-[#f3eedc] border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] px-4 py-2.5">
              {filteredCount} of {totalCount}
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <section
          aria-label="Catalogue Filters"
          className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-4 mb-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-8 relative">
              <label
                htmlFor="catalogue-search"
                className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
              >
                Search Material, Code, Category Tag, or Supplier
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#6c7476] dark:text-[#fbf8ef]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="catalogue-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Portland Cement, 12mm Rebar, Waterproofing, Oro Builders..."
                  className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] placeholder:text-[#6c7476] dark:placeholder:text-[#fbf8ef]/60"
                />
              </div>
            </div>

            <div className="md:col-span-4 flex items-end gap-2">
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="barangay-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
                >
                  Barangay Depot
                </label>
                <select
                  id="barangay-select"
                  value={selectedBarangay}
                  onChange={(e) => {
                    setSelectedBarangay(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                >
                  {CDO_BARANGAYS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={resetFilters}
                aria-label="Reset filters"
                title="Reset filters"
                className="h-[42px] w-[42px] shrink-0 inline-flex items-center justify-center bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] transition-colors duration-150 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stacking Multi-Select Category Filter Buttons */}
          <div className="pt-2 border-t border-[#6c7476]/40 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70">
              <span>
                Stackable Category Filters ({selectedCategories.length === 0 ? 'All Active' : `${selectedCategories.length} Selected`})
              </span>
              {selectedCategories.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategories([]);
                    setPage(1);
                  }}
                  className="text-[#005f73] dark:text-[#ffb606] hover:underline font-semibold cursor-pointer"
                >
                  Clear Stack
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {MATERIAL_CATEGORIES.map((category) => {
                const isAll = category === 'All Categories';
                const active = isAll
                  ? selectedCategories.length === 0
                  : selectedCategories.includes(category as MaterialCategory);

                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCategory(category)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? isAll
                          ? 'bg-[#1b1e20] text-[#fbf8ef] border-[#1b1e20] dark:bg-[#ffb606] dark:text-[#1b1e20] dark:border-[#ffb606]'
                          : 'bg-[#005f73] text-[#fbf8ef] border-[#1b1e20] dark:border-[#0081a7]'
                        : 'bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#2f3640] dark:text-[#f3eedc] border-[#6c7476] hover:border-[#1b1e20] hover:text-[#1b1e20] dark:hover:border-[#ffb606] dark:hover:text-[#fbf8ef]'
                    }`}
                  >
                    {active && !isAll && <Check className="w-3 h-3 text-[#ffb606]" />}
                    <span>{category}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {lookupMode === 'album' ? (
          /* Album (Picture) Search — Blurred Unavailable Panel due to Server & Storage Constraints */
          <section
            aria-label="Album Picture Search"
            className="relative border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] min-h-[460px] overflow-hidden flex items-center justify-center p-6"
          >
            {/* Blurred Placeholder Album Grid */}
            <div
              aria-hidden="true"
              className="absolute inset-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 p-6 blur-md opacity-45 select-none pointer-events-none"
            >
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] flex flex-col justify-between p-4"
                >
                  <div className="w-full h-32 bg-[#2f3640]/30 dark:bg-[#1b1e20]/60 border border-[#6c7476]/40 flex items-center justify-center">
                    <Images className="w-8 h-8 text-[#6c7476]" />
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="h-3 w-2/3 bg-[#1b1e20]/30 dark:bg-[#fbf8ef]/30" />
                    <div className="h-3 w-1/2 bg-[#005f73]/30 dark:bg-[#0081a7]/40" />
                  </div>
                </div>
              ))}
            </div>

            {/* Crisp Unblurred Overlay Notice */}
            <div className="relative z-10 max-w-lg w-full border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] p-8 text-center">
              <div className="w-12 h-12 mx-auto mb-4 bg-[#1b1e20] dark:bg-[#2f3640] text-[#ffb606] border border-[#1b1e20] dark:border-[#6c7476] flex items-center justify-center">
                <HardDrive className="w-6 h-6" />
              </div>
              <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#f26419] font-semibold mb-2">
                Feature Unavailable · Storage Tier Limit
              </div>
              <h2 className="font-display text-2xl font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-3">
                Album (Picture) Search Coming Later
              </h2>
              <p className="font-serif-prose text-sm text-[#2f3640] dark:text-[#f3eedc] leading-relaxed mb-6">
                Visual material browsing and image attachment lookup are temporarily offline due to
                current server and SQL backend storage limits. All material specifications and live
                pricing remain searchable in Tabular Lookup.
              </p>
              <button
                type="button"
                onClick={() => setLookupMode('table')}
                className="font-display inline-flex items-center gap-2 px-6 py-3 text-xs tracking-wider uppercase bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#0081a7] transition-colors duration-150 cursor-pointer"
              >
                <Table2 className="w-4 h-4" />
                <span>Return to Tabular Lookup</span>
              </button>
            </div>
          </section>
        ) : (
          /* Read-Only Tabular Price Sheet (with hidden 3s row hover preview) */
          <section className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
            {pagedItems.length === 0 && !isLoading ? (
              <div className="p-12 text-center">
                <p className="font-display text-xl font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-2">
                  {totalCount === 0
                    ? 'Catalogue is currently empty'
                    : 'No matching materials found'}
                </p>
                <p className="text-sm text-[#6c7476] dark:text-[#fbf8ef]/70 mb-6">
                  {totalCount === 0
                    ? 'No material entries have been uploaded to the database yet.'
                    : 'Adjust your barangay filter, category stack, or search term to inspect rates.'}
                </p>
                {totalCount === 0 ? (
                  user && (
                    <button
                      type="button"
                      onClick={() => onNavigate('/uploader')}
                      className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#0081a7] transition-colors duration-150 cursor-pointer"
                    >
                      Add First Material
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#0081a7] transition-colors duration-150 cursor-pointer"
                  >
                    Show All Materials
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] text-xs uppercase tracking-wider border-b border-[#1b1e20] dark:border-[#6c7476]">
                      <th className="py-3 px-4 font-semibold border-r border-[#2f3640] dark:border-[#6c7476]">Code</th>
                      <th className="py-3 px-4 font-semibold border-r border-[#2f3640] dark:border-[#6c7476]">
                        Material &amp; DPWH Specification
                      </th>
                      <th className="py-3 px-4 font-semibold border-r border-[#2f3640] dark:border-[#6c7476]">Category</th>
                      <th className="py-3 px-4 font-semibold border-r border-[#2f3640] dark:border-[#6c7476]">
                        Supplier · Barangay
                      </th>
                      <th className="py-3 px-4 font-semibold border-r border-[#2f3640] dark:border-[#6c7476]">Unit</th>
                      <th className="py-3 px-4 font-semibold border-r border-[#2f3640] dark:border-[#6c7476] text-right">
                        Unit Rate (PHP)
                      </th>
                      <th className="py-3 px-4 font-semibold">Updated</th>
                    </tr>
                  </thead>
                  <tbody
                    className={`divide-y divide-[#6c7476]/40 text-sm transition-opacity duration-150 ${
                      isLoading ? 'opacity-60' : 'opacity-100'
                    }`}
                  >
                    {pagedItems.map((item, idx) => (
                      <tr
                        key={item.id}
                        ref={idx === 9 ? tenthRowRef : undefined}
                        onMouseEnter={(e) => handleRowMouseEnter(item, e)}
                        onMouseMove={handleRowMouseMove}
                        onMouseLeave={handleRowMouseLeave}
                        className="hover:bg-[#f3eedc] dark:hover:bg-[#2f3640] transition-colors duration-100"
                      >
                        <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-[#005f73] dark:text-[#ffb606] border-r border-[#6c7476]/30 whitespace-nowrap">
                          {item.code}
                        </td>
                        <td className="py-3 px-4 border-r border-[#6c7476]/30">
                          <div className="font-semibold text-[#1b1e20] dark:text-[#fbf8ef]">{item.name}</div>
                          <div className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 mt-0.5">{item.specification}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#2f3640] dark:text-[#f3eedc] border-r border-[#6c7476]/30 whitespace-nowrap">
                          <div className="font-semibold">{item.category}</div>
                          {item.tags && (
                            <div className="text-[11px] text-[#6c7476] dark:text-[#fbf8ef]/70 mt-0.5">
                              Tag: {item.tags}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 border-r border-[#6c7476]/30">
                          <div className="text-[#1b1e20] dark:text-[#fbf8ef] font-medium">{item.supplier}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6c7476] dark:text-[#fbf8ef]/70">
                            <span>Brgy. {item.barangay}</span>
                            <span
                              className={`status-pill inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                                item.inStock
                                  ? 'bg-[#3b5a4a] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]'
                                  : 'bg-[#f26419] text-[#fbf8ef] border border-[#4e3629]'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`w-1.5 h-1.5 status-pill ${
                                  item.inStock ? 'bg-[#ffb606]' : 'bg-[#fbf8ef]'
                                }`}
                              />
                              <span>{item.inStock ? 'Available' : 'Out of Stock'}</span>
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-xs text-[#2f3640] dark:text-[#f3eedc] border-r border-[#6c7476]/30 whitespace-nowrap">
                          {item.unit}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef] text-right border-r border-[#6c7476]/30 whitespace-nowrap">
                          {formatPHP(item.unitPrice)}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 whitespace-nowrap">
                          {formatDateCDO(item.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* SQL Pagination Footer Bar */}
            <div className="border-t border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-[#2f3640] dark:text-[#f3eedc]">
                <span>
                  Rows {startIndex}–{endIndex} of {filteredCount} (Page {page} of {totalPages})
                </span>
                <div className="inline-flex items-center border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
                  {([20, 50] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setPageSize(sz);
                        setPage(1);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-semibold border-r last:border-r-0 border-[#1b1e20] dark:border-[#6c7476] cursor-pointer ${
                        pageSize === sz
                          ? 'bg-[#1b1e20] text-[#fbf8ef] dark:bg-[#ffb606] dark:text-[#1b1e20]'
                          : 'bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#f3eedc] dark:hover:bg-[#2f3640]'
                      }`}
                    >
                      {sz} / page
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 font-mono-tabular text-xs">
                <button
                  type="button"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                <span className="px-3 py-1.5 border border-[#1b1e20] dark:border-[#6c7476] bg-[#1b1e20] dark:bg-[#ffb606] text-[#fbf8ef] dark:text-[#1b1e20] font-semibold">
                  {page} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= totalPages || isLoading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>
        )}

        <div ref={tableBottomRef} className="h-px w-full" aria-hidden="true" />
      </main>

      {/* Uniform 1.7-Second Row Hover 480px Photo Preview Card */}
      <MaterialHoverPreviewCard subject={previewSubject} anchor={previewAnchor} />

      {/* Conversion Bar — Revealed Only After Scrolling 10 Rows or Reaching Catalogue Bottom */}
      <AnimatePresence>
        {showConversionBar && (
          <motion.aside
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed bottom-0 left-0 right-0 z-20 w-full bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] border-t-2 border-[#ffb606]"
          >
            <div className="max-w-[1440px] mx-auto px-6 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="font-serif-prose text-xs sm:text-sm text-[#fbf8ef]/90">
                {user ? (
                  <span>
                    Signed in as <strong className="font-semibold text-[#ffb606]">{user.fullName}</strong> (
                    {user.roles.join(' & ')}). Launch the BOQ Calculator to apply these rates.
                  </span>
                ) : (
                  <span>
                    Need concrete mix ratios, CHB wall quantities, and a printable Bill of Quantities?
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate(user ? '/calculator' : '/auth')}
                className="font-display inline-flex items-center gap-2 px-5 py-2.5 text-xs tracking-wider uppercase bg-[#005f73] text-[#fbf8ef] border border-[#0081a7] hover:bg-[#0081a7] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{user ? 'Open BOQ Calculator' : 'Log in to Calculate'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
};
