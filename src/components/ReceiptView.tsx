import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Printer, Trash2 } from 'lucide-react';
import type { MaterialItem, PurchaseOrder, RoutePath } from '../types/slate';
import { formatDateCDO, formatPHP } from '../utils/dpwhCalculations';
import { ConfirmDialog } from './ConfirmDialog';
import {
  MaterialHoverPreviewCard,
  boqLineToPreviewSubject,
  useMaterialHoverPreview,
} from './MaterialHoverPreview';

interface ReceiptViewProps {
  order: PurchaseOrder | null;
  materials: MaterialItem[];
  onDeleteOrder: (orderId: string) => Promise<void>;
  onNavigate: (route: RoutePath) => void;
}

export const ReceiptView: React.FC<ReceiptViewProps> = ({
  order,
  materials,
  onDeleteOrder,
  onNavigate,
}) => {
  const [confirmForgetOpen, setConfirmForgetOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const {
    previewSubject,
    previewAnchor,
    handleHoverStart,
    handleHoverMove,
    handleHoverEnd,
  } = useMaterialHoverPreview(1700);

  if (!order) {
    return (
      <main className="drafting-grid-bg min-h-[calc(100vh-4rem)] py-16 px-6">
        <div className="max-w-xl mx-auto border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-2">
            No Active Order Receipt Selected
          </h1>
          <p className="text-sm text-[#6c7476] dark:text-[#fbf8ef]/70 mb-6">
            Select a completed purchase from your Dashboard order history or complete a bulk
            checkout from the BOQ Calculator.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </main>
    );
  }

  const handleConfirmForget = async () => {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await onDeleteOrder(order.id);
      setConfirmForgetOpen(false);
    } catch (err) {
      setConfirmForgetOpen(false);
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete transaction.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <main className="drafting-grid-bg min-h-[calc(100vh-4rem)] py-8 px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Non-print Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#005f73] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Dashboard</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setConfirmForgetOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#f26419] border border-[#f26419] hover:bg-[#f26419] hover:text-[#1b1e20] dark:hover:text-[#1b1e20] transition-colors duration-150 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Forget Transaction</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#f3eedc] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] transition-colors duration-150 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Official Receipt</span>
            </button>
          </div>
        </div>

        {deleteError && (
          <div
            role="alert"
            className="no-print p-3.5 border-2 border-[#f26419] bg-[#f26419]/15 text-[#1b1e20] dark:text-[#fbf8ef] text-sm font-semibold"
          >
            {deleteError}
          </div>
        )}

        {/* Printable 90-Degree Order Confirmation Receipt */}
        <article className="print-full border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
          {/* Receipt Header */}
          <header className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b-2 border-[#ffb606]">
            <div>
              <div className="font-display text-2xl font-bold tracking-wider uppercase text-[#ffb606]">
                SLATE Catalogue · Official Procurement Receipt
              </div>
              <div className="text-xs font-mono-tabular text-[#fbf8ef]/80 mt-1">
                Cagayan de Oro City Construction Supply Clearinghouse (PHP ₱)
              </div>
            </div>
            <div className="sm:text-right font-mono-tabular">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase font-semibold text-[#fbf8ef] bg-[#3b5a4a] px-3 py-1 border border-[#fbf8ef]/30">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{order.status}</span>
              </div>
              <div className="text-sm font-bold mt-2">{order.receiptNo}</div>
            </div>
          </header>

          {/* Metadata Grid */}
          <section className="grid grid-cols-1 sm:grid-cols-2 border-b border-[#1b1e20] dark:border-[#6c7476] text-xs">
            <div className="p-5 border-b sm:border-b-0 sm:border-r border-[#1b1e20] dark:border-[#6c7476] space-y-1.5">
              <div className="uppercase font-semibold text-[#6c7476] dark:text-[#fbf8ef]/70 tracking-wider">
                Purchaser &amp; Project Reference
              </div>
              <div className="text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef]">{order.buyerName}</div>
              <div className="text-[#2f3640] dark:text-[#f3eedc]">{order.buyerUsername}</div>
              <div className="pt-2 text-[#1b1e20] dark:text-[#fbf8ef]">
                <strong>Project:</strong> {order.projectTitle}
              </div>
              <div className="font-mono-tabular text-[#005f73] dark:text-[#ffb606]">
                BOQ Ref: {order.boqReferenceCode}
              </div>
            </div>

            <div className="p-5 space-y-1.5">
              <div className="uppercase font-semibold text-[#6c7476] dark:text-[#fbf8ef]/70 tracking-wider">
                Settlement &amp; Delivery Manifest
              </div>
              <div className="font-mono-tabular text-[#1b1e20] dark:text-[#fbf8ef]">
                <strong>Issued:</strong> {formatDateCDO(order.createdAt)}
              </div>
              <div className="text-[#2f3640] dark:text-[#f3eedc]">
                <strong>Channel:</strong> {order.paymentChannel}
              </div>
              <div className="font-mono-tabular text-[#2f3640] dark:text-[#f3eedc]">
                <strong>Banking Proxy Ref:</strong> {order.bankProxyRef}
              </div>
              <div className="pt-2 text-[#1b1e20] dark:text-[#fbf8ef]">
                <strong>Site Delivery:</strong> {order.deliveryAddress}
              </div>
            </div>
          </section>

          {/* Supplier-Grouped Line Items */}
          <section className="p-6 space-y-6">
            {order.groups.map((group) => (
              <div
                key={`${group.supplier}-${group.barangay}`}
                className="border border-[#1b1e20] dark:border-[#6c7476]"
              >
                <div className="px-4 py-2.5 bg-[#f3eedc] dark:bg-[#2f3640] border-b border-[#1b1e20] dark:border-[#6c7476] flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#1b1e20] dark:text-[#fbf8ef]">
                    {group.supplier} (Brgy. {group.barangay})
                  </span>
                  <span className="font-mono-tabular font-bold text-[#1b1e20] dark:text-[#ffb606]">
                    Subtotal: {formatPHP(group.subtotal)}
                  </span>
                </div>

                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#6c7476]/50 text-[#6c7476] dark:text-[#fbf8ef]/70 uppercase">
                      <th className="py-2 px-4 font-semibold border-r border-[#6c7476]/30">
                        Item No.
                      </th>
                      <th className="py-2 px-4 font-semibold border-r border-[#6c7476]/30">
                        Material Description
                      </th>
                      <th className="py-2 px-4 font-semibold border-r border-[#6c7476]/30 text-right">
                        Qty
                      </th>
                      <th className="py-2 px-4 font-semibold border-r border-[#6c7476]/30">
                        Unit
                      </th>
                      <th className="py-2 px-4 font-semibold border-r border-[#6c7476]/30 text-right">
                        Rate (₱)
                      </th>
                      <th className="py-2 px-4 font-semibold text-right">Line Total (₱)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#6c7476]/30 text-[#1b1e20] dark:text-[#fbf8ef]">
                    {group.items.map((item) => (
                      <tr
                        key={item.id}
                        onMouseEnter={(e) =>
                          handleHoverStart(boqLineToPreviewSubject(item, materials), e)
                        }
                        onMouseMove={handleHoverMove}
                        onMouseLeave={handleHoverEnd}
                        className="hover:bg-[#f3eedc]/60 dark:hover:bg-[#2f3640] transition-colors duration-100"
                      >
                        <td className="py-2 px-4 font-mono-tabular border-r border-[#6c7476]/30">
                          {item.dpwhItemNo}
                        </td>
                        <td className="py-2 px-4 font-medium text-[#1b1e20] dark:text-[#fbf8ef] border-r border-[#6c7476]/30">
                          {item.description}
                        </td>
                        <td className="py-2 px-4 text-right font-mono-tabular border-r border-[#6c7476]/30">
                          {item.quantity}
                        </td>
                        <td className="py-2 px-4 font-mono-tabular border-r border-[#6c7476]/30">
                          {item.unit}
                        </td>
                        <td className="py-2 px-4 text-right font-mono-tabular border-r border-[#6c7476]/30">
                          {formatPHP(item.unitPrice)}
                        </td>
                        <td className="py-2 px-4 text-right font-mono-tabular font-semibold">
                          {formatPHP(item.quantity * item.unitPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </section>

          {/* Official Footer Totals */}
          <footer className="bg-[#f3eedc] dark:bg-[#2f3640] border-t-2 border-[#1b1e20] dark:border-[#6c7476] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-xs text-[#2f3640] dark:text-[#f3eedc] max-w-md space-y-1">
              <div className="font-semibold text-[#1b1e20] dark:text-[#fbf8ef]">
                Electronic Confirmation · RA 8792 Compliant
              </div>
              <div>
                Legal Terms Accepted: {formatDateCDO(order.legalAcceptedAt)}. Present Control No.{' '}
                <span className="font-mono-tabular font-semibold">{order.receiptNo}</span> upon
                CDO site material delivery.
              </div>
            </div>

            <div className="text-right font-mono-tabular">
              <div className="text-xs uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70">
                Total Settled Amount (PHP)
              </div>
              <div className="text-2xl font-bold text-[#005f73] dark:text-[#ffb606]">
                {formatPHP(order.grandTotal)}
              </div>
            </div>
          </footer>
        </article>
      </div>

      <ConfirmDialog
        mode="double"
        variant="danger"
        open={confirmForgetOpen}
        isBusy={isDeleting}
        subjectLabel={`${order.receiptNo} · ${order.projectTitle} (${formatPHP(order.grandTotal)})`}
        firstTitle="Forget This Transaction?"
        firstMessage="Are you sure you want to forget and delete this transaction receipt from your account history?"
        firstConfirmLabel="Yes, Continue"
        secondTitle="Confirm Permanent Vanishing"
        secondMessage="If you insist, this transaction receipt will permanently vanish from your SLATE ledger and SQL database. Proceed?"
        secondConfirmLabel="Delete Permanently"
        onCancel={() => setConfirmForgetOpen(false)}
        onConfirm={handleConfirmForget}
      />

      {/* Uniform 1.7-Second Row Hover 480px Photo Preview Card */}
      <MaterialHoverPreviewCard subject={previewSubject} anchor={previewAnchor} />
    </main>
  );
};
