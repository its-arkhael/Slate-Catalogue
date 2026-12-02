import React from 'react';
import {
  Calculator,
  FileSpreadsheet,
  Receipt,
  Trash2,
  Upload,
  ArrowRight,
  FolderOpen,
} from 'lucide-react';
import type { PurchaseOrder, RoutePath, SavedBoq, SlateUser } from '../types/slate';
import { formatDateCDO, formatPHP } from '../utils/dpwhCalculations';
import { ConfirmDialog } from './ConfirmDialog';

interface DashboardViewProps {
  user: SlateUser;
  savedBoqs: SavedBoq[];
  orders: PurchaseOrder[];
  onStartNewBoq: () => void;
  onOpenBoq: (boq: SavedBoq) => void;
  onDeleteBoq: (boqId: string) => void;
  onViewOrderReceipt: (order: PurchaseOrder) => void;
  onNavigate: (route: RoutePath) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  savedBoqs,
  orders,
  onStartNewBoq,
  onOpenBoq,
  onDeleteBoq,
  onViewOrderReceipt,
  onNavigate,
}) => {
  const [workspaceMode, setWorkspaceMode] = React.useState<'Estimator' | 'Uploader'>(
    'Estimator'
  );
  const [pendingDeleteBoq, setPendingDeleteBoq] = React.useState<SavedBoq | null>(null);
  const [isDeletingBoq, setIsDeletingBoq] = React.useState(false);
  const totalLedgerValue = savedBoqs.reduce((sum, b) => sum + b.grandTotal, 0);
  const totalPurchasedValue = orders.reduce((sum, o) => sum + o.grandTotal, 0);

  const showEstimator = workspaceMode === 'Estimator';
  const showUploader = workspaceMode === 'Uploader';

  return (
    <main className="drafting-grid-bg min-h-[calc(100vh-4rem)] py-8 px-6">
      <div className="max-w-[1440px] mx-auto space-y-8">
        {/* Identity & Estimator / Uploader Dashboard Controls */}
        <section className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] p-6 lg:p-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70 mb-2">
                <span>{workspaceMode} Dashboard</span>
                <span aria-hidden="true">·</span>
                <span>Brgy. {user.barangay}, Cagayan de Oro</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                {user.fullName}
              </h1>
              <p className="text-sm text-[#2f3640] dark:text-[#f3eedc] mt-1">
                {user.organization} · {user.username}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {showUploader && (
                <button
                  type="button"
                  onClick={() => onNavigate('/uploader')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold uppercase tracking-wider bg-[#3b5a4a] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#005f73] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload/Update Price</span>
                </button>
              )}

              {showEstimator && (
                <button
                  type="button"
                  onClick={onStartNewBoq}
                  className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Calculator className="w-4 h-4" />
                  <span>Start Calculating</span>
                </button>
              )}
            </div>
          </div>

          {/* In-Dashboard Role Mode Switcher */}
          <div className="pt-4 border-t border-[#6c7476]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc]">
              Active Dashboard Mode
            </span>
            <div className="inline-flex border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640]">
              {(['Estimator', 'Uploader'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setWorkspaceMode(mode)}
                  className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-r last:border-r-0 border-[#1b1e20] dark:border-[#6c7476] transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                    workspaceMode === mode
                      ? 'bg-[#1b1e20] text-[#fbf8ef] dark:bg-[#ffb606] dark:text-[#1b1e20]'
                      : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Uploader Console Widget (visible in Both or Uploader mode) */}
        {showUploader && (
          <section className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#2f3640] text-[#fbf8ef] p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#ffb606] mb-1">
                Uploader Console · Live CDO Hardware Feed
              </div>
              <h2 className="font-display text-xl font-bold">
                Cagayan de Oro Supplier Rate Editor
              </h2>
              <p className="font-serif-prose text-xs text-[#fbf8ef]/85 mt-1">
                Update regional hardware unit prices, stock status, and timestamps on the live
                SLATE Catalogue feed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/uploader')}
              className="font-display inline-flex items-center gap-2 px-5 py-3 text-xs tracking-wider uppercase bg-[#ffb606] text-[#1b1e20] border border-[#1b1e20] hover:bg-[#fbf8ef] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Upload/Update Price</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        )}

        {/* Estimator Metrics, Saved BOQs Ledger & Order History */}
        {showEstimator && (
        <>
        <section
          aria-label="Account Ledger Metrics"
          className="grid grid-cols-1 sm:grid-cols-3 border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]"
        >
          <div className="p-5 border-b sm:border-b-0 sm:border-r border-[#1b1e20] dark:border-[#6c7476]">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70">
              Saved BOQ Projects
            </div>
            <div className="font-mono-tabular text-2xl font-bold text-[#1b1e20] dark:text-[#fbf8ef] mt-1">
              {savedBoqs.length}
            </div>
          </div>
          <div className="p-5 border-b sm:border-b-0 sm:border-r border-[#1b1e20] dark:border-[#6c7476]">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70">
              Total Estimated Portfolio
            </div>
            <div className="font-mono-tabular text-2xl font-bold text-[#005f73] dark:text-[#ffb606] mt-1">
              {formatPHP(totalLedgerValue)}
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70">
              Confirmed Bulk Orders
            </div>
            <div className="font-mono-tabular text-2xl font-bold text-[#3b5a4a] dark:text-[#0081a7] mt-1">
              {orders.length} · {formatPHP(totalPurchasedValue)}
            </div>
          </div>
        </section>

        {/* Saved BOQs Ledger Table */}
        <section className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
          <div className="px-6 py-4 bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] border-b border-[#1b1e20] dark:border-[#6c7476] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="w-4 h-4 text-[#0081a7] dark:text-[#ffb606]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-wide">
                Saved BOQs Ledger
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-[#fbf8ef]/70">
              Click any project row to reopen in Calculator
            </span>
          </div>

          {savedBoqs.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-display text-xl font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-2">
                No saved Bills of Quantities yet
              </p>
              <p className="text-sm text-[#6c7476] dark:text-[#fbf8ef]/70 mb-6">
                Launch the BOQ Calculator to compute DPWH concrete mixes, CHB walls, and material
                line items.
              </p>
              <button
                type="button"
                onClick={onStartNewBoq}
                className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] transition-colors duration-150 cursor-pointer"
              >
                Start Calculating
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] text-xs uppercase tracking-wider border-b border-[#1b1e20] dark:border-[#6c7476]">
                    <th className="py-3 px-4 font-semibold border-r border-[#6c7476]/40">
                      Reference
                    </th>
                    <th className="py-3 px-4 font-semibold border-r border-[#6c7476]/40">
                      Project Title &amp; Client
                    </th>
                    <th className="py-3 px-4 font-semibold border-r border-[#6c7476]/40">
                      Barangay
                    </th>
                    <th className="py-3 px-4 font-semibold border-r border-[#6c7476]/40 text-right">
                      Items
                    </th>
                    <th className="py-3 px-4 font-semibold border-r border-[#6c7476]/40 text-right">
                      Grand Total (PHP)
                    </th>
                    <th className="py-3 px-4 font-semibold border-r border-[#6c7476]/40">
                      Last Saved
                    </th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#6c7476]/40 text-sm">
                  {savedBoqs.map((boq) => (
                    <tr
                      key={boq.id}
                      onClick={() => onOpenBoq(boq)}
                      className="hover:bg-[#f3eedc] dark:hover:bg-[#2f3640] transition-colors duration-100 cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-[#005f73] dark:text-[#ffb606] border-r border-[#6c7476]/30 whitespace-nowrap">
                        {boq.referenceCode}
                      </td>
                      <td className="py-3 px-4 border-r border-[#6c7476]/30">
                        <div className="font-semibold text-[#1b1e20] dark:text-[#fbf8ef]">{boq.projectTitle}</div>
                        <div className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 mt-0.5">
                          {boq.clientName} · Class {boq.concreteClass}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#2f3640] dark:text-[#f3eedc] border-r border-[#6c7476]/30 whitespace-nowrap">
                        Brgy. {boq.locationBarangay}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-right border-r border-[#6c7476]/30">
                        {boq.items.length}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular font-bold text-[#1b1e20] dark:text-[#fbf8ef] text-right border-r border-[#6c7476]/30 whitespace-nowrap">
                        {formatPHP(boq.grandTotal)}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 border-r border-[#6c7476]/30 whitespace-nowrap">
                        {formatDateCDO(boq.updatedAt)}
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenBoq(boq)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] transition-colors duration-150 cursor-pointer"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>Reopen</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${boq.projectTitle}`}
                            onClick={() => setPendingDeleteBoq(boq)}
                            className="inline-flex items-center justify-center p-1.5 text-[#4e3629] dark:text-[#ffb606] bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#6c7476] hover:border-[#1b1e20] hover:bg-[#f26419] hover:text-[#1b1e20] transition-colors duration-150 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Order & Purchase History List */}
        <section className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
          <div className="px-6 py-4 bg-[#2f3640] text-[#fbf8ef] border-b border-[#1b1e20] dark:border-[#6c7476] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Receipt className="w-4 h-4 text-[#fbf8ef]" />
              <h2 className="font-display text-lg font-bold uppercase tracking-wide">
                Order &amp; Bulk Purchase History
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-[#fbf8ef]/70">
              {orders.length} transaction(s)
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6c7476] dark:text-[#fbf8ef]/70">
              No bulk hardware orders dispatched yet. Use &ldquo;Purchase Bulk&rdquo; inside the BOQ
              Calculator to group suppliers and generate an official receipt.
            </div>
          ) : (
            <div className="divide-y divide-[#6c7476]/40">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-[#f3eedc] dark:hover:bg-[#2f3640] transition-colors duration-100"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#005f73] dark:text-[#ffb606] font-semibold">
                      <span>{order.receiptNo}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#3b5a4a] dark:text-[#0081a7] uppercase">{order.status}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#6c7476] dark:text-[#fbf8ef]/70">{formatDateCDO(order.createdAt)}</span>
                    </div>
                    <div className="font-semibold text-[#1b1e20] dark:text-[#fbf8ef] mt-1">{order.projectTitle}</div>
                    <div className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 mt-0.5">
                      {order.groups.length} supplier depot(s) · Delivery: Brgy.{' '}
                      {order.deliveryBarangay} · Proxy Ref: {order.bankProxyRef}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-xs uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70">
                        Paid Total
                      </div>
                      <div className="font-mono-tabular text-lg font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                        {formatPHP(order.grandTotal)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewOrderReceipt(order)}
                      className="px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#1b1e20] hover:text-[#fbf8ef] dark:hover:bg-[#fbf8ef] dark:hover:text-[#1b1e20] transition-colors duration-150 whitespace-nowrap cursor-pointer"
                    >
                      View Receipt
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        </>
        )}
      </div>

      <ConfirmDialog
        mode="double"
        variant="danger"
        open={Boolean(pendingDeleteBoq)}
        isBusy={isDeletingBoq}
        subjectLabel={
          pendingDeleteBoq
            ? `${pendingDeleteBoq.referenceCode} · ${pendingDeleteBoq.projectTitle}`
            : ''
        }
        firstTitle="Delete Saved BOQ?"
        firstMessage="Are you sure you want to delete this saved Bill of Quantities from your ledger?"
        firstConfirmLabel="Yes, Delete"
        secondTitle="Confirm Permanent Deletion"
        secondMessage="This BOQ record and all of its line items will be permanently removed from SQLite. Proceed?"
        secondConfirmLabel="Confirm Delete"
        onCancel={() => setPendingDeleteBoq(null)}
        onConfirm={async () => {
          if (!pendingDeleteBoq) return;
          setIsDeletingBoq(true);
          try {
            await onDeleteBoq(pendingDeleteBoq.id);
            setPendingDeleteBoq(null);
          } finally {
            setIsDeletingBoq(false);
          }
        }}
      />
    </main>
  );
};
