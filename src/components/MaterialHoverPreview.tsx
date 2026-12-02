import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ImageOff } from 'lucide-react';
import type { BoqLineItem, MaterialItem } from '../types/slate';
import { formatPHP } from '../utils/dpwhCalculations';

export interface MaterialPreviewSubject {
  id: string;
  code: string;
  name: string;
  category: string;
  specification: string;
  supplier: string;
  barangay: string;
  unit: string;
  unitPrice: number;
  statusText: string;
  statusTone: 'available' | 'out-of-stock' | 'unlisted';
}

export function toMaterialPreviewSubject(mat: MaterialItem): MaterialPreviewSubject {
  return {
    id: mat.id,
    code: mat.code,
    name: mat.name,
    category: mat.category,
    specification: mat.specification,
    supplier: mat.supplier,
    barangay: mat.barangay,
    unit: mat.unit,
    unitPrice: mat.unitPrice,
    statusText: mat.inStock ? 'Available' : 'Out of Stock',
    statusTone: mat.inStock ? 'available' : 'out-of-stock',
  };
}

export function boqLineToPreviewSubject(
  line: BoqLineItem,
  materials: MaterialItem[]
): MaterialPreviewSubject {
  const matched = line.materialId
    ? materials.find((m) => m.id === line.materialId)
    : undefined;
  if (matched) {
    return toMaterialPreviewSubject(matched);
  }
  return {
    id: line.id,
    code: line.dpwhItemNo || 'BOQ-LINE',
    name: line.description,
    category: line.catalogMissing ? 'Unlisted Fallback' : 'BOQ Specification',
    specification: line.specification,
    supplier: line.supplier,
    barangay: line.barangay,
    unit: line.unit,
    unitPrice: line.unitPrice,
    statusText: line.catalogMissing ? 'Not Found in Catalogue' : 'Field / Custom Entry',
    statusTone: 'unlisted',
  };
}

export function useMaterialHoverPreview(delayMs = 1700) {
  const hoverTimerRef = useRef<number | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number }>({ x: 40, y: 40 });
  const [previewSubject, setPreviewSubject] = useState<MaterialPreviewSubject | null>(null);
  const [previewAnchor, setPreviewAnchor] = useState<{ left: number; top: number }>({
    left: 24,
    top: 24,
  });

  const clearPreview = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setPreviewSubject(null);
  }, []);

  useEffect(() => {
    const onScroll = () => clearPreview();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, [clearPreview]);

  const handleHoverStart = useCallback(
    (subject: MaterialPreviewSubject, e: React.MouseEvent<HTMLElement>) => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      pointerPosRef.current = { x: e.clientX, y: e.clientY };
      setPreviewSubject(null);

      hoverTimerRef.current = window.setTimeout(() => {
        const cardWidth = Math.min(480, window.innerWidth - 32);
        const cardHeight = 368;
        const { x, y } = pointerPosRef.current;
        const left = Math.max(16, Math.min(x + 18, window.innerWidth - cardWidth - 16));
        const top = Math.max(16, Math.min(y - 40, window.innerHeight - cardHeight - 16));
        setPreviewAnchor({ left, top });
        setPreviewSubject(subject);
      }, delayMs);
    },
    [delayMs]
  );

  const handleHoverMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    pointerPosRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  return {
    previewSubject,
    previewAnchor,
    handleHoverStart,
    handleHoverMove,
    handleHoverEnd: clearPreview,
    clearPreview,
  };
}

interface MaterialHoverPreviewCardProps {
  subject: MaterialPreviewSubject | null;
  anchor: { left: number; top: number };
}

export const MaterialHoverPreviewCard: React.FC<MaterialHoverPreviewCardProps> = ({
  subject,
  anchor,
}) => {
  return (
    <AnimatePresence>
      {subject && (
        <motion.div
          key={subject.id}
          role="tooltip"
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          style={{ left: `${anchor.left}px`, top: `${anchor.top}px` }}
          className="fixed z-50 w-[480px] max-w-[calc(100vw-2rem)] border-2 border-[#1b1e20] dark:border-[#ffb606] bg-[#fbf8ef] dark:bg-[#1b1e20] pointer-events-none origin-center"
        >
          <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-4 py-2.5 border-b-2 border-[#ffb606] flex items-center justify-between gap-2">
            <span className="font-mono-tabular text-xs font-semibold text-[#ffb606]">
              {subject.code}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#fbf8ef]/80">
                {subject.category}
              </span>
              <span
                className={`font-mono-tabular text-[10px] font-bold uppercase px-1.5 py-0.5 ${
                  subject.statusTone === 'available'
                    ? 'bg-[#3b5a4a] text-[#fbf8ef]'
                    : subject.statusTone === 'out-of-stock'
                    ? 'bg-[#f26419] text-[#fbf8ef]'
                    : 'bg-[#f26419] text-[#fbf8ef]'
                }`}
              >
                {subject.statusText}
              </span>
            </div>
          </div>

          <div className="w-full h-[240px] bg-[#2f3640] dark:bg-[#1b1e20] border-b border-[#1b1e20] dark:border-[#6c7476] flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
            <div className="w-12 h-12 border border-[#ffb606] bg-[#1b1e20] text-[#ffb606] flex items-center justify-center mb-3">
              <ImageOff className="w-6 h-6" />
            </div>
            <div className="font-display text-lg font-bold uppercase tracking-wider text-[#fbf8ef]">
              Material Photo Preview — Coming Soon
            </div>
            <p className="font-serif-prose text-xs text-[#fbf8ef]/80 mt-2 max-w-sm leading-relaxed">
              480px depot reference imagery for this material is scheduled once image storage is
              enabled on the server.
            </p>
            {subject.specification && (
              <div className="mt-3 px-3 py-1 bg-[#1b1e20]/80 dark:bg-[#2f3640] border border-[#6c7476]/60 font-mono-tabular text-[10px] text-[#ffb606] max-w-full truncate">
                {subject.specification}
              </div>
            )}
          </div>

          <div className="px-4 py-3 bg-[#f3eedc] dark:bg-[#2f3640] flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef] truncate">{subject.name}</div>
              <div className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 truncate">
                {subject.supplier} · Brgy. {subject.barangay}
              </div>
            </div>
            <div className="font-mono-tabular text-sm font-bold text-[#005f73] dark:text-[#ffb606] whitespace-nowrap shrink-0">
              {formatPHP(subject.unitPrice)} / {subject.unit}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
