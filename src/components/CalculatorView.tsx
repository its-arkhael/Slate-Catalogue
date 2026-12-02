import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckSquare,
  Hammer,
  Layers,
  PackagePlus,
  Pin,
  Plus,
  RefreshCw,
  Ruler,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type { BoqLineItem, MaterialItem, RoutePath, SavedBoq } from '../types/slate';
import { ConfirmDialog } from './ConfirmDialog';
import {
  MaterialHoverPreviewCard,
  boqLineToPreviewSubject,
  toMaterialPreviewSubject,
  useMaterialHoverPreview,
} from './MaterialHoverPreview';
import { PlanReferenceWindow } from './PlanReferenceWindow';
import {
  CDO_BARANGAYS,
  CHB_SPECS,
  CONCRETE_MIX_SPECS,
  computeConcreteEstimate,
  computeFormworksEstimate,
  computeMasonryEstimate,
  computeNscpRebarEstimate,
  formatPHP,
  refreshBoqLineLookups,
  type CommercialBarLengthM,
  type FormboardThickness,
  type FormworkMemberType,
  type NscpRebarElementType,
  type RebarDiaMm,
  type StagingLumberProfile,
} from '../utils/dpwhCalculations';

interface CalculatorViewProps {
  materials: MaterialItem[];
  activeBoq: SavedBoq;
  onChangeBoq: (next: SavedBoq) => void;
  onSaveBoq: (boq: SavedBoq, options?: { silent?: boolean }) => Promise<SavedBoq | void>;
  onRefreshMaterials: () => Promise<MaterialItem[]>;
  onProceedToCheckout: (boq: SavedBoq) => void | Promise<void>;
  onNavigate: (route: RoutePath) => void;
}

export const CalculatorView: React.FC<CalculatorViewProps> = ({
  materials,
  activeBoq,
  onChangeBoq,
  onSaveBoq,
  onRefreshMaterials,
  onProceedToCheckout,
  onNavigate,
}) => {
  const [guideTab, setGuideTab] = useState<
    'concrete' | 'masonry' | 'formworks' | 'rebar' | 'catalogue'
  >('concrete');
  const [planWindowOpen, setPlanWindowOpen] = useState(false);

  // Concrete guided inputs
  const [concreteInputMode, setConcreteInputMode] = useState<'dimensions' | 'volume'>('dimensions');
  const [concLength, setConcLength] = useState('6.0');
  const [concWidth, setConcWidth] = useState('4.0');
  const [concThickness, setConcThickness] = useState('0.15');
  const [concDirectVolume, setConcDirectVolume] = useState('3.6');
  const [concWaste, setConcWaste] = useState('5');

  // CHB Masonry guided inputs
  const [chbSize, setChbSize] = useState<4 | 5 | 6>(5);
  const [wallLength, setWallLength] = useState('12.0');
  const [wallHeight, setWallHeight] = useState('3.0');
  const [openingDeduct, setOpeningDeduct] = useState('3.6');
  const [plasterSides, setPlasterSides] = useState<0 | 1 | 2>(2);
  const [chbWaste, setChbWaste] = useState('5');

  // Formworks & Lumber Staging inputs
  const [fwMemberType, setFwMemberType] = useState<FormworkMemberType>('beam');
  const [fwWidthM, setFwWidthM] = useState('0.30');
  const [fwDepthOrLenM, setFwDepthOrLenM] = useState('0.50');
  const [fwSpanOrHeightM, setFwSpanOrHeightM] = useState('5.0');
  const [fwStagingHeightM, setFwStagingHeightM] = useState('3.0');
  const [fwCount, setFwCount] = useState('4');
  const [fwPlyThick, setFwPlyThick] = useState<FormboardThickness>('18mm');
  const [fwLumberProfile, setFwLumberProfile] = useState<StagingLumberProfile>('2x3');
  const [fwReuseCycles, setFwReuseCycles] = useState<1 | 2 | 3 | 4>(2);
  const [fwWaste, setFwWaste] = useState('5');

  // BETA NSCP Rebar Length Calculator inputs
  const [rbElement, setRbElement] = useState<NscpRebarElementType>('beam');
  const [rbCount, setRbCount] = useState('2');
  const [rbCommLen, setRbCommLen] = useState<CommercialBarLengthM>(6.0);
  const [rbWaste, setRbWaste] = useState('5');
  // Beam
  const [rbBeamSpanM, setRbBeamSpanM] = useState('5.0');
  const [rbBeamWidthMm, setRbBeamWidthMm] = useState('300');
  const [rbBeamDepthMm, setRbBeamDepthMm] = useState('500');
  const [rbBeamColWidthMm, setRbBeamColWidthMm] = useState('400');
  const [rbBeamMainDia, setRbBeamMainDia] = useState<RebarDiaMm>(16);
  const [rbBeamTopCont, setRbBeamTopCont] = useState('3');
  const [rbBeamTopExtra, setRbBeamTopExtra] = useState('2');
  const [rbBeamBotCont, setRbBeamBotCont] = useState('3');
  const [rbBeamStirDia, setRbBeamStirDia] = useState<10 | 12>(10);
  const [rbBeamStirEndSp, setRbBeamStirEndSp] = useState('100');
  const [rbBeamStirMidSp, setRbBeamStirMidSp] = useState('200');
  // Column
  const [rbColHeightM, setRbColHeightM] = useState('3.2');
  const [rbColWidthMm, setRbColWidthMm] = useState('400');
  const [rbColDepthMm, setRbColDepthMm] = useState('400');
  const [rbColMainDia, setRbColMainDia] = useState<RebarDiaMm>(20);
  const [rbColMainCount, setRbColMainCount] = useState('8');
  const [rbColTieDia, setRbColTieDia] = useState<10 | 12>(10);
  const [rbColTieEndSp, setRbColTieEndSp] = useState('100');
  const [rbColTieMidSp, setRbColTieMidSp] = useState('200');
  const [rbColCrosstie, setRbColCrosstie] = useState(true);
  // Slab
  const [rbSlabLxM, setRbSlabLxM] = useState('4.0');
  const [rbSlabLyM, setRbSlabLyM] = useState('5.0');
  const [rbSlabThickMm, setRbSlabThickMm] = useState('125');
  const [rbSlabType, setRbSlabType] = useState<'one-way' | 'two-way'>('two-way');
  const [rbSlabMainDia, setRbSlabMainDia] = useState<10 | 12 | 16>(10);
  const [rbSlabShortSp, setRbSlabShortSp] = useState('150');
  const [rbSlabLongSp, setRbSlabLongSp] = useState('200');
  const [rbSlabTopBars, setRbSlabTopBars] = useState(true);
  // Stairs
  const [rbStairRunM, setRbStairRunM] = useState('3.2');
  const [rbStairRiseM, setRbStairRiseM] = useState('1.8');
  const [rbStairWidthM, setRbStairWidthM] = useState('1.2');
  const [rbStairWaistMm, setRbStairWaistMm] = useState('150');
  const [rbStairMainDia, setRbStairMainDia] = useState<12 | 16>(12);
  const [rbStairMainSp, setRbStairMainSp] = useState('150');
  const [rbStairTempDia, setRbStairTempDia] = useState<10 | 12>(10);
  const [rbStairTempSp, setRbStairTempSp] = useState('200');
  const [rbStairDoubleMat, setRbStairDoubleMat] = useState(false);

  // Catalogue Picker inputs
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerQty, setPickerQty] = useState<Record<string, string>>({});

  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>(
    activeBoq.id ? 'saved' : 'idle'
  );
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [isRefreshingLookup, setIsRefreshingLookup] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);
  const [pendingRemoveLine, setPendingRemoveLine] = useState<BoqLineItem | null>(null);

  const {
    previewSubject,
    previewAnchor,
    handleHoverStart,
    handleHoverMove,
    handleHoverEnd,
  } = useMaterialHoverPreview(1700);

  const boqSnapshot = useMemo(
    () =>
      JSON.stringify({
        referenceCode: activeBoq.referenceCode,
        projectTitle: activeBoq.projectTitle,
        locationBarangay: activeBoq.locationBarangay,
        clientName: activeBoq.clientName,
        concreteClass: activeBoq.concreteClass,
        items: activeBoq.items,
        contingencyPercent: activeBoq.contingencyPercent,
        subtotal: activeBoq.subtotal,
        grandTotal: activeBoq.grandTotal,
      }),
    [activeBoq]
  );

  const lastTrackedRefCodeRef = useRef<string>(activeBoq.referenceCode);
  const lastSavedSnapshotRef = useRef<string>(boqSnapshot);

  useEffect(() => {
    if (lastTrackedRefCodeRef.current !== activeBoq.referenceCode) {
      lastTrackedRefCodeRef.current = activeBoq.referenceCode;
      lastSavedSnapshotRef.current = boqSnapshot;
      setAutoSaveStatus(activeBoq.id ? 'saved' : 'idle');
      setRefreshNotice(null);
    }
  }, [activeBoq.referenceCode, activeBoq.id, boqSnapshot]);

  // Instant Auto-Save (runs even when orange unlisted fallback rows exist)
  useEffect(() => {
    if (boqSnapshot === lastSavedSnapshotRef.current) return;
    if (!activeBoq.projectTitle.trim()) return;
    if (!activeBoq.id && activeBoq.items.length === 0) return;

    let cancelled = false;
    setAutoSaveStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        await onSaveBoq(activeBoq, { silent: true });
        if (!cancelled) {
          lastSavedSnapshotRef.current = boqSnapshot;
          setAutoSaveStatus('saved');
          setLastSavedTime(
            new Date().toLocaleTimeString('en-PH', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          );
        }
      } catch {
        if (!cancelled) {
          setAutoSaveStatus('error');
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [boqSnapshot, activeBoq, onSaveBoq]);

  const computedConcreteVolume = useMemo(() => {
    if (concreteInputMode === 'volume') {
      return Math.max(0, Number(concDirectVolume) || 0);
    }
    const l = Math.max(0, Number(concLength) || 0);
    const w = Math.max(0, Number(concWidth) || 0);
    const t = Math.max(0, Number(concThickness) || 0);
    return Number((l * w * t).toFixed(3));
  }, [concreteInputMode, concDirectVolume, concLength, concWidth, concThickness]);

  const concretePreview = useMemo(
    () =>
      computeConcreteEstimate(
        computedConcreteVolume,
        activeBoq.concreteClass,
        Number(concWaste) || 0,
        materials
      ),
    [computedConcreteVolume, activeBoq.concreteClass, concWaste, materials]
  );

  const computedWallArea = useMemo(() => {
    const l = Math.max(0, Number(wallLength) || 0);
    const h = Math.max(0, Number(wallHeight) || 0);
    const ded = Math.max(0, Number(openingDeduct) || 0);
    return Math.max(0, Number((l * h - ded).toFixed(2)));
  }, [wallLength, wallHeight, openingDeduct]);

  const masonryPreview = useMemo(
    () =>
      computeMasonryEstimate(
        computedWallArea,
        chbSize,
        plasterSides,
        Number(chbWaste) || 0,
        materials
      ),
    [computedWallArea, chbSize, plasterSides, chbWaste, materials]
  );

  const formworksPreview = useMemo(
    () =>
      computeFormworksEstimate(
        {
          memberType: fwMemberType,
          widthM: Number(fwWidthM) || 0,
          depthOrLengthM: Number(fwDepthOrLenM) || 0,
          spanOrHeightM: Number(fwSpanOrHeightM) || 0,
          stagingHeightM: Number(fwStagingHeightM) || 0,
          memberCount: Number(fwCount) || 1,
          plywoodThickness: fwPlyThick,
          lumberProfile: fwLumberProfile,
          reuseCycles: fwReuseCycles,
          wastePercent: Number(fwWaste) || 0,
        },
        materials
      ),
    [
      fwMemberType,
      fwWidthM,
      fwDepthOrLenM,
      fwSpanOrHeightM,
      fwStagingHeightM,
      fwCount,
      fwPlyThick,
      fwLumberProfile,
      fwReuseCycles,
      fwWaste,
      materials,
    ]
  );

  const rebarPreview = useMemo(
    () =>
      computeNscpRebarEstimate(
        {
          elementType: rbElement,
          memberCount: Number(rbCount) || 1,
          commercialLengthM: rbCommLen,
          wastePercent: Number(rbWaste) || 0,
          beamSpanM: Number(rbBeamSpanM) || 0,
          beamWidthMm: Number(rbBeamWidthMm) || 0,
          beamDepthMm: Number(rbBeamDepthMm) || 0,
          beamSupportWidthMm: Number(rbBeamColWidthMm) || 0,
          beamMainDiaMm: rbBeamMainDia,
          beamTopContCount: Number(rbBeamTopCont) || 0,
          beamTopExtraCount: Number(rbBeamTopExtra) || 0,
          beamBotContCount: Number(rbBeamBotCont) || 0,
          beamStirrupDiaMm: rbBeamStirDia,
          beamStirrupEndSpacingMm: Number(rbBeamStirEndSp) || 100,
          beamStirrupMidSpacingMm: Number(rbBeamStirMidSp) || 200,
          colHeightM: Number(rbColHeightM) || 0,
          colWidthMm: Number(rbColWidthMm) || 0,
          colDepthMm: Number(rbColDepthMm) || 0,
          colMainDiaMm: rbColMainDia,
          colMainCount: Number(rbColMainCount) || 4,
          colTieDiaMm: rbColTieDia,
          colTieConfinedSpacingMm: Number(rbColTieEndSp) || 100,
          colTieMidSpacingMm: Number(rbColTieMidSp) || 200,
          colIncludeCrosstie: rbColCrosstie,
          slabLxM: Number(rbSlabLxM) || 0,
          slabLyM: Number(rbSlabLyM) || 0,
          slabThicknessMm: Number(rbSlabThickMm) || 125,
          slabType: rbSlabType,
          slabMainDiaMm: rbSlabMainDia,
          slabShortSpacingMm: Number(rbSlabShortSp) || 150,
          slabLongSpacingMm: Number(rbSlabLongSp) || 200,
          slabIncludeTopSupportBars: rbSlabTopBars,
          stairRunM: Number(rbStairRunM) || 0,
          stairRiseM: Number(rbStairRiseM) || 0,
          stairWidthM: Number(rbStairWidthM) || 0,
          stairWaistMm: Number(rbStairWaistMm) || 150,
          stairMainDiaMm: rbStairMainDia,
          stairMainSpacingMm: Number(rbStairMainSp) || 150,
          stairTempDiaMm: rbStairTempDia,
          stairTempSpacingMm: Number(rbStairTempSp) || 200,
          stairDoubleMat: rbStairDoubleMat,
        },
        materials
      ),
    [
      rbElement,
      rbCount,
      rbCommLen,
      rbWaste,
      rbBeamSpanM,
      rbBeamWidthMm,
      rbBeamDepthMm,
      rbBeamColWidthMm,
      rbBeamMainDia,
      rbBeamTopCont,
      rbBeamTopExtra,
      rbBeamBotCont,
      rbBeamStirDia,
      rbBeamStirEndSp,
      rbBeamStirMidSp,
      rbColHeightM,
      rbColWidthMm,
      rbColDepthMm,
      rbColMainDia,
      rbColMainCount,
      rbColTieDia,
      rbColTieEndSp,
      rbColTieMidSp,
      rbColCrosstie,
      rbSlabLxM,
      rbSlabLyM,
      rbSlabThickMm,
      rbSlabType,
      rbSlabMainDia,
      rbSlabShortSp,
      rbSlabLongSp,
      rbSlabTopBars,
      rbStairRunM,
      rbStairRiseM,
      rbStairWidthM,
      rbStairWaistMm,
      rbStairMainDia,
      rbStairMainSp,
      rbStairTempDia,
      rbStairTempSp,
      rbStairDoubleMat,
      materials,
    ]
  );

  const filteredCatalogue = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.barangay.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (m.tags || '').toLowerCase().includes(q)
    );
  }, [materials, pickerSearch]);

  const recalculateTotals = (items: BoqLineItem[], contingencyPercent: number): SavedBoq => {
    const subtotal = Number(
      items.reduce((acc, row) => acc + row.quantity * row.unitPrice, 0).toFixed(2)
    );
    const grandTotal = Number(
      (subtotal * (1 + Math.max(0, contingencyPercent) / 100)).toFixed(2)
    );
    return {
      ...activeBoq,
      items,
      contingencyPercent,
      subtotal,
      grandTotal,
    };
  };

  const appendLinesToBoq = (newLines: BoqLineItem[]) => {
    setValidationError(null);
    const uniqueLines = newLines.map((line, idx) => ({
      ...line,
      id: `${line.id}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    }));
    const nextItems = [...activeBoq.items, ...uniqueLines];
    onChangeBoq(recalculateTotals(nextItems, activeBoq.contingencyPercent));
  };

  const handleAddCatalogueItem = (mat: MaterialItem) => {
    const qty = Math.max(0.01, Number(pickerQty[mat.id] ?? '1') || 1);
    const newLine: BoqLineItem = {
      id: `boq-line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dpwhItemNo: 'Item SPL-01',
      materialId: mat.id,
      description: mat.name,
      specification: mat.specification,
      supplier: mat.supplier,
      barangay: mat.barangay,
      unit: mat.unit,
      quantity: qty,
      unitPrice: mat.unitPrice,
      wastePercent: 0,
      catalogMissing: false,
    };
    appendLinesToBoq([newLine]);
  };

  const handleAddBlankRow = () => {
    const newLine: BoqLineItem = {
      id: `boq-custom-${Date.now()}`,
      dpwhItemNo: 'Item 900(1)',
      description: 'Custom Material / Work Item',
      specification: 'Field Entry',
      supplier: 'Local CDO Hardware',
      barangay: activeBoq.locationBarangay || 'Carmen',
      unit: 'lot',
      quantity: 1,
      unitPrice: 0,
      wastePercent: 0,
    };
    appendLinesToBoq([newLine]);
  };

  const updateLineField = <K extends keyof BoqLineItem>(
    lineId: string,
    field: K,
    value: BoqLineItem[K]
  ) => {
    const nextItems = activeBoq.items.map((item) =>
      item.id === lineId ? { ...item, [field]: value } : item
    );
    onChangeBoq(recalculateTotals(nextItems, activeBoq.contingencyPercent));
  };

  const removeLine = (lineId: string) => {
    const nextItems = activeBoq.items.filter((item) => item.id !== lineId);
    onChangeBoq(recalculateTotals(nextItems, activeBoq.contingencyPercent));
  };

  const handleSave = async () => {
    if (!activeBoq.projectTitle.trim()) {
      setValidationError('Enter a Project Title before saving this BOQ.');
      return;
    }
    setValidationError(null);
    setIsSaving(true);
    setAutoSaveStatus('saving');
    try {
      await onSaveBoq(activeBoq, { silent: false });
      lastSavedSnapshotRef.current = boqSnapshot;
      setAutoSaveStatus('saved');
      setLastSavedTime(
        new Date().toLocaleTimeString('en-PH', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } catch (err) {
      setAutoSaveStatus('error');
      setValidationError(err instanceof Error ? err.message : 'Unable to save BOQ.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRefreshLiveBoq = async () => {
    setValidationError(null);
    setIsRefreshingLookup(true);
    try {
      const latestMaterials = await onRefreshMaterials();
      if (activeBoq.items.length === 0) {
        setRefreshNotice('Catalogue synced with latest CDO hardware listings.');
        return;
      }
      const { items: refreshedItems, matchedCount, missingCount, updatedCount } =
        refreshBoqLineLookups(activeBoq.items, latestMaterials);
      onChangeBoq(recalculateTotals(refreshedItems, activeBoq.contingencyPercent));
      setRefreshNotice(
        `Catalogue refreshed: ${matchedCount} matched (${updatedCount} updated), ${missingCount} unlisted fallback(s).`
      );
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to refresh catalogue lookup.'
      );
    } finally {
      setIsRefreshingLookup(false);
    }
  };

  const handlePurchase = async () => {
    if (activeBoq.items.length === 0 || activeBoq.grandTotal <= 0) {
      setValidationError('Add at least one priced material item before proceeding to checkout.');
      return;
    }
    setValidationError(null);
    await onProceedToCheckout(activeBoq);
  };

  return (
    <main className="drafting-grid-bg min-h-[calc(100vh-4rem)] py-6 px-4 sm:px-6">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Workspace Header */}
        <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="mt-1 p-2 border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] hover:bg-[#1b1e20] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] transition-colors duration-150 cursor-pointer"
              aria-label="Return to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70">
                <span>BOQ Calculator Workspace · {activeBoq.referenceCode}</span>
                {autoSaveStatus === 'saving' && (
                  <span className="text-[#005f73] dark:text-[#ffb606] font-semibold">· Auto-saving...</span>
                )}
                {autoSaveStatus === 'saved' && (
                  <span className="inline-flex items-center gap-1 text-[#3b5a4a] dark:text-[#ffb606] font-semibold">
                    · <Check className="w-3 h-3" /> Instant-saved
                    {lastSavedTime ? ` (${lastSavedTime})` : ''}
                  </span>
                )}
                {autoSaveStatus === 'error' && (
                  <span className="text-[#f26419] font-semibold">· Auto-save pending</span>
                )}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                {activeBoq.projectTitle || 'Untitled Construction Estimate'}
              </h1>
            </div>
          </div>

          {/* Actions + Auxiliary Safe Save + Freezing Plan Reference Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setPlanWindowOpen((o) => !o)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wider border border-[#1b1e20] dark:border-[#6c7476] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                planWindowOpen
                  ? 'bg-[#ffb606] text-[#1b1e20]'
                  : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] hover:bg-[#1b1e20] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20]'
              }`}
            >
              <Pin className="w-4 h-4" />
              <span>{planWindowOpen ? 'Hide Plan Window' : 'Plan Reference (Image)'}</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              title="Manual save backup (instant auto-save is active)"
              className="inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#2f3640] text-[#3b5a4a] dark:text-[#ffb606] border border-[#3b5a4a] dark:border-[#ffb606] hover:bg-[#3b5a4a] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] disabled:opacity-50 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckSquare className="w-4 h-4" />
              <span>{isSaving ? 'SAVING...' : 'SAVE BOQ'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handlePurchase()}
              className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Purchase / Checkout</span>
            </button>
          </div>
        </div>

        {/* Freezing / Docked Plan Reference Picture Window */}
        <PlanReferenceWindow open={planWindowOpen} onClose={() => setPlanWindowOpen(false)} />

        {validationError && (
          <div
            role="alert"
            className="p-3.5 border-2 border-[#f26419] bg-[#f26419]/15 text-[#1b1e20] dark:text-[#fbf8ef] text-sm font-semibold"
          >
            {validationError}
          </div>
        )}

        {/* Split Workspace: Guided Takeoff Left + Live Tabular BOQ Right */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT PANEL: Guided Rookie Defaults & CDO Material Picker */}
          <section className="xl:col-span-5 border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
            <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-5 py-3.5 border-b border-[#1b1e20] dark:border-[#6c7476]">
              <h2 className="font-display text-base font-bold uppercase tracking-wider">
                Guided Engineering Defaults (DPWH / NSCP)
              </h2>
            </div>

            {/* Panel Mode Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-5 border-b border-[#1b1e20] dark:border-[#6c7476]">
              <button
                type="button"
                onClick={() => setGuideTab('concrete')}
                className={`py-2.5 px-2 text-[11px] font-semibold uppercase tracking-wider border-b sm:border-b-0 border-r border-[#1b1e20] dark:border-[#6c7476] cursor-pointer transition-colors duration-150 ${
                  guideTab === 'concrete'
                    ? 'bg-[#005f73] text-[#fbf8ef]'
                    : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
                }`}
              >
                Concrete Mix
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('masonry')}
                className={`py-2.5 px-2 text-[11px] font-semibold uppercase tracking-wider border-b sm:border-b-0 sm:border-r border-[#1b1e20] dark:border-[#6c7476] cursor-pointer transition-colors duration-150 ${
                  guideTab === 'masonry'
                    ? 'bg-[#005f73] text-[#fbf8ef]'
                    : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
                }`}
              >
                CHB &amp; Plaster
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('formworks')}
                className={`py-2.5 px-2 text-[11px] font-semibold uppercase tracking-wider border-b sm:border-b-0 border-r border-[#1b1e20] dark:border-[#6c7476] cursor-pointer transition-colors duration-150 ${
                  guideTab === 'formworks'
                    ? 'bg-[#005f73] text-[#fbf8ef]'
                    : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
                }`}
              >
                Formworks
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('rebar')}
                className={`py-2.5 px-2 text-[11px] font-semibold uppercase tracking-wider border-b sm:border-b-0 sm:border-r border-[#1b1e20] dark:border-[#6c7476] cursor-pointer transition-colors duration-150 ${
                  guideTab === 'rebar'
                    ? 'bg-[#005f73] text-[#fbf8ef]'
                    : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
                }`}
              >
                Rebar (BETA)
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('catalogue')}
                className={`col-span-2 sm:col-span-1 py-2.5 px-2 text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-colors duration-150 ${
                  guideTab === 'catalogue'
                    ? 'bg-[#005f73] text-[#fbf8ef]'
                    : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
                }`}
              >
                Catalogue
              </button>
            </div>

            <div className="p-5 space-y-5">
              {guideTab === 'concrete' && (
                <div className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-2">
                      DPWH Concrete Class (40 kg Bag Proportioning)
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {(['AA', 'A', 'B', 'C'] as const).map((cls) => {
                        const spec = CONCRETE_MIX_SPECS[cls];
                        const active = activeBoq.concreteClass === cls;
                        return (
                          <button
                            key={cls}
                            type="button"
                            onClick={() =>
                              onChangeBoq({ ...activeBoq, concreteClass: cls })
                            }
                            className={`p-3 text-left border cursor-pointer transition-colors duration-150 ${
                              active
                                ? 'border-[#005f73] dark:border-[#ffb606] bg-[#005f73]/10 dark:bg-[#0081a7]/25 text-[#1b1e20] dark:text-[#fbf8ef]'
                                : 'border-[#6c7476] bg-[#fbf8ef] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:border-[#1b1e20] dark:hover:border-[#fbf8ef]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-display font-bold text-sm">
                                {spec.label}
                              </span>
                              <span className="font-mono-tabular text-xs font-semibold text-[#005f73] dark:text-[#ffb606]">
                                {spec.ratio}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#6c7476] dark:text-[#fbf8ef]/70 mt-1 leading-snug">
                              {spec.cementBagsPerCuM} bags / m³ · {spec.usage}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dimension vs Volume switch */}
                  <div className="flex items-center justify-between border-t border-[#6c7476]/40 pt-4">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc]">
                      Geometry Input
                    </span>
                    <div className="inline-flex border border-[#1b1e20] dark:border-[#6c7476]">
                      <button
                        type="button"
                        onClick={() => setConcreteInputMode('dimensions')}
                        className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                          concreteInputMode === 'dimensions'
                            ? 'bg-[#1b1e20] text-[#fbf8ef] dark:bg-[#ffb606] dark:text-[#1b1e20]'
                            : 'bg-[#fbf8ef] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc]'
                        }`}
                      >
                        L × W × T
                      </button>
                      <button
                        type="button"
                        onClick={() => setConcreteInputMode('volume')}
                        className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                          concreteInputMode === 'volume'
                            ? 'bg-[#1b1e20] text-[#fbf8ef] dark:bg-[#ffb606] dark:text-[#1b1e20]'
                            : 'bg-[#fbf8ef] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc]'
                        }`}
                      >
                        Direct m³
                      </button>
                    </div>
                  </div>

                  {concreteInputMode === 'dimensions' ? (
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Length (m)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={concLength}
                          onChange={(e) => setConcLength(e.target.value)}
                          className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Width (m)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={concWidth}
                          onChange={(e) => setConcWidth(e.target.value)}
                          className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Thick (m)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={concThickness}
                          onChange={(e) => setConcThickness(e.target.value)}
                          className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Net Concrete Volume (m³)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={concDirectVolume}
                        onChange={(e) => setConcDirectVolume(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Waste Allowance (%)
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        max="25"
                        value={concWaste}
                        onChange={(e) => setConcWaste(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                    <div className="bg-[#f3eedc] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] px-3 py-2">
                      <div className="text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70">
                        Computed Volume
                      </div>
                      <div className="font-mono-tabular text-lg font-bold text-[#1b1e20] dark:text-[#ffb606]">
                        {computedConcreteVolume.toFixed(2)} m³
                      </div>
                    </div>
                  </div>

                  {/* Guided Preview Readout */}
                  <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-4 space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc]">
                      Computed Material Yield (with {concWaste || 0}% Waste)
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-1 font-mono-tabular text-xs">
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">Cement (40kg)</div>
                        <div className="text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {concretePreview.bags} bags
                        </div>
                      </div>
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">Washed Sand</div>
                        <div className="text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {concretePreview.sand} cu.m
                        </div>
                      </div>
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">3/4&quot; Gravel</div>
                        <div className="text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {concretePreview.gravel} cu.m
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={computedConcreteVolume <= 0}
                    onClick={() => appendLinesToBoq(concretePreview.lines)}
                    className="w-full py-2.5 px-4 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] disabled:opacity-40 transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Append Concrete Mix to BOQ Sheet</span>
                  </button>
                </div>
              )}

              {guideTab === 'masonry' && (
                <div className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-2">
                      CHB Block Specification (12.5 pcs / m²)
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {([4, 5, 6] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setChbSize(sz)}
                          className={`p-2.5 text-left border cursor-pointer transition-colors duration-150 ${
                            chbSize === sz
                              ? 'border-[#005f73] dark:border-[#ffb606] bg-[#005f73]/10 dark:bg-[#0081a7]/25 text-[#1b1e20] dark:text-[#fbf8ef]'
                              : 'border-[#6c7476] bg-[#fbf8ef] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc]'
                          }`}
                        >
                          <div className="font-display font-bold text-sm">{sz}&quot; CHB</div>
                          <div className="font-mono-tabular text-[11px] text-[#6c7476] dark:text-[#fbf8ef]/70">
                            {CHB_SPECS[sz].mortarCementPerSqM} bags/m²
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Wall L (m)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={wallLength}
                        onChange={(e) => setWallLength(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Height (m)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={wallHeight}
                        onChange={(e) => setWallHeight(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Openings (m²)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={openingDeduct}
                        onChange={(e) => setOpeningDeduct(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        16mm Plaster Faces
                      </label>
                      <select
                        value={plasterSides}
                        onChange={(e) =>
                          setPlasterSides(Number(e.target.value) as 0 | 1 | 2)
                        }
                        className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      >
                        <option value={0}>No Plaster (Raw)</option>
                        <option value={1}>1 Face Plastered</option>
                        <option value={2}>Both Faces Plastered</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Waste Allowance (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="25"
                        value={chbWaste}
                        onChange={(e) => setChbWaste(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                  </div>

                  <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase text-[#2f3640] dark:text-[#f3eedc]">
                      <span>Net Wall Area: {computedWallArea.toFixed(2)} m²</span>
                      <span>Class B Mortar</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono-tabular text-xs">
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">CHB</div>
                        <div className="font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {masonryPreview.chbCount} pcs
                        </div>
                      </div>
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">Cement</div>
                        <div className="font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {masonryPreview.totalCementBags} bags
                        </div>
                      </div>
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">Fine Sand</div>
                        <div className="font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {masonryPreview.totalSandCuM} cu.m
                        </div>
                      </div>
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">10mm Rebar</div>
                        <div className="font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {masonryPreview.rebar10mmLengths} len
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={computedWallArea <= 0}
                    onClick={() => appendLinesToBoq(masonryPreview.lines)}
                    className="w-full py-2.5 px-4 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] disabled:opacity-40 transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Append Masonry Takeoff to BOQ Sheet</span>
                  </button>
                </div>
              )}

              {guideTab === 'formworks' && (
                <div className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-2">
                      Structural Member (Formworks &amp; Lumber Staging)
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'beam', label: 'Beam' },
                          { id: 'column', label: 'Column' },
                          { id: 'slab', label: 'Slab' },
                          { id: 'wall', label: 'Wall' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setFwMemberType(m.id)}
                          className={`py-2 px-2 text-xs font-semibold uppercase border cursor-pointer ${
                            fwMemberType === m.id
                              ? 'border-[#005f73] bg-[#005f73] text-[#fbf8ef]'
                              : 'border-[#6c7476] bg-[#fbf8ef] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:border-[#1b1e20] dark:hover:border-[#fbf8ef]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        {fwMemberType === 'slab' ? 'Width W (m)' : fwMemberType === 'wall' ? 'Wall L (m)' : 'Width b (m)'}
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        value={fwMemberType === 'wall' ? fwDepthOrLenM : fwWidthM}
                        onChange={(e) =>
                          fwMemberType === 'wall'
                            ? setFwDepthOrLenM(e.target.value)
                            : setFwWidthM(e.target.value)
                        }
                        className="w-full px-2.5 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                    {fwMemberType !== 'wall' && (
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          {fwMemberType === 'slab' ? 'Length L (m)' : 'Depth d (m)'}
                        </label>
                        <input
                          type="number"
                          step="0.05"
                          min="0"
                          value={fwDepthOrLenM}
                          onChange={(e) => setFwDepthOrLenM(e.target.value)}
                          className="w-full px-2.5 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        {fwMemberType === 'beam'
                          ? 'Span L (m)'
                          : fwMemberType === 'slab'
                          ? 'Edge t (m)'
                          : 'Height H (m)'}
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        value={fwSpanOrHeightM}
                        onChange={(e) => setFwSpanOrHeightM(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Qty (pcs)
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        value={fwCount}
                        onChange={(e) => setFwCount(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                    {(fwMemberType === 'beam' || fwMemberType === 'slab') && (
                      <div className="col-span-2 sm:col-span-4">
                        <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Staging / Shoring Falsework Height (m)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={fwStagingHeightM}
                          onChange={(e) => setFwStagingHeightM(e.target.value)}
                          className="w-full px-2.5 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Formboard (4&apos;×8&apos;)
                      </label>
                      <select
                        value={fwPlyThick}
                        onChange={(e) => setFwPlyThick(e.target.value as FormboardThickness)}
                        className="w-full px-2.5 py-2 text-xs bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      >
                        <option value="18mm">3/4&quot; (18mm) Phenolic / Formboard</option>
                        <option value="12mm">1/2&quot; (12mm) Marine Plywood</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Staging Lumber Profile
                      </label>
                      <select
                        value={fwLumberProfile}
                        onChange={(e) => setFwLumberProfile(e.target.value as StagingLumberProfile)}
                        className="w-full px-2.5 py-2 text-xs bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      >
                        <option value="2x3">2&quot; × 3&quot; × 10&apos; (5.0 bd.ft/pc)</option>
                        <option value="2x4">2&quot; × 4&quot; × 10&apos; (6.67 bd.ft/pc)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Form Reuse Cycles
                      </label>
                      <select
                        value={fwReuseCycles}
                        onChange={(e) => setFwReuseCycles(Number(e.target.value) as 1 | 2 | 3 | 4)}
                        className="w-full px-2.5 py-2 text-xs bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      >
                        <option value={1}>1x Use (Single Pour)</option>
                        <option value={2}>2x Reuse Cycles</option>
                        <option value={3}>3x Reuse Cycles</option>
                        <option value={4}>4x Reuse Cycles (Phenolic)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Waste Allowance (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="25"
                        value={fwWaste}
                        onChange={(e) => setFwWaste(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                  </div>

                  <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase text-[#2f3640] dark:text-[#f3eedc]">
                      <span>Contact Area: {formworksPreview.contactAreaSqM} m²</span>
                      <span>DPWH Item 903(2)</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono-tabular text-xs">
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">Formboard</div>
                        <div className="font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {formworksPreview.plywoodSheets} sht
                        </div>
                      </div>
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">Lumber</div>
                        <div className="font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {formworksPreview.lumberBdFt} bd.ft
                        </div>
                      </div>
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">10&apos; Lumber</div>
                        <div className="font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {formworksPreview.lumberPieces10ft} pcs
                        </div>
                      </div>
                      <div className="border border-[#6c7476]/50 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2">
                        <div className="text-[#6c7476] dark:text-[#fbf8ef]/70">CW Nails</div>
                        <div className="font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                          {Math.ceil(formworksPreview.nailsKg)} kg
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={formworksPreview.contactAreaSqM <= 0}
                    onClick={() => appendLinesToBoq(formworksPreview.lines)}
                    className="w-full py-2.5 px-4 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] disabled:opacity-40 transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Hammer className="w-4 h-4" />
                    <span>Append Formworks &amp; Staging to BOQ Sheet</span>
                  </button>
                </div>
              )}

              {guideTab === 'rebar' && (
                <div className="space-y-4">
                  {/* Strict BETA Warning */}
                  <div className="border-2 border-[#f26419] bg-[#ffb606]/20 p-3 flex items-start gap-2.5 text-xs text-[#1b1e20] dark:text-[#fbf8ef]">
                    <AlertTriangle className="w-4 h-4 text-[#f26419] shrink-0 mt-0.5" />
                    <div className="leading-relaxed">
                      <span className="font-display font-bold uppercase tracking-wider text-[#f26419]">
                        BETA · NSCP 2015 Rebar Calculator — Double Checking Required:
                      </span>{' '}
                      Hook extensions (12d<sub>b</sub> / 135°), seismic confinement zones (2h / l<sub>o</sub>),
                      and tension lap splices (40d<sub>b</sub>–48d<sub>b</sub>) are preliminary estimates only.
                      Thoroughly verify all cut lengths against your structural engineer&apos;s approved
                      Bar Bending Schedule (BBS) before purchasing.
                    </div>
                  </div>

                  {/* Element Selector */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'beam', label: 'Beam' },
                        { id: 'column', label: 'Column' },
                        { id: 'slab', label: 'Slab' },
                        { id: 'stairs', label: 'Stairs' },
                      ] as const
                    ).map((el) => (
                      <button
                        key={el.id}
                        type="button"
                        onClick={() => setRbElement(el.id)}
                        className={`py-2 px-2 text-xs font-semibold uppercase border cursor-pointer ${
                          rbElement === el.id
                            ? 'border-[#1b1e20] bg-[#1b1e20] text-[#ffb606] dark:border-[#ffb606] dark:bg-[#ffb606] dark:text-[#1b1e20]'
                            : 'border-[#6c7476] bg-[#fbf8ef] dark:bg-[#2f3640] text-[#2f3640] dark:text-[#f3eedc] hover:border-[#1b1e20] dark:hover:border-[#fbf8ef]'
                        }`}
                      >
                        {el.label}
                      </button>
                    ))}
                  </div>

                  {/* Common Bar Settings */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Member Qty
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={rbCount}
                        onChange={(e) => setRbCount(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Commercial Bar
                      </label>
                      <select
                        value={rbCommLen}
                        onChange={(e) => setRbCommLen(Number(e.target.value) as CommercialBarLengthM)}
                        className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      >
                        <option value={6.0}>6.0m Std</option>
                        <option value={7.5}>7.5m</option>
                        <option value={9.0}>9.0m</option>
                        <option value={10.5}>10.5m</option>
                        <option value={12.0}>12.0m</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                        Cut Waste (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="25"
                        value={rbWaste}
                        onChange={(e) => setRbWaste(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                      />
                    </div>
                  </div>

                  {/* Beam NSCP Inputs */}
                  {rbElement === 'beam' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-[#6c7476]/40 pt-3">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Clear Span Ln (m)
                        </label>
                        <input type="number" step="0.1" min="0.5" value={rbBeamSpanM} onChange={(e) => setRbBeamSpanM(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Width b (mm)
                        </label>
                        <input type="number" step="25" min="150" value={rbBeamWidthMm} onChange={(e) => setRbBeamWidthMm(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Depth h (mm)
                        </label>
                        <input type="number" step="25" min="200" value={rbBeamDepthMm} onChange={(e) => setRbBeamDepthMm(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Col Support (mm)
                        </label>
                        <input type="number" step="25" min="200" value={rbBeamColWidthMm} onChange={(e) => setRbBeamColWidthMm(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Main Bar Dia
                        </label>
                        <select value={rbBeamMainDia} onChange={(e) => setRbBeamMainDia(Number(e.target.value) as RebarDiaMm)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]">
                          <option value={12}>12mm</option>
                          <option value={16}>16mm</option>
                          <option value={20}>20mm</option>
                          <option value={25}>25mm</option>
                          <option value={28}>28mm</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Stirrup Dia
                        </label>
                        <select value={rbBeamStirDia} onChange={(e) => setRbBeamStirDia(Number(e.target.value) as 10 | 12)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]">
                          <option value={10}>10mm</option>
                          <option value={12}>12mm</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Top Cont. Bars
                        </label>
                        <input type="number" min="0" value={rbBeamTopCont} onChange={(e) => setRbBeamTopCont(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Top L/3 Extra Bars
                        </label>
                        <input type="number" min="0" value={rbBeamTopExtra} onChange={(e) => setRbBeamTopExtra(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Bot Cont. Bars
                        </label>
                        <input type="number" min="0" value={rbBeamBotCont} onChange={(e) => setRbBeamBotCont(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          2h End Stirrup (mm)
                        </label>
                        <input type="number" step="25" min="50" value={rbBeamStirEndSp} onChange={(e) => setRbBeamStirEndSp(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Mid-Span Stirrup Spacing (mm)
                        </label>
                        <input type="number" step="25" min="50" value={rbBeamStirMidSp} onChange={(e) => setRbBeamStirMidSp(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                    </div>
                  )}

                  {/* Column NSCP Inputs */}
                  {rbElement === 'column' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-[#6c7476]/40 pt-3">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Floor Height H (m)
                        </label>
                        <input type="number" step="0.1" min="1" value={rbColHeightM} onChange={(e) => setRbColHeightM(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Width c1 (mm)
                        </label>
                        <input type="number" step="25" min="200" value={rbColWidthMm} onChange={(e) => setRbColWidthMm(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Depth c2 (mm)
                        </label>
                        <input type="number" step="25" min="200" value={rbColDepthMm} onChange={(e) => setRbColDepthMm(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Main Bar Dia
                        </label>
                        <select value={rbColMainDia} onChange={(e) => setRbColMainDia(Number(e.target.value) as RebarDiaMm)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]">
                          <option value={16}>16mm</option>
                          <option value={20}>20mm</option>
                          <option value={25}>25mm</option>
                          <option value={28}>28mm</option>
                          <option value={32}>32mm</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Vertical Bars Qty
                        </label>
                        <input type="number" min="4" step="2" value={rbColMainCount} onChange={(e) => setRbColMainCount(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Tie Hoop Dia
                        </label>
                        <select value={rbColTieDia} onChange={(e) => setRbColTieDia(Number(e.target.value) as 10 | 12)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]">
                          <option value={10}>10mm</option>
                          <option value={12}>12mm</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          lo End Tie (mm)
                        </label>
                        <input type="number" step="25" min="50" value={rbColTieEndSp} onChange={(e) => setRbColTieEndSp(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Mid Tie (mm)
                        </label>
                        <input type="number" step="25" min="50" value={rbColTieMidSp} onChange={(e) => setRbColTieMidSp(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold text-[#2f3640] dark:text-[#f3eedc] pt-4 cursor-pointer">
                        <input type="checkbox" checked={rbColCrosstie} onChange={(e) => setRbColCrosstie(e.target.checked)} className="w-4 h-4 accent-[#005f73] dark:accent-[#ffb606]" />
                        <span>Add Crosstie</span>
                      </label>
                    </div>
                  )}

                  {/* Slab NSCP Inputs */}
                  {rbElement === 'slab' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-[#6c7476]/40 pt-3">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Short Span Lx (m)
                        </label>
                        <input type="number" step="0.1" min="0.5" value={rbSlabLxM} onChange={(e) => setRbSlabLxM(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Long Span Ly (m)
                        </label>
                        <input type="number" step="0.1" min="0.5" value={rbSlabLyM} onChange={(e) => setRbSlabLyM(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Thickness (mm)
                        </label>
                        <input type="number" step="5" min="75" value={rbSlabThickMm} onChange={(e) => setRbSlabThickMm(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Slab System
                        </label>
                        <select value={rbSlabType} onChange={(e) => setRbSlabType(e.target.value as 'one-way' | 'two-way')} className="w-full px-2 py-1.5 text-xs bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]">
                          <option value="two-way">Two-Way Slab</option>
                          <option value="one-way">One-Way Slab</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Bar Diameter
                        </label>
                        <select value={rbSlabMainDia} onChange={(e) => setRbSlabMainDia(Number(e.target.value) as 10 | 12 | 16)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]">
                          <option value={10}>10mm</option>
                          <option value={12}>12mm</option>
                          <option value={16}>16mm</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Lx Spacing (mm)
                        </label>
                        <input type="number" step="25" min="75" value={rbSlabShortSp} onChange={(e) => setRbSlabShortSp(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Ly Spacing (mm)
                        </label>
                        <input type="number" step="25" min="75" value={rbSlabLongSp} onChange={(e) => setRbSlabLongSp(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <label className="col-span-2 flex items-center gap-2 text-xs font-semibold text-[#2f3640] dark:text-[#f3eedc] pt-4 cursor-pointer">
                        <input type="checkbox" checked={rbSlabTopBars} onChange={(e) => setRbSlabTopBars(e.target.checked)} className="w-4 h-4 accent-[#005f73] dark:accent-[#ffb606]" />
                        <span>Include L/4 Top Support Cut Bars</span>
                      </label>
                    </div>
                  )}

                  {/* Stairs NSCP Inputs */}
                  {rbElement === 'stairs' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-[#6c7476]/40 pt-3">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Horiz. Run (m)
                        </label>
                        <input type="number" step="0.1" min="0.5" value={rbStairRunM} onChange={(e) => setRbStairRunM(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Vert. Rise (m)
                        </label>
                        <input type="number" step="0.1" min="0.3" value={rbStairRiseM} onChange={(e) => setRbStairRiseM(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Flight Width (m)
                        </label>
                        <input type="number" step="0.1" min="0.6" value={rbStairWidthM} onChange={(e) => setRbStairWidthM(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Main Bar Dia
                        </label>
                        <select value={rbStairMainDia} onChange={(e) => setRbStairMainDia(Number(e.target.value) as 12 | 16)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]">
                          <option value={12}>12mm</option>
                          <option value={16}>16mm</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Main Spacing (mm)
                        </label>
                        <input type="number" step="25" min="75" value={rbStairMainSp} onChange={(e) => setRbStairMainSp(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Temp Bar Dia
                        </label>
                        <select value={rbStairTempDia} onChange={(e) => setRbStairTempDia(Number(e.target.value) as 10 | 12)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]">
                          <option value={10}>10mm</option>
                          <option value={12}>12mm</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase text-[#6c7476] dark:text-[#fbf8ef]/70 mb-1">
                          Temp Spacing (mm)
                        </label>
                        <input type="number" step="25" min="75" value={rbStairTempSp} onChange={(e) => setRbStairTempSp(e.target.value)} className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]" />
                      </div>
                      <label className="col-span-2 flex items-center gap-2 text-xs font-semibold text-[#2f3640] dark:text-[#f3eedc] pt-4 cursor-pointer">
                        <input type="checkbox" checked={rbStairDoubleMat} onChange={(e) => setRbStairDoubleMat(e.target.checked)} className="w-4 h-4 accent-[#005f73] dark:accent-[#ffb606]" />
                        <span>Double Mat Reinforcement (Top + Bottom)</span>
                      </label>
                    </div>
                  )}

                  {/* Cut-List Preview */}
                  <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase text-[#1b1e20] dark:text-[#fbf8ef]">
                      <span>NSCP Cut-List Schedule (BETA)</span>
                      <span className="font-mono-tabular text-[#005f73] dark:text-[#ffb606]">
                        {rebarPreview.totalCommercialPieces} pcs · {rebarPreview.totalWeightKg} kg
                      </span>
                    </div>
                    <div className="space-y-2">
                      {rebarPreview.schedule.map((row, idx) => (
                        <div key={idx} className="border border-[#6c7476]/60 bg-[#fbf8ef] dark:bg-[#1b1e20] p-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2 font-semibold text-[#1b1e20] dark:text-[#fbf8ef]">
                            <span>{row.diaMm}mm · {row.label}</span>
                            <span className="font-mono-tabular text-[#005f73] dark:text-[#ffb606]">
                              {row.commercialPieces} × {rbCommLen.toFixed(1)}m
                            </span>
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#2f3640] dark:text-[#f3eedc] mt-1">
                            {row.pieceCount} cuts @ {row.cutLengthPerPieceM}m = {row.totalLinearM}m ({row.weightKg} kg)
                          </div>
                          <div className="text-[10px] text-[#6c7476] dark:text-[#fbf8ef]/70 mt-0.5">{row.nscpNote}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={rebarPreview.totalCommercialPieces <= 0}
                    onClick={() => appendLinesToBoq(rebarPreview.lines)}
                    className="w-full py-2.5 px-4 text-xs font-semibold uppercase tracking-wider bg-[#1b1e20] dark:bg-[#ffb606] text-[#ffb606] dark:text-[#1b1e20] border border-[#1b1e20] dark:border-[#ffb606] hover:bg-[#2f3640] dark:hover:bg-[#fbf8ef] disabled:opacity-40 transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Ruler className="w-4 h-4" />
                    <span>Append NSCP Rebar (BETA) to BOQ Sheet</span>
                  </button>
                </div>
              )}

              {guideTab === 'catalogue' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Search CDO rebar, lumber, plywood, nails..."
                    className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] placeholder:text-[#6c7476] dark:placeholder:text-[#fbf8ef]/60"
                  />

                  <div className="max-h-[420px] overflow-y-auto divide-y divide-[#6c7476]/40 border border-[#1b1e20] dark:border-[#6c7476]">
                    {filteredCatalogue.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 bg-[#fbf8ef] dark:bg-[#1b1e20]">
                        No materials currently in catalogue.
                      </div>
                    ) : (
                      filteredCatalogue.map((mat) => (
                      <div
                        key={mat.id}
                        onMouseEnter={(e) => handleHoverStart(toMaterialPreviewSubject(mat), e)}
                        onMouseMove={handleHoverMove}
                        onMouseLeave={handleHoverEnd}
                        className="p-3 bg-[#fbf8ef] dark:bg-[#1b1e20] hover:bg-[#f3eedc] dark:hover:bg-[#2f3640] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-mono-tabular text-[#005f73] dark:text-[#ffb606] font-semibold">
                            {mat.code} · {formatPHP(mat.unitPrice)}/{mat.unit}
                          </div>
                          <div className="text-sm font-semibold text-[#1b1e20] dark:text-[#fbf8ef] truncate">
                            {mat.name}
                          </div>
                          <div className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 truncate">
                            {mat.supplier} (Brgy. {mat.barangay})
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            aria-label={`Quantity for ${mat.name}`}
                            value={pickerQty[mat.id] ?? '1'}
                            onChange={(e) =>
                              setPickerQty((prev) => ({
                                ...prev,
                                [mat.id]: e.target.value,
                              }))
                            }
                            className="w-16 px-2 py-1.5 text-right text-xs font-mono-tabular bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddCatalogueItem(mat)}
                            className="px-2.5 py-1.5 text-xs font-semibold uppercase bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* RIGHT PANEL: Live Tabular BOQ Sheet */}
          <section className="xl:col-span-7 border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
            {/* Project Parameters */}
            <div className="p-5 bg-[#f3eedc] dark:bg-[#2f3640] border-b border-[#1b1e20] dark:border-[#6c7476] grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1">
                  Project Title
                </label>
                <input
                  type="text"
                  value={activeBoq.projectTitle}
                  onChange={(e) =>
                    onChangeBoq({ ...activeBoq, projectTitle: e.target.value })
                  }
                  placeholder="Two-Storey Commercial Building"
                  className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] font-semibold placeholder:text-[#6c7476] dark:placeholder:text-[#fbf8ef]/60"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1">
                  Client / Owner
                </label>
                <input
                  type="text"
                  value={activeBoq.clientName}
                  onChange={(e) =>
                    onChangeBoq({ ...activeBoq, clientName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1">
                  Barangay
                </label>
                <select
                  value={activeBoq.locationBarangay}
                  onChange={(e) =>
                    onChangeBoq({ ...activeBoq, locationBarangay: e.target.value })
                  }
                  className="w-full px-2.5 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                >
                  {CDO_BARANGAYS.filter((b) => b !== 'All Barangays').map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1">
                  Contingency %
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="1"
                  value={activeBoq.contingencyPercent}
                  onChange={(e) =>
                    onChangeBoq(
                      recalculateTotals(activeBoq.items, Number(e.target.value) || 0)
                    )
                  }
                  className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                />
              </div>
            </div>

            {/* Sheet Toolbar */}
            <div className="px-5 py-3 bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] border-b border-[#1b1e20] dark:border-[#6c7476] flex flex-wrap items-center justify-between gap-3">
              <div className="font-display text-sm font-bold uppercase tracking-wider">
                Live Bill of Quantities Ledger ({activeBoq.items.length} Lines)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isRefreshingLookup}
                  onClick={() => void handleRefreshLiveBoq()}
                  title="Re-fetch live CDO catalogue and refresh material matches & rates"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider bg-[#2f3640] dark:bg-[#1b1e20] text-[#ffb606] border border-[#ffb606]/70 hover:bg-[#ffb606] hover:text-[#1b1e20] disabled:opacity-50 transition-colors duration-150 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingLookup ? 'animate-spin' : ''}`} />
                  <span>{isRefreshingLookup ? 'Refreshing...' : 'Refresh Lookup'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddBlankRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider bg-[#2f3640] dark:bg-[#1b1e20] text-[#fbf8ef] border border-[#6c7476] hover:bg-[#005f73] transition-colors duration-150 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Row</span>
                </button>
              </div>
            </div>

            {refreshNotice && (
              <div className="px-4 py-2 bg-[#005f73]/10 dark:bg-[#0081a7]/20 border-b border-[#005f73] dark:border-[#0081a7] flex items-center justify-between gap-2 text-xs text-[#1b1e20] dark:text-[#fbf8ef]">
                <span>{refreshNotice}</span>
                <button
                  type="button"
                  onClick={() => setRefreshNotice(null)}
                  className="font-semibold uppercase underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* BOQ Table */}
            {activeBoq.items.length === 0 ? (
              <div className="p-12 text-center">
                <PackagePlus className="w-8 h-8 text-[#6c7476] dark:text-[#fbf8ef]/60 mx-auto mb-3" />
                <p className="font-display text-xl font-bold text-[#1b1e20] dark:text-[#fbf8ef] mb-1">
                  BOQ Sheet is Empty
                </p>
                <p className="text-sm text-[#6c7476] dark:text-[#fbf8ef]/70 max-w-md mx-auto">
                  Use the Concrete Mix, CHB Masonry, Formworks, or NSCP Rebar calculator on the
                  left, or pick materials directly from the CDO Catalogue tab.
                </p>
              </div>
            ) : (
              <div>
                {activeBoq.items.some((item) => item.catalogMissing) && (
                  <div className="bg-[#f26419]/15 border-b-2 border-[#f26419] px-4 py-2.5 flex items-center gap-2 text-xs text-[#1b1e20] dark:text-[#fbf8ef]">
                    <AlertTriangle className="w-4 h-4 text-[#f26419] shrink-0" />
                    <span>
                      <strong className="uppercase tracking-wider text-[#f26419]">
                        Unlisted Material Fallback:
                      </strong>{' '}
                      Orange-highlighted rows were not found in the live CDO Catalogue under their
                      strict category/specification and were appended using fallback rates.
                    </span>
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] text-[11px] uppercase tracking-wider border-b border-[#1b1e20] dark:border-[#6c7476]">
                        <th className="py-2.5 px-3 font-semibold border-r border-[#6c7476]/40">
                          Item No.
                        </th>
                        <th className="py-2.5 px-3 font-semibold border-r border-[#6c7476]/40">
                          Description &amp; Supplier
                        </th>
                        <th className="py-2.5 px-3 font-semibold border-r border-[#6c7476]/40 text-right">
                          Qty
                        </th>
                        <th className="py-2.5 px-3 font-semibold border-r border-[#6c7476]/40">
                          Unit
                        </th>
                        <th className="py-2.5 px-3 font-semibold border-r border-[#6c7476]/40 text-right">
                          Rate (₱)
                        </th>
                        <th className="py-2.5 px-3 font-semibold border-r border-[#6c7476]/40 text-right">
                          Amount (₱)
                        </th>
                        <th className="py-2.5 px-2 font-semibold text-center">Del</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#6c7476]/40 text-xs">
                      {activeBoq.items.map((line) => {
                        const lineAmount = line.quantity * line.unitPrice;
                        return (
                          <tr
                            key={line.id}
                            onMouseEnter={(e) =>
                              handleHoverStart(boqLineToPreviewSubject(line, materials), e)
                            }
                            onMouseMove={handleHoverMove}
                            onMouseLeave={handleHoverEnd}
                            className={
                              line.catalogMissing
                                ? 'bg-[#f26419]/20 border-l-4 border-l-[#f26419] hover:bg-[#f26419]/30 transition-colors'
                                : 'hover:bg-[#f3eedc]/70 dark:hover:bg-[#2f3640]/80'
                            }
                          >
                            <td className="p-2 border-r border-[#6c7476]/30 align-top">
                              <input
                                type="text"
                                aria-label="DPWH Item Number"
                                value={line.dpwhItemNo}
                                onChange={(e) =>
                                  updateLineField(line.id, 'dpwhItemNo', e.target.value)
                                }
                                className="w-24 px-2 py-1 font-mono-tabular text-xs bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#6c7476]/50"
                              />
                            </td>
                            <td className="p-2 border-r border-[#6c7476]/30 align-top min-w-[200px]">
                              <input
                                type="text"
                                aria-label="Line Item Description"
                                value={line.description}
                                onChange={(e) =>
                                  updateLineField(line.id, 'description', e.target.value)
                                }
                                className="w-full px-2 py-1 text-xs font-semibold bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#6c7476]/50 mb-1"
                              />
                              <div className="text-[11px] text-[#6c7476] dark:text-[#fbf8ef]/70 px-1 flex flex-wrap items-center gap-1.5">
                                <span>
                                  {line.supplier} · Brgy. {line.barangay}
                                </span>
                                {line.catalogMissing && (
                                  <span className="inline-block px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#f26419] text-[#fbf8ef]">
                                    Not Found in Catalogue
                                  </span>
                                )}
                              </div>
                            </td>
                          <td className="p-2 border-r border-[#6c7476]/30 align-top text-right">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              aria-label={`Quantity for ${line.description}`}
                              value={line.quantity}
                              onChange={(e) =>
                                updateLineField(
                                  line.id,
                                  'quantity',
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              }
                              className="w-20 px-2 py-1 text-right font-mono-tabular text-xs bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                            />
                          </td>
                          <td className="p-2 border-r border-[#6c7476]/30 align-top">
                            <input
                              type="text"
                              aria-label="Unit"
                              value={line.unit}
                              onChange={(e) =>
                                updateLineField(line.id, 'unit', e.target.value)
                              }
                              className="w-14 px-2 py-1 font-mono-tabular text-xs bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#6c7476]/50"
                            />
                          </td>
                          <td className="p-2 border-r border-[#6c7476]/30 align-top text-right">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              aria-label={`Unit rate for ${line.description}`}
                              value={line.unitPrice}
                              onChange={(e) =>
                                updateLineField(
                                  line.id,
                                  'unitPrice',
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              }
                              className="w-24 px-2 py-1 text-right font-mono-tabular text-xs bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                            />
                          </td>
                          <td className="p-2.5 border-r border-[#6c7476]/30 align-top text-right font-mono-tabular text-xs font-bold text-[#1b1e20] dark:text-[#fbf8ef] whitespace-nowrap">
                            {formatPHP(lineAmount)}
                          </td>
                          <td className="p-2 align-top text-center">
                            <button
                              type="button"
                              aria-label={`Remove ${line.description}`}
                              onClick={() => setPendingRemoveLine(line)}
                              className="p-1.5 text-[#4e3629] dark:text-[#ffb606] hover:bg-[#f26419] hover:text-[#1b1e20] border border-transparent hover:border-[#1b1e20] transition-colors duration-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Financial Summary Footer */}
            <div className="border-t-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 space-y-1">
                <div>Rates sourced from SLATE CDO Hardware Index (PHP ₱).</div>
                <div>
                  Contingency ({activeBoq.contingencyPercent}%) covers haulage variance &amp; field
                  wastage.
                </div>
              </div>

              <div className="w-full sm:w-80 space-y-2 font-mono-tabular">
                <div className="flex items-center justify-between text-xs text-[#2f3640] dark:text-[#f3eedc]">
                  <span>Direct Material Subtotal</span>
                  <span>{formatPHP(activeBoq.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#2f3640] dark:text-[#f3eedc]">
                  <span>Contingency ({activeBoq.contingencyPercent}%)</span>
                  <span>{formatPHP(activeBoq.grandTotal - activeBoq.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#1b1e20] dark:border-[#6c7476] text-base font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                  <span>GRAND TOTAL</span>
                  <span className="text-[#005f73] dark:text-[#ffb606]">{formatPHP(activeBoq.grandTotal)}</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        mode="double"
        variant="danger"
        open={Boolean(pendingRemoveLine)}
        subjectLabel={
          pendingRemoveLine
            ? `${pendingRemoveLine.dpwhItemNo || 'Line'} · ${pendingRemoveLine.description || 'Untitled Item'}`
            : ''
        }
        firstTitle="Delete BOQ Line Item?"
        firstMessage="Are you sure you want to remove this line item from the Bill of Quantities sheet?"
        firstConfirmLabel="Yes, Remove"
        secondTitle="Confirm Line Removal"
        secondMessage="Confirm removing this material line item and recalculating the BOQ totals."
        secondConfirmLabel="Confirm Delete"
        onCancel={() => setPendingRemoveLine(null)}
        onConfirm={() => {
          if (pendingRemoveLine) {
            removeLine(pendingRemoveLine.id);
            setPendingRemoveLine(null);
          }
        }}
      />

      {/* Uniform 1.7-Second Row Hover 480px Photo Preview Card */}
      <MaterialHoverPreviewCard subject={previewSubject} anchor={previewAnchor} />
    </main>
  );
};
