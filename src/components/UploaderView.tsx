import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, FileText, ImagePlus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { MaterialCategory, MaterialItem, RoutePath, SlateUser } from '../types/slate';
import { ConfirmDialog } from './ConfirmDialog';
import {
  MaterialHoverPreviewCard,
  toMaterialPreviewSubject,
  useMaterialHoverPreview,
} from './MaterialHoverPreview';
import { SpecStandardsModal } from './SpecStandardsModal';
import { TagLexiconInput } from './TagLexiconInput';
import {
  SPEC_INSTITUTES,
  formatSelectedSpecsSummary,
  getApplicableInstitutes,
  getInstituteStatus,
  type SelectedSpecsMap,
} from '../data/specificationMatrix';
import {
  CDO_BARANGAYS,
  MATERIAL_CATEGORIES,
  formatDateCDO,
  formatPHP,
} from '../utils/dpwhCalculations';

interface UploaderViewProps {
  user: SlateUser;
  materials: MaterialItem[];
  onUpdatePrice: (materialId: string, newPrice: number, inStock: boolean) => Promise<void>;
  onAddMaterial: (entry: {
    code?: string;
    name: string;
    category: MaterialItem['category'];
    tags?: string;
    specification: string;
    unit: string;
    supplier: string;
    barangay: string;
    unitPrice: number;
  }) => Promise<void>;
  onDeleteMaterial: (materialId: string) => Promise<void>;
  onNavigate: (route: RoutePath) => void;
}

const CATEGORY_FIELD_EXAMPLES: Record<
  MaterialCategory,
  { name: string; unit: string; tags: string }
> = {
  Cement: {
    name: 'e.g. Portland Cement Type I (40 kg Bag)',
    unit: 'e.g. bag',
    tags: 'e.g. hydraulic binder; Portland cement',
  },
  Steel: {
    name: 'e.g. Reinforcing Bar (Rebar) 16mm x 6.0m',
    unit: 'e.g. length',
    tags: 'e.g. I-beams; T-beams; Grade 60',
  },
  Aggregates: {
    name: 'e.g. Washed River Sand (S1 Fine)',
    unit: 'e.g. cu.m',
    tags: 'e.g. concreting sand; crushed gravel',
  },
  Blocks: {
    name: 'e.g. 5" Concrete Hollow Block (125mm)',
    unit: 'e.g. pc',
    tags: 'e.g. concrete hollow blocks; CHB',
  },
  Lumber: {
    name: "e.g. Good Lumber (Apitong) 2\" x 4\" x 10'",
    unit: 'e.g. pc',
    tags: 'e.g. kiln-dried lumber; roof purlins',
  },
  Plywood: {
    name: 'e.g. Phenolic Formboard 3/4" (18mm)',
    unit: 'e.g. sheet',
    tags: 'e.g. marine plywood; formboard panel',
  },
  Bricks: {
    name: 'e.g. Kiln-Fired Red Clay Facing Brick',
    unit: 'e.g. pc',
    tags: 'e.g. clay bricks; fire brick',
  },
  Mortar: {
    name: 'e.g. Polymer Skimcoat Plaster (20 kg)',
    unit: 'e.g. bag',
    tags: 'e.g. thin-set mortar; non-shrink grout',
  },
  Tiles: {
    name: 'e.g. Porcelain Floor Tile 600x600mm',
    unit: 'e.g. box',
    tags: 'e.g. ceramic tiles; anti-slip',
  },
  Roofing: {
    name: 'e.g. Pre-Painted Rib-Type GI Sheet 0.5mm',
    unit: 'e.g. sheet',
    tags: 'e.g. long-span metal roof; ridge roll',
  },
  Glass: {
    name: 'e.g. Tempered Clear Safety Glass 10mm',
    unit: 'e.g. sq.m',
    tags: 'e.g. safety glass; low-E insulated glass',
  },
  Insulation: {
    name: 'e.g. Rockwool Acoustic Batt 50mm',
    unit: 'e.g. roll',
    tags: 'e.g. mineral wool slab; radiant barrier',
  },
  Drywall: {
    name: 'e.g. Moisture-Resistant Gypsum Board 12mm',
    unit: 'e.g. sheet',
    tags: 'e.g. gypsum drywall; metal furring channel',
  },
  Pipes: {
    name: 'e.g. uPVC Sanitary Pipe 100mm x 3.0m',
    unit: 'e.g. length',
    tags: 'e.g. schedule 40 PVC pipe; ball valve',
  },
  Wiring: {
    name: 'e.g. THHN Stranded Copper Wire 3.5mm²',
    unit: 'e.g. box',
    tags: 'e.g. THHN copper wire; EMT conduit',
  },
  Paint: {
    name: 'e.g. Elastomeric Wall Paint Satin (16L)',
    unit: 'e.g. pail',
    tags: 'e.g. flat latex paint; epoxy primer',
  },
  Fasteners: {
    name: 'e.g. Wedge Anchor Bolt 12mm x 100mm',
    unit: 'e.g. pc',
    tags: 'e.g. anchor bolts; tek screws',
  },
};

export const UploaderView: React.FC<UploaderViewProps> = ({
  user,
  materials,
  onUpdatePrice,
  onAddMaterial,
  onDeleteMaterial,
  onNavigate,
}) => {
  const [filterQuery, setFilterQuery] = useState('');
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});
  const [draftStock, setDraftStock] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MaterialItem | null>(null);
  const [confirmCancelUploadOpen, setConfirmCancelUploadOpen] = useState(false);
  const [specModalOpen, setSpecModalOpen] = useState(false);
  const [isPublishingAll, setIsPublishingAll] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newCategory, setNewCategory] = useState<MaterialCategory | ''>('');
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [newSupplier, setNewSupplier] = useState(user.organization || '');
  const [newBarangay, setNewBarangay] = useState(user.barangay || 'Carmen');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagDraftText, setTagDraftText] = useState('');
  const [selectedSpecs, setSelectedSpecs] = useState<SelectedSpecsMap>({});
  const [newPrice, setNewPrice] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const {
    previewSubject,
    previewAnchor,
    handleHoverStart,
    handleHoverMove,
    handleHoverEnd,
  } = useMaterialHoverPreview(1700);

  const activeCategoryHints =
    newCategory !== '' ? CATEGORY_FIELD_EXAMPLES[newCategory] : null;

  const applicableInstitutes = useMemo(
    () => getApplicableInstitutes(newCategory),
    [newCategory]
  );

  const configuredSpecs = useMemo(() => {
    if (newCategory === '') return [];
    return SPEC_INSTITUTES.map((inst) => ({
      inst,
      status: getInstituteStatus(newCategory, inst.id, selectedSpecs),
    })).filter((entry) => entry.status === 'complete' || entry.status === 'partial');
  }, [newCategory, selectedSpecs]);

  const myMaterials = useMemo(
    () => materials.filter((m) => m.ownerUserId === user.id),
    [materials, user.id]
  );

  const myUploadsCount = myMaterials.length;

  const filtered = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return myMaterials.filter((m) => {
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (m.tags || '').toLowerCase().includes(q) ||
        m.supplier.toLowerCase().includes(q) ||
        m.barangay.toLowerCase().includes(q)
      );
    });
  }, [myMaterials, filterQuery]);

  const handleRowCommit = async (item: MaterialItem) => {
    if (item.ownerUserId !== user.id) {
      setFormError(`Access denied: ${item.code} belongs to ${item.updatedBy}.`);
      return;
    }
    const priceStr = draftPrices[item.id] ?? String(item.unitPrice);
    const parsed = Number(priceStr);
    if (Number.isNaN(parsed) || parsed <= 0) {
      setFormError(`Invalid PHP price for ${item.code}.`);
      return;
    }
    setFormError(null);
    setBusyId(item.id);
    try {
      const stockVal = draftStock[item.id] ?? item.inStock;
      await onUpdatePrice(item.id, parsed, stockVal);
      setDraftPrices((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      setDraftStock((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      setSavedNotice(`Updated ${item.code} to ${formatPHP(parsed)} (${item.unit}) in SQL catalogue.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to update material price.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRowDelete = async (item: MaterialItem) => {
    if (item.ownerUserId !== user.id) {
      setFormError(`Access denied: ${item.code} belongs to ${item.updatedBy}.`);
      return;
    }
    setFormError(null);
    setBusyId(item.id);
    try {
      await onDeleteMaterial(item.id);
      setDeleteTarget(null);
      setSavedNotice(`Deleted ${item.code} (${item.name}) from SQL catalogue.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to delete material.');
    } finally {
      setBusyId(null);
    }
  };

  const resetAndCloseUploadForm = () => {
    setNewCategory('');
    setNewName('');
    setNewUnit('');
    setSelectedTags([]);
    setTagDraftText('');
    setSelectedSpecs({});
    setSpecModalOpen(false);
    setNewPrice('');
    setFormError(null);
    setConfirmCancelUploadOpen(false);
    setShowAddForm(false);
  };

  const handleCommitAllAndReturn = async () => {
    setFormError(null);
    setIsPublishingAll(true);
    try {
      for (const item of materials) {
        if (item.ownerUserId !== user.id) continue;
        const hasDraftPrice = draftPrices[item.id] !== undefined;
        const hasDraftStock = draftStock[item.id] !== undefined;
        if (hasDraftPrice || hasDraftStock) {
          const parsed = Number(draftPrices[item.id] ?? item.unitPrice);
          if (Number.isNaN(parsed) || parsed <= 0) {
            setFormError(`Invalid PHP price for ${item.code}.`);
            setIsPublishingAll(false);
            return;
          }
          await onUpdatePrice(item.id, parsed, draftStock[item.id] ?? item.inStock);
        }
      }
      onNavigate('/dashboard');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to publish all changes.');
    } finally {
      setIsPublishingAll(false);
    }
  };

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory) {
      setFormError('Please select a material category from the dropdown.');
      return;
    }
    setFormError(null);
    setIsCreating(true);
    try {
      const mergedTags = [...selectedTags];
      const leftover = tagDraftText.replace(/;+/g, '').trim();
      if (leftover && !mergedTags.some((t) => t.toLowerCase() === leftover.toLowerCase())) {
        mergedTags.push(leftover);
      }

      await onAddMaterial({
        name: newName,
        category: newCategory,
        tags: mergedTags.join('; '),
        specification: formatSelectedSpecsSummary(newCategory, selectedSpecs),
        unit: newUnit,
        supplier: newSupplier,
        barangay: newBarangay,
        unitPrice: Number(newPrice),
      });
      setNewCategory('');
      setNewName('');
      setNewUnit('');
      setSelectedTags([]);
      setTagDraftText('');
      setSelectedSpecs({});
      setSpecModalOpen(false);
      setNewPrice('');
      setShowAddForm(false);
      setSavedNotice('Added new material line to live SLATE SQL Catalogue.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add material.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <main className="drafting-grid-bg min-h-[calc(100vh-4rem)] py-8 px-6">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Header Bar */}
        <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#3b5a4a] dark:text-[#ffb606] font-semibold mb-1">
              <span>Uploader Feed</span>
              <span aria-hidden="true">·</span>
              <span>{user.organization}</span>
              <span aria-hidden="true">·</span>
              <span>Brgy. {user.barangay}</span>
              <span aria-hidden="true">·</span>
              <span>{myUploadsCount} Owned Item(s)</span>
            </div>
            <h1 className="font-display text-3xl font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
              CDO Supplier Unit Price Editor
            </h1>
            <p className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 mt-1">
              You can update prices, adjust stock availability, or delete entries that belong to your account ({user.fullName}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (showAddForm) {
                  setConfirmCancelUploadOpen(true);
                } else {
                  setShowAddForm(true);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#f3eedc] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddForm ? 'Cancel New Entry' : 'Add Material Line'}</span>
            </button>

            <button
              type="button"
              disabled={isPublishingAll}
              onClick={handleCommitAllAndReturn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#3b5a4a] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] disabled:opacity-50 transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>{isPublishingAll ? 'Publishing...' : 'Publish Rates & Return to Dashboard'}</span>
            </button>
          </div>
        </div>

        {savedNotice && (
          <div className="p-3.5 border border-[#3b5a4a] bg-[#3b5a4a]/10 dark:bg-[#3b5a4a]/30 text-[#1b1e20] dark:text-[#fbf8ef] text-sm font-medium flex items-center justify-between">
            <span>{savedNotice}</span>
            <button
              type="button"
              onClick={() => setSavedNotice(null)}
              className="text-xs font-semibold uppercase underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="p-3.5 border-2 border-[#f26419] bg-[#f26419]/15 text-[#1b1e20] dark:text-[#fbf8ef] text-sm font-semibold"
          >
            {formError}
          </div>
        )}

        {/* Add Material Form (Item Code omitted & auto-assigned; ordered fields) */}
        {showAddForm && (
          <form
            onSubmit={handleCreateMaterial}
            className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#1b1e20] dark:text-[#fbf8ef] uppercase">
                Register New CDO Hardware Material
              </h2>
              <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70">
                Item Code Auto-Assigned on Save
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Category */}
              <div>
                <label
                  htmlFor="upload-category"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1"
                >
                  Category
                </label>
                <select
                  id="upload-category"
                  required
                  value={newCategory}
                  onChange={(e) => {
                    setNewCategory(e.target.value as MaterialCategory | '');
                    setSelectedSpecs({});
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                >
                  <option value="">-Choose Category-</option>
                  {MATERIAL_CATEGORIES.filter((c) => c !== 'All Categories').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Material Name */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="upload-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1"
                >
                  Material Name
                </label>
                <input
                  id="upload-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={activeCategoryHints ? activeCategoryHints.name : ''}
                  className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] placeholder:text-[#6c7476] dark:placeholder:text-[#fbf8ef]/60"
                />
              </div>

              {/* 3. Unit */}
              <div>
                <label
                  htmlFor="upload-unit"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1"
                >
                  Unit
                </label>
                <input
                  id="upload-unit"
                  type="text"
                  required
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  placeholder={activeCategoryHints ? activeCategoryHints.unit : ''}
                  className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] placeholder:text-[#6c7476] dark:placeholder:text-[#fbf8ef]/60"
                />
              </div>

              {/* 4. Supplier Name */}
              <div>
                <label
                  htmlFor="upload-supplier"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1"
                >
                  Supplier Name
                </label>
                <input
                  id="upload-supplier"
                  type="text"
                  required
                  value={newSupplier}
                  onChange={(e) => setNewSupplier(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                />
              </div>

              {/* 5. Barangay */}
              <div>
                <label
                  htmlFor="upload-barangay"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1"
                >
                  Barangay
                </label>
                <select
                  id="upload-barangay"
                  value={newBarangay}
                  onChange={(e) => setNewBarangay(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]"
                >
                  {CDO_BARANGAYS.filter((b) => b !== 'All Barangays').map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {/* 6. Extra Category Tag(s) — Stackable Searchable 17,000+ Lexicon Pills */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="upload-extra-tags"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1"
                >
                  Extra Category Tag(s)
                </label>
                <TagLexiconInput
                  id="upload-extra-tags"
                  selectedTags={selectedTags}
                  onChangeTags={setSelectedTags}
                  draftText={tagDraftText}
                  onChangeDraftText={setTagDraftText}
                  placeholder={activeCategoryHints ? activeCategoryHints.tags : ''}
                />
              </div>

              {/* 7. Unit Price (₱) */}
              <div>
                <label
                  htmlFor="upload-price"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1"
                >
                  Unit Price (₱)
                </label>
                <input
                  id="upload-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] font-mono-tabular placeholder:text-[#6c7476] dark:placeholder:text-[#fbf8ef]/60"
                />
              </div>

              {/* 8. Specification — Pseudo Text Field Opening 2-Panel Standards Declaration */}
              <div className="sm:col-span-2 lg:col-span-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1">
                  Specification
                </span>
                {newCategory === '' ? (
                  <div className="w-full min-h-[38px] px-3 py-2 text-sm bg-[#e8e4d8] dark:bg-[#1b1e20]/70 text-[#6c7476] dark:text-[#fbf8ef]/60 border border-[#6c7476]/60 select-none flex items-center">
                    Select a category first
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSpecModalOpen(true)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 text-sm text-left bg-[#fbf8ef] dark:bg-[#1b1e20] border border-[#1b1e20] dark:border-[#6c7476] flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-[#f3eedc] dark:hover:bg-[#1b1e20]/80 transition-colors duration-150"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                      {configuredSpecs.length === 0 ? (
                        <span className="inline-flex items-center gap-2 text-[#6c7476] dark:text-[#fbf8ef]/70 truncate">
                          <FileText className="w-4 h-4 text-[#6c7476] dark:text-[#fbf8ef]/70 shrink-0" />
                          <span className="truncate">
                            Declare {newCategory} specifications ({applicableInstitutes.map((i) => i.id).join(', ')})...
                          </span>
                        </span>
                      ) : (
                        configuredSpecs.map(({ inst, status }) => (
                          <span
                            key={inst.id}
                            className={`status-pill inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-mono-tabular font-bold uppercase ${
                              status === 'complete'
                                ? 'bg-[#3b5a4a] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]'
                                : 'bg-[#f26419] text-[#fbf8ef] border border-[#4e3629]'
                            }`}
                          >
                            {status === 'complete' && <Check className="w-3 h-3 text-[#ffb606]" />}
                            <span>{inst.id}</span>
                          </span>
                        ))
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] uppercase tracking-wider px-2 py-0.5 bg-[#f3eedc] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef] shrink-0">
                      <span>Specify</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </span>
                  </button>
                )}
              </div>

              {/* 9. Material Photo Attachment (Last) */}
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1">
                  Material Photo Attachment
                </label>
                <div className="px-3.5 py-2.5 bg-[#fbf8ef] dark:bg-[#1b1e20] border border-dashed border-[#1b1e20] dark:border-[#6c7476] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-xs text-[#2f3640] dark:text-[#f3eedc]">
                    <ImagePlus className="w-4 h-4 text-[#6c7476] dark:text-[#fbf8ef]/70 shrink-0" />
                    <span>
                      <strong>Photo required in standard workflow</strong> — temporarily waived for
                      this submission due to server &amp; SQL storage limits.
                    </span>
                  </div>
                  <span className="font-mono-tabular text-[11px] uppercase tracking-wider px-2 py-0.5 bg-[#ffb606]/30 border border-[#1b1e20] dark:border-[#ffb606] text-[#1b1e20] dark:text-[#fbf8ef] whitespace-nowrap shrink-0">
                    Attachment Waived
                  </span>
                </div>
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  disabled={isCreating}
                  onClick={() => setConfirmCancelUploadOpen(true)}
                  className="py-2.5 px-3.5 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] disabled:opacity-50 transition-colors duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex-1 py-2.5 px-4 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] disabled:opacity-50 transition-colors duration-150 cursor-pointer"
                >
                  {isCreating ? 'Saving...' : 'Save New Material'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Exclusive Uploader-Only Inventory & Rate Editor Table */}
        <section className="border-2 border-[#3b5a4a] bg-[#fbf8ef] dark:bg-[#1b1e20]">
          <div className="bg-[#3b5a4a] text-[#fbf8ef] px-5 py-3 border-b border-[#1b1e20] dark:border-[#6c7476] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#ffb606] shrink-0" />
              <div>
                <div className="font-display text-sm font-bold uppercase tracking-wider">
                  Exclusive Supplier Ledger · {user.fullName}
                </div>
                <div className="text-[11px] font-mono-tabular text-[#fbf8ef]/80">
                  Showing only your uploaded hardware entries ({myUploadsCount}). Other suppliers&apos; public catalogue items are excluded.
                </div>
              </div>
            </div>
            <span className="font-mono-tabular text-[11px] uppercase tracking-wider px-2.5 py-1 bg-[#1b1e20] text-[#ffb606] border border-[#ffb606]/50 whitespace-nowrap self-start sm:self-center">
              Uploader-Only View
            </span>
          </div>

          <div className="p-4 border-b border-[#3b5a4a]/40 bg-[#f3eedc] dark:bg-[#2f3640] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Search your uploaded codes, materials, tags, or depots..."
                className="w-full sm:max-w-md px-3.5 py-2 text-sm bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#3b5a4a] placeholder:text-[#6c7476] dark:placeholder:text-[#fbf8ef]/60"
              />
              <div className="font-mono-tabular text-xs font-semibold px-3 py-2 bg-[#fbf8ef] dark:bg-[#1b1e20] border border-[#3b5a4a] text-[#3b5a4a] dark:text-[#ffb606] whitespace-nowrap">
                {filtered.length} of {myUploadsCount} Owned Item(s)
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] hover:text-[#3b5a4a] dark:hover:text-[#ffb606] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#3b5a4a] dark:bg-[#2f3640] text-[#fbf8ef] text-xs uppercase tracking-wider border-b-2 border-[#1b1e20] dark:border-[#6c7476]">
                  <th className="py-3 px-4 font-semibold border-r border-[#fbf8ef]/15">My Code</th>
                  <th className="py-3 px-4 font-semibold border-r border-[#fbf8ef]/15">
                    Material, Specs &amp; Depot
                  </th>
                  <th className="py-3 px-4 font-semibold border-r border-[#fbf8ef]/15">Category</th>
                  <th className="py-3 px-4 font-semibold border-r border-[#fbf8ef]/15">Unit</th>
                  <th className="py-3 px-4 font-semibold border-r border-[#fbf8ef]/15">
                    Availability
                  </th>
                  <th className="py-3 px-4 font-semibold border-r border-[#fbf8ef]/15 text-right">
                    Editable Rate (₱)
                  </th>
                  <th className="py-3 px-4 font-semibold border-r border-[#fbf8ef]/15">
                    Last Saved
                  </th>
                  <th className="py-3 px-4 font-semibold text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3b5a4a]/30 text-sm">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 px-4 text-center text-sm text-[#6c7476] dark:text-[#fbf8ef]/70">
                      {myUploadsCount === 0
                        ? 'You have not uploaded any material entries yet. Click "Add Material Line" above to register your first supply rate.'
                        : 'No owned material entries match your search filter.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => {
                    const isBusy = busyId === item.id;
                    const currentPriceVal = draftPrices[item.id] ?? item.unitPrice.toFixed(2);
                    const currentStockVal = draftStock[item.id] ?? item.inStock;
                    const isDirty =
                      (draftPrices[item.id] !== undefined &&
                        Number(draftPrices[item.id]) !== item.unitPrice) ||
                      (draftStock[item.id] !== undefined &&
                        draftStock[item.id] !== item.inStock);

                    return (
                      <tr
                        key={item.id}
                        onMouseEnter={(e) => handleHoverStart(toMaterialPreviewSubject(item), e)}
                        onMouseMove={handleHoverMove}
                        onMouseLeave={handleHoverEnd}
                        className={`border-l-4 transition-colors duration-100 ${
                          isDirty
                            ? 'border-l-[#ffb606] bg-[#ffb606]/20'
                            : 'border-l-[#3b5a4a] bg-[#fbf8ef] dark:bg-[#1b1e20] hover:bg-[#3b5a4a]/5 dark:hover:bg-[#2f3640]'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono-tabular text-xs font-bold text-[#3b5a4a] dark:text-[#ffb606] border-r border-[#3b5a4a]/20 whitespace-nowrap">
                          {item.code}
                        </td>
                        <td className="py-3 px-4 border-r border-[#3b5a4a]/20 max-w-md">
                          <div className="font-semibold text-[#1b1e20] dark:text-[#fbf8ef]">{item.name}</div>
                          <div className="text-[11px] text-[#6c7476] dark:text-[#fbf8ef]/70 mt-0.5 truncate" title={item.specification}>
                            {item.specification}
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#3b5a4a] dark:text-[#ffb606] mt-0.5">
                            {item.supplier} · Brgy. {item.barangay}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-[#2f3640] dark:text-[#f3eedc] border-r border-[#3b5a4a]/20 whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-xs text-[#1b1e20] dark:text-[#fbf8ef] border-r border-[#3b5a4a]/20 whitespace-nowrap">
                          {item.unit}
                        </td>
                        <td className="py-3 px-4 border-r border-[#3b5a4a]/20 whitespace-nowrap">
                          <select
                            disabled={isBusy}
                            aria-label={`Stock status for ${item.name}`}
                            value={currentStockVal ? 'in' : 'out'}
                            onChange={(e) =>
                              setDraftStock((prev) => ({
                                ...prev,
                                [item.id]: e.target.value === 'in',
                              }))
                            }
                            className="px-2.5 py-1.5 text-xs bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#3b5a4a] disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <option value="in">In Stock</option>
                            <option value="out">Out of Stock</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 border-r border-[#3b5a4a]/20 text-right whitespace-nowrap">
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            disabled={isBusy}
                            aria-label={`Unit price for ${item.name}`}
                            value={currentPriceVal}
                            onChange={(e) =>
                              setDraftPrices((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            className="w-28 px-2.5 py-1.5 text-right font-mono-tabular text-sm font-semibold bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#3b5a4a] disabled:opacity-60 disabled:cursor-not-allowed"
                          />
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 border-r border-[#3b5a4a]/20 whitespace-nowrap">
                          {formatDateCDO(item.updatedAt)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRowCommit(item)}
                              className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider border border-[#1b1e20] dark:border-[#6c7476] transition-colors duration-150 cursor-pointer disabled:opacity-50 ${
                                isDirty
                                  ? 'bg-[#3b5a4a] text-[#fbf8ef] hover:bg-[#2f3640]'
                                  : 'bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] hover:bg-[#3b5a4a] hover:text-[#fbf8ef]'
                              }`}
                            >
                              {isBusy ? 'Saving' : 'Update'}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              aria-label={`Delete ${item.name}`}
                              onClick={() => setDeleteTarget(item)}
                              className="p-1.5 text-[#4e3629] dark:text-[#ffb606] bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#6c7476] hover:border-[#1b1e20] hover:bg-[#f26419] hover:text-[#1b1e20] dark:hover:text-[#1b1e20] transition-colors duration-150 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* 2-Panel Material Specification Standards Modal */}
      {newCategory !== '' && (
        <SpecStandardsModal
          open={specModalOpen}
          category={newCategory}
          selections={selectedSpecs}
          onClose={() => setSpecModalOpen(false)}
          onApply={(nextSelections) => {
            setSelectedSpecs(nextSelections);
            setSpecModalOpen(false);
          }}
        />
      )}

      {/* GitHub-Style Typed Confirmation Modal for Upload Deletion */}
      <ConfirmDialog
        mode="github-upload-delete"
        open={Boolean(deleteTarget)}
        isBusy={deleteTarget ? busyId === deleteTarget.id : false}
        itemCode={deleteTarget?.code ?? ''}
        itemName={deleteTarget?.name ?? ''}
        itemSupplier={deleteTarget ? `${deleteTarget.supplier} · Brgy. ${deleteTarget.barangay}` : ''}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await handleRowDelete(deleteTarget);
          }
        }}
      />

      {/* Double-Prompt Confirmation for Cancelling New Material Upload */}
      <ConfirmDialog
        mode="double"
        variant="warning"
        open={confirmCancelUploadOpen}
        subjectLabel={
          newName.trim() || newCategory
            ? `${newCategory ? `${newCategory} · ` : ''}${newName.trim() || 'New Material Entry'}`
            : 'New CDO Hardware Material Entry'
        }
        firstTitle="Cancel Upload Entry?"
        firstMessage="Are you sure you want to cancel this material upload? Any details entered in the form will be discarded."
        firstConfirmLabel="Yes, Cancel Upload"
        secondTitle="Confirm Upload Cancellation"
        secondMessage="Confirm closing the new material upload form. Unsaved inputs will be cleared."
        secondConfirmLabel="Confirm Cancel"
        onCancel={() => setConfirmCancelUploadOpen(false)}
        onConfirm={resetAndCloseUploadForm}
      />

      {/* Uniform 1.7-Second Row Hover 480px Photo Preview Card */}
      <MaterialHoverPreviewCard subject={previewSubject} anchor={previewAnchor} />
    </main>
  );
};
