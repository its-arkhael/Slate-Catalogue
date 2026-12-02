import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building,
  CheckSquare,
  ExternalLink,
  ListChecks,
  Lock,
  PackageCheck,
  ShieldCheck,
} from 'lucide-react';
import type {
  BoqLineItem,
  MaterialItem,
  PurchaseOrder,
  RoutePath,
  SavedBoq,
  SlateUser,
} from '../types/slate';
import {
  CDO_BARANGAYS,
  formatPHP,
  groupItemsBySupplier,
  isBoqLineAvailableInMarket,
} from '../utils/dpwhCalculations';
import {
  MaterialHoverPreviewCard,
  boqLineToPreviewSubject,
  useMaterialHoverPreview,
} from './MaterialHoverPreview';

interface CheckoutViewProps {
  user: SlateUser;
  activeBoq: SavedBoq;
  materials: MaterialItem[];
  onCompleteOrder: (payload: {
    selectedItems: BoqLineItem[];
    deliveryBarangay: string;
    deliveryAddress: string;
    paymentChannel: string;
    bankProxyRef: string;
    legalAcceptedAt: string;
  }) => Promise<PurchaseOrder>;
  onNavigate: (route: RoutePath) => void;
}

type PurchaseMode = 'bulk-available' | 'manual-select';

const BANKING_PROXY_CHANNELS = [
  'LandBank Corporate ePayment Proxy',
  'BPI BizLink Commercial Proxy',
  'UnionBank Direct Settlement Proxy',
  'GCash Contractor Escrow Proxy',
];

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  user,
  activeBoq,
  materials,
  onCompleteOrder,
  onNavigate,
}) => {
  const [purchaseMode, setPurchaseMode] = useState<PurchaseMode>('bulk-available');

  const availabilityById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof isBoqLineAvailableInMarket>>();
    for (const item of activeBoq.items) {
      map.set(item.id, isBoqLineAvailableInMarket(item, materials));
    }
    return map;
  }, [activeBoq.items, materials]);

  const availableItems = useMemo(
    () => activeBoq.items.filter((item) => availabilityById.get(item.id)?.available),
    [activeBoq.items, availabilityById]
  );

  const unavailableItems = useMemo(
    () => activeBoq.items.filter((item) => !availabilityById.get(item.id)?.available),
    [activeBoq.items, availabilityById]
  );

  const [manualSelectedIds, setManualSelectedIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const item of activeBoq.items) {
      if (item.quantity > 0 && item.unitPrice > 0) {
        const status = isBoqLineAvailableInMarket(item, materials);
        if (status.available) {
          initial.add(item.id);
        }
      }
    }
    if (initial.size === 0) {
      for (const item of activeBoq.items) {
        if (item.quantity > 0 && item.unitPrice > 0) {
          initial.add(item.id);
        }
      }
    }
    return initial;
  });

  // Sync manual selection if BOQ item list changes cleanly
  useEffect(() => {
    setManualSelectedIds((prev) => {
      const validIds = new Set(activeBoq.items.map((i) => i.id));
      const next = new Set<string>();
      for (const id of prev) {
        if (validIds.has(id)) next.add(id);
      }
      if (next.size === 0 && activeBoq.items.length > 0) {
        for (const item of activeBoq.items) {
          if (item.quantity > 0 && item.unitPrice > 0 && availabilityById.get(item.id)?.available) {
            next.add(item.id);
          }
        }
      }
      return next;
    });
  }, [activeBoq.items, availabilityById]);

  const selectedItems = useMemo(() => {
    if (purchaseMode === 'bulk-available') {
      return availableItems;
    }
    return activeBoq.items.filter(
      (item) => manualSelectedIds.has(item.id) && item.quantity > 0
    );
  }, [purchaseMode, availableItems, activeBoq.items, manualSelectedIds]);

  const groups = useMemo(() => groupItemsBySupplier(selectedItems), [selectedItems]);
  const allGroups = useMemo(() => groupItemsBySupplier(activeBoq.items), [activeBoq.items]);
  const displayGroups = purchaseMode === 'manual-select' ? allGroups : groups;

  const materialsSubtotal = useMemo(
    () => Number(groups.reduce((sum, g) => sum + g.subtotal, 0).toFixed(2)),
    [groups]
  );

  const [deliveryBarangay, setDeliveryBarangay] = useState(
    activeBoq.locationBarangay || user.barangay || 'Carmen'
  );
  const [deliveryAddress, setDeliveryAddress] = useState(
    `Project Site: ${activeBoq.projectTitle}, Brgy. ${
      activeBoq.locationBarangay || 'Carmen'
    }, Cagayan de Oro City`
  );
  const [paymentChannel, setPaymentChannel] = useState(BANKING_PROXY_CHANNELS[0]);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [showProxyModal, setShowProxyModal] = useState(false);
  const [proxyRef] = useState(() => `CDO-BNK-${Date.now().toString().slice(-7)}`);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    previewSubject,
    previewAnchor,
    handleHoverStart,
    handleHoverMove,
    handleHoverEnd,
  } = useMaterialHoverPreview(1700);

  const toggleManualItem = (lineId: string) => {
    setManualSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(lineId)) {
        next.delete(lineId);
      } else {
        next.add(lineId);
      }
      return next;
    });
  };

  const handleSelectAllManual = () => {
    setManualSelectedIds(
      new Set(activeBoq.items.filter((i) => i.quantity > 0).map((i) => i.id))
    );
  };

  const handleSelectAvailableManual = () => {
    setManualSelectedIds(new Set(availableItems.map((i) => i.id)));
  };

  const handleClearManual = () => {
    setManualSelectedIds(new Set());
  };

  const handleOpenProxy = (e: React.FormEvent) => {
    e.preventDefault();
    if (groups.length === 0 || selectedItems.length === 0) {
      setError(
        purchaseMode === 'bulk-available'
          ? 'No market-available items found in this BOQ. Switch to Manual Selection or return to Calculator.'
          : 'Select at least one material line item to purchase.'
      );
      return;
    }
    if (!deliveryAddress.trim()) {
      setError('Please enter a CDO delivery street or site address.');
      return;
    }
    if (!legalAccepted) {
      setError('You must accept the Philippine Procurement & Rate Lock Terms to continue.');
      return;
    }
    setError(null);
    setShowProxyModal(true);
  };

  const handleConfirmProxyPayment = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await onCompleteOrder({
        selectedItems,
        deliveryBarangay,
        deliveryAddress: deliveryAddress.trim(),
        paymentChannel,
        bankProxyRef: proxyRef,
        legalAcceptedAt: new Date().toISOString(),
      });
    } catch (err) {
      setShowProxyModal(false);
      setError(err instanceof Error ? err.message : 'Unable to complete bulk order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="drafting-grid-bg min-h-[calc(100vh-4rem)] py-8 px-6">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top Bar */}
        <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
              Material Procurement · {activeBoq.referenceCode}
            </div>
            <h1 className="font-display text-3xl font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
              Supplier-Grouped Checkout &amp; Legal Verification
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/calculator')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] transition-colors duration-150 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Calculator</span>
          </button>
        </div>

        {/* 2 Purchase Mode Options */}
        <section
          aria-label="Purchase Mode Selection"
          className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] p-5 space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#1b1e20] dark:text-[#fbf8ef]">
                Choose Procurement Method
              </h2>
              <p className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 mt-0.5">
                Regardless of which purchase option you choose, all items stay preserved in your
                Saved BOQ ledger after checkout.
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-[#005f73] dark:text-[#ffb606] bg-[#f3eedc] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] px-3 py-1.5 whitespace-nowrap self-start md:self-center">
              {selectedItems.length} of {activeBoq.items.length} Line(s) Selected for Purchase
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                setPurchaseMode('bulk-available');
                setError(null);
              }}
              className={`p-4 text-left border-2 transition-colors duration-150 cursor-pointer flex items-start gap-3 ${
                purchaseMode === 'bulk-available'
                  ? 'border-[#005f73] dark:border-[#ffb606] bg-[#005f73]/10 dark:bg-[#0081a7]/20'
                  : 'border-[#6c7476]/60 bg-[#f3eedc]/60 dark:bg-[#2f3640]/60 hover:border-[#1b1e20] dark:hover:border-[#fbf8ef]'
              }`}
            >
              <PackageCheck
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  purchaseMode === 'bulk-available' ? 'text-[#005f73] dark:text-[#ffb606]' : 'text-[#6c7476] dark:text-[#fbf8ef]/70'
                }`}
              />
              <div>
                <div className="font-display text-sm font-bold uppercase tracking-wider text-[#1b1e20] dark:text-[#fbf8ef]">
                  1. Bulk Purchase (Available on Market)
                </div>
                <p className="text-xs text-[#2f3640] dark:text-[#f3eedc] mt-1 leading-relaxed">
                  Automatically orders every BOQ item currently listed and in stock in the CDO
                  market ({availableItems.length} available · {unavailableItems.length} skipped).
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setPurchaseMode('manual-select');
                setError(null);
              }}
              className={`p-4 text-left border-2 transition-colors duration-150 cursor-pointer flex items-start gap-3 ${
                purchaseMode === 'manual-select'
                  ? 'border-[#005f73] dark:border-[#ffb606] bg-[#005f73]/10 dark:bg-[#0081a7]/20'
                  : 'border-[#6c7476]/60 bg-[#f3eedc]/60 dark:bg-[#2f3640]/60 hover:border-[#1b1e20] dark:hover:border-[#fbf8ef]'
              }`}
            >
              <ListChecks
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  purchaseMode === 'manual-select' ? 'text-[#005f73] dark:text-[#ffb606]' : 'text-[#6c7476] dark:text-[#fbf8ef]/70'
                }`}
              />
              <div>
                <div className="font-display text-sm font-bold uppercase tracking-wider text-[#1b1e20] dark:text-[#fbf8ef]">
                  2. Manual Material Selection
                </div>
                <p className="text-xs text-[#2f3640] dark:text-[#f3eedc] mt-1 leading-relaxed">
                  Check or uncheck specific BOQ materials to purchase only what you need right now.
                  Unchecked items stay in your Saved BOQ.
                </p>
              </div>
            </button>
          </div>

          {purchaseMode === 'bulk-available' && unavailableItems.length > 0 && (
            <div className="border border-[#f26419] bg-[#f26419]/15 p-3.5 text-xs text-[#1b1e20] dark:text-[#fbf8ef] space-y-1.5">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#f26419]">
                <AlertTriangle className="w-4 h-4 text-[#f26419] shrink-0" />
                <span>
                  {unavailableItems.length} Item(s) Excluded (Unavailable or Unlisted in Market)
                </span>
              </div>
              <div className="text-[#2f3640] dark:text-[#f3eedc]">
                The following items were skipped from bulk dispatch and will remain safely in your
                Saved BOQ:{' '}
                <span className="font-semibold">
                  {unavailableItems
                    .map(
                      (i) =>
                        `${i.description} (${availabilityById.get(i.id)?.reason || 'Unavailable'})`
                    )
                    .join(' · ')}
                </span>
              </div>
            </div>
          )}

          {purchaseMode === 'manual-select' && activeBoq.items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#6c7476]/40">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc]">
                Toggle checkboxes on any material row below:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAvailableManual}
                  className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider bg-[#3b5a4a] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] cursor-pointer"
                >
                  Select Available ({availableItems.length})
                </button>
                <button
                  type="button"
                  onClick={handleSelectAllManual}
                  className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#f3eedc] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] cursor-pointer"
                >
                  Select All ({activeBoq.items.length})
                </button>
                <button
                  type="button"
                  onClick={handleClearManual}
                  className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#2f3640] text-[#6c7476] dark:text-[#fbf8ef]/70 border border-[#6c7476] hover:text-[#1b1e20] dark:hover:text-[#fbf8ef] hover:border-[#1b1e20] dark:hover:border-[#ffb606] cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="p-3.5 border-2 border-[#f26419] bg-[#f26419]/15 text-[#1b1e20] dark:text-[#fbf8ef] text-sm font-semibold"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Supplier-Grouped Breakdown */}
          <section className="lg:col-span-7 space-y-5">
            {displayGroups.length === 0 ? (
              <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] p-8 text-center">
                <p className="font-display text-xl font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-2">
                  {activeBoq.items.length === 0
                    ? 'No Items Queued for Purchase'
                    : 'No Market-Available Items Matched'}
                </p>
                <p className="text-sm text-[#6c7476] dark:text-[#fbf8ef]/70 mb-4">
                  {activeBoq.items.length === 0
                    ? 'Return to the BOQ Calculator to add materials before checking out.'
                    : 'Switch to Manual Material Selection above or refresh catalogue matches in the Calculator.'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/calculator')}
                  className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] cursor-pointer"
                >
                  Return to Calculator
                </button>
              </div>
            ) : (
              displayGroups.map((group, idx) => {
                const selectedGroupSubtotal = group.items
                  .filter((i) =>
                    purchaseMode === 'bulk-available' ? true : manualSelectedIds.has(i.id)
                  )
                  .reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

                return (
                  <div
                    key={`${group.supplier}-${group.barangay}`}
                    className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]"
                  >
                    <div className="px-5 py-3.5 bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] flex items-center justify-between gap-4 border-b border-[#1b1e20] dark:border-[#6c7476]">
                      <div className="flex items-center gap-2.5">
                        <Building className="w-4 h-4 text-[#0081a7] dark:text-[#ffb606]" />
                        <span className="font-display text-base font-bold">
                          Depot {String(idx + 1).padStart(2, '0')}: {group.supplier}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-xs text-[#fbf8ef]/80">
                        Brgy. {group.barangay}, CDO
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] uppercase tracking-wider border-b border-[#1b1e20] dark:border-[#6c7476]">
                            {purchaseMode === 'manual-select' && (
                              <th className="py-2.5 px-3 font-semibold border-r border-[#6c7476]/40 text-center w-10">
                                Buy
                              </th>
                            )}
                            <th className="py-2.5 px-4 font-semibold border-r border-[#6c7476]/40">
                              Item
                            </th>
                            <th className="py-2.5 px-4 font-semibold border-r border-[#6c7476]/40 text-right">
                              Qty
                            </th>
                            <th className="py-2.5 px-4 font-semibold border-r border-[#6c7476]/40">
                              Unit
                            </th>
                            <th className="py-2.5 px-4 font-semibold border-r border-[#6c7476]/40 text-right">
                              Rate (₱)
                            </th>
                            <th className="py-2.5 px-4 font-semibold text-right">Subtotal (₱)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#6c7476]/40">
                          {group.items.map((item) => {
                            const status = availabilityById.get(item.id);
                            const isChecked =
                              purchaseMode === 'bulk-available' || manualSelectedIds.has(item.id);
                            return (
                              <tr
                                key={item.id}
                                onMouseEnter={(e) =>
                                  handleHoverStart(boqLineToPreviewSubject(item, materials), e)
                                }
                                onMouseMove={handleHoverMove}
                                onMouseLeave={handleHoverEnd}
                                className={`transition-colors duration-100 ${
                                  !isChecked
                                    ? 'opacity-55 bg-[#f3eedc]/40 dark:bg-[#2f3640]/30'
                                    : item.catalogMissing
                                    ? 'bg-[#f26419]/15 hover:bg-[#f26419]/25'
                                    : 'hover:bg-[#f3eedc]/60 dark:hover:bg-[#2f3640]'
                                }`}
                              >
                                {purchaseMode === 'manual-select' && (
                                  <td className="py-2.5 px-3 border-r border-[#6c7476]/30 text-center">
                                    <input
                                      type="checkbox"
                                      aria-label={`Select ${item.description} for purchase`}
                                      checked={isChecked}
                                      onChange={() => toggleManualItem(item.id)}
                                      className="w-4 h-4 accent-[#005f73] dark:accent-[#ffb606] cursor-pointer"
                                    />
                                  </td>
                                )}
                                <td className="py-2.5 px-4 border-r border-[#6c7476]/30">
                                  <div className="font-semibold text-[#1b1e20] dark:text-[#fbf8ef]">
                                    {item.description}
                                  </div>
                                  <div className="font-mono-tabular text-[11px] text-[#6c7476] dark:text-[#fbf8ef]/70 flex flex-wrap items-center gap-2">
                                    <span>{item.dpwhItemNo}</span>
                                    {status && !status.available && (
                                      <span className="text-[#f26419] font-semibold">
                                        · {status.reason}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono-tabular text-[#1b1e20] dark:text-[#fbf8ef] border-r border-[#6c7476]/30">
                                  {item.quantity}
                                </td>
                                <td className="py-2.5 px-4 font-mono-tabular text-[#1b1e20] dark:text-[#fbf8ef] border-r border-[#6c7476]/30">
                                  {item.unit}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono-tabular text-[#1b1e20] dark:text-[#fbf8ef] border-r border-[#6c7476]/30">
                                  {formatPHP(item.unitPrice)}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-[#1b1e20] dark:text-[#fbf8ef]">
                                  {formatPHP(item.quantity * item.unitPrice)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="px-5 py-3 bg-[#f3eedc] dark:bg-[#2f3640] border-t border-[#1b1e20] dark:border-[#6c7476] flex items-center justify-between font-mono-tabular text-xs">
                      <span className="uppercase font-semibold text-[#2f3640] dark:text-[#f3eedc]">
                        Supplier Dispatch Subtotal
                      </span>
                      <span className="text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                        {formatPHP(selectedGroupSubtotal)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {/* RIGHT: Legal Terms & Banking Proxy Handoff */}
          <form
            onSubmit={handleOpenProxy}
            className="lg:col-span-5 border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]"
          >
            <div className="px-6 py-4 bg-[#2f3640] text-[#fbf8ef] border-b border-[#1b1e20] dark:border-[#6c7476]">
              <h2 className="font-display text-lg font-bold uppercase tracking-wider">
                Delivery, Legal &amp; Settlement
              </h2>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5">
                  Delivery Barangay (Cagayan de Oro City)
                </label>
                <select
                  value={deliveryBarangay}
                  onChange={(e) => setDeliveryBarangay(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                >
                  {CDO_BARANGAYS.filter((b) => b !== 'All Barangays').map((b) => (
                    <option key={b} value={b}>
                      Brgy. {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5">
                  Site Drop-Off Address &amp; Receiving Contact
                </label>
                <textarea
                  rows={2}
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5">
                  External Banking Proxy Channel
                </label>
                <select
                  value={paymentChannel}
                  onChange={(e) => setPaymentChannel(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                >
                  {BANKING_PROXY_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>

              {/* Order Total */}
              <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-4 space-y-2 font-mono-tabular">
                <div className="flex items-center justify-between text-xs text-[#2f3640] dark:text-[#f3eedc]">
                  <span>Procurement Mode</span>
                  <span className="font-semibold">
                    {purchaseMode === 'bulk-available' ? 'Bulk (Available)' : 'Manual Selection'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#2f3640] dark:text-[#f3eedc]">
                  <span>Grouped Supplier Depots</span>
                  <span>{groups.length}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#2f3640] dark:text-[#f3eedc]">
                  <span>Selected Line Items</span>
                  <span>{selectedItems.length}</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#1b1e20] dark:border-[#6c7476] text-base font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                  <span>SETTLEMENT TOTAL</span>
                  <span className="text-[#005f73] dark:text-[#ffb606]">{formatPHP(materialsSubtotal)}</span>
                </div>
              </div>

              <div className="border border-[#3b5a4a] bg-[#3b5a4a]/10 dark:bg-[#3b5a4a]/30 px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#1b1e20] dark:text-[#fbf8ef]">
                <CheckSquare className="w-4 h-4 text-[#3b5a4a] dark:text-[#ffb606] shrink-0" />
                <span>
                  Your full Bill of Quantities ({activeBoq.items.length} line items) stays saved in
                  your BOQ Ledger after checkout.
                </span>
              </div>

              {/* Legal Terms Box */}
              <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1b1e20] dark:text-[#fbf8ef]">
                  <ShieldCheck className="w-4 h-4 text-[#005f73] dark:text-[#ffb606]" />
                  <span>Legal &amp; Procurement Terms</span>
                </div>
                <p className="font-serif-prose text-xs text-[#2f3640] dark:text-[#f3eedc] leading-relaxed">
                  Pursuant to the Philippine Electronic Commerce Act (RA 8792), unit prices are
                  locked at the time of Banking Proxy settlement for 48 hours across the listed
                  Cagayan de Oro hardware depots. Bulk haulage scheduling is coordinated per
                  barangay dispatch manifest.
                </p>
                <label className="flex items-start gap-2.5 text-xs text-[#1b1e20] dark:text-[#fbf8ef] font-medium cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={legalAccepted}
                    onChange={(e) => setLegalAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#005f73] dark:accent-[#ffb606] cursor-pointer"
                  />
                  <span>
                    I verify the selected Bill of Quantities quantities above and agree to the
                    SLATE CDO Supplier Procurement &amp; Banking Proxy Terms.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={groups.length === 0 || !legalAccepted}
                className="w-full py-3.5 px-6 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] disabled:opacity-40 transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Banking Proxy</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Orthogonal Banking Proxy Handoff Modal */}
      {showProxyModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="proxy-modal-title"
          className="fixed inset-0 z-50 bg-[#1b1e20]/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
            <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-6 py-4 flex items-center justify-between border-b border-[#1b1e20] dark:border-[#6c7476]">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#0081a7] dark:text-[#ffb606]" />
                <h2 id="proxy-modal-title" className="font-display text-lg font-bold uppercase">
                  External Banking Proxy Handoff
                </h2>
              </div>
              <span className="font-mono-tabular text-xs text-[#fbf8ef]/70">{proxyRef}</span>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-[#2f3640] dark:text-[#f3eedc]">
                You are authorizing a procurement settlement through{' '}
                <strong>{paymentChannel}</strong> for{' '}
                <strong>{activeBoq.projectTitle}</strong> ({selectedItems.length} material line
                {selectedItems.length === 1 ? '' : 's'}).
              </p>

              <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-4 space-y-2 font-mono-tabular text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6c7476] dark:text-[#fbf8ef]/70">Proxy Reference</span>
                  <span className="font-bold text-[#1b1e20] dark:text-[#fbf8ef]">{proxyRef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6c7476] dark:text-[#fbf8ef]/70">Account Holder</span>
                  <span className="text-[#1b1e20] dark:text-[#fbf8ef]">{user.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6c7476] dark:text-[#fbf8ef]/70">Supplier Depots</span>
                  <span className="text-[#1b1e20] dark:text-[#fbf8ef]">{groups.length} CDO Hardware Yards</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#1b1e20] dark:border-[#6c7476] text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                  <span>TOTAL DEBIT (PHP)</span>
                  <span className="text-[#005f73] dark:text-[#ffb606]">{formatPHP(materialsSubtotal)}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setShowProxyModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#f3eedc] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmProxyPayment}
                  className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#3b5a4a] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Processing...' : 'Authorize & Issue Receipt'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Uniform 1.7-Second Row Hover 480px Photo Preview Card */}
      <MaterialHoverPreviewCard subject={previewSubject} anchor={previewAnchor} />
    </main>
  );
};
