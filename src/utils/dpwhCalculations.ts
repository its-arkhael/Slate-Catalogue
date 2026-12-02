import type { BoqLineItem, MaterialCategory, MaterialItem, SupplierOrderGroup } from '../types/slate';

export const CDO_BARANGAYS = [
  'All Barangays',
  'Carmen',
  'Lapasan',
  'Bulua',
  'Agora',
  'Puerto',
  'Tablon',
  'Kauswagan',
  'Divisoria',
  'Gusa',
  'Patag',
  'Nazareth',
  'Macasandig',
] as const;

export const MATERIAL_CATEGORIES = [
  'All Categories',
  'Cement',
  'Steel',
  'Aggregates',
  'Blocks',
  'Lumber',
  'Plywood',
  'Bricks',
  'Mortar',
  'Tiles',
  'Roofing',
  'Glass',
  'Insulation',
  'Drywall',
  'Pipes',
  'Wiring',
  'Paint',
  'Fasteners',
] as const;

export interface ConcreteMixSpec {
  id: 'AA' | 'A' | 'B' | 'C';
  label: string;
  ratio: string;
  usage: string;
  cementBagsPerCuM: number; // 40kg bag
  sandPerCuM: number;
  gravelPerCuM: number;
}

// DPWH Blue Book / Max Fajardo Philippine Concrete Proportioning (40 kg bag basis)
export const CONCRETE_MIX_SPECS: Record<'AA' | 'A' | 'B' | 'C', ConcreteMixSpec> = {
  AA: {
    id: 'AA',
    label: 'Class AA',
    ratio: '1 : 1.5 : 3',
    usage: 'Underwater concrete, high-load columns & prestressed girders',
    cementBagsPerCuM: 12.0,
    sandPerCuM: 0.5,
    gravelPerCuM: 1.0,
  },
  A: {
    id: 'A',
    label: 'Class A',
    ratio: '1 : 2 : 4',
    usage: 'Suspended slabs, beams, footings, retaining walls (NSCP default)',
    cementBagsPerCuM: 9.0,
    sandPerCuM: 0.5,
    gravelPerCuM: 1.0,
  },
  B: {
    id: 'B',
    label: 'Class B',
    ratio: '1 : 2.5 : 5',
    usage: 'Slabs-on-grade, sidewalks, driveways, chb core filling',
    cementBagsPerCuM: 7.5,
    sandPerCuM: 0.5,
    gravelPerCuM: 1.0,
  },
  C: {
    id: 'C',
    label: 'Class C',
    ratio: '1 : 3 : 6',
    usage: 'Lean concrete sub-base bedding & non-structural mass fill',
    cementBagsPerCuM: 6.0,
    sandPerCuM: 0.5,
    gravelPerCuM: 1.0,
  },
};

export interface ChbSpec {
  sizeInches: 4 | 5 | 6;
  label: string;
  materialCode: string;
  pcsPerSqM: number;
  mortarCementPerSqM: number; // Class B 40kg bags per sq.m wall
  mortarSandPerSqM: number; // cu.m per sq.m wall
}

export const CHB_SPECS: Record<4 | 5 | 6, ChbSpec> = {
  4: {
    sizeInches: 4,
    label: '4" CHB (100mm Partition)',
    materialCode: 'CHB-100-NS',
    pcsPerSqM: 12.5,
    mortarCementPerSqM: 0.522,
    mortarSandPerSqM: 0.0435,
  },
  5: {
    sizeInches: 5,
    label: '5" CHB (125mm Exterior)',
    materialCode: 'CHB-125-ST',
    pcsPerSqM: 12.5,
    mortarCementPerSqM: 0.675,
    mortarSandPerSqM: 0.0563,
  },
  6: {
    sizeInches: 6,
    label: '6" CHB (150mm Load-Bearing)',
    materialCode: 'CHB-150-LB',
    pcsPerSqM: 12.5,
    mortarCementPerSqM: 0.858,
    mortarSandPerSqM: 0.0715,
  },
};

export function formatPHP(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDateCDO(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-PH', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export interface CatalogueLookupOptions {
  category: MaterialCategory;
  preferredCodes?: string[];
  requiredKeywords?: string[];
  preferredKeywords?: string[];
  excludeKeywords?: string[];
  steelRole?: 'rebar' | 'structural';
}

export interface CatalogueLookupResult {
  item: MaterialItem | undefined;
  catalogMissing: boolean;
  matchedTier?: 'ASTM' | 'AISC' | 'NSCP' | 'JIS' | 'RANDOM';
}

function itemText(m: MaterialItem): string {
  return `${m.code} ${m.name} ${m.specification} ${m.tags}`.toLowerCase();
}

function hasStandardToken(m: MaterialItem, std: 'ASTM' | 'AISC' | 'NSCP' | 'JIS'): boolean {
  const regex = new RegExp(`\\b${std}\\b`, 'i');
  return regex.test(m.specification || '') || regex.test(m.tags || '') || regex.test(m.name || '');
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Strict Category -> Subtype -> Specification Priority Lookup:
 * - Steel (rebar): ASTM -> NSCP -> JIS -> random within matching pool
 * - Steel (structural): AISC -> NSCP -> JIS -> random within matching pool
 * - Other categories: ASTM -> NSCP -> JIS -> random within matching pool
 * If no matching material exists in the strict category, returns catalogMissing: true.
 */
export function lookupCatalogueMaterial(
  materials: MaterialItem[],
  options: CatalogueLookupOptions
): CatalogueLookupResult {
  const categoryPool = materials.filter((m) => m.category === options.category);
  if (categoryPool.length === 0) {
    return { item: undefined, catalogMissing: true };
  }

  let pool = categoryPool;

  if (options.excludeKeywords && options.excludeKeywords.length > 0) {
    pool = pool.filter((m) => {
      const txt = itemText(m);
      return !options.excludeKeywords!.some((kw) => txt.includes(kw.toLowerCase()));
    });
  }

  if (options.requiredKeywords && options.requiredKeywords.length > 0) {
    pool = pool.filter((m) => {
      const txt = itemText(m);
      return options.requiredKeywords!.some((kw) => txt.includes(kw.toLowerCase()));
    });
  }

  if (pool.length === 0) {
    return { item: undefined, catalogMissing: true };
  }

  // Narrow by preferred codes or preferred subtype keywords if any match inside the pool
  if (options.preferredCodes && options.preferredCodes.length > 0) {
    const codeMatches = pool.filter((m) => options.preferredCodes!.includes(m.code));
    if (codeMatches.length > 0) {
      pool = codeMatches;
    }
  }

  if (options.preferredKeywords && options.preferredKeywords.length > 0) {
    const kwMatches = pool.filter((m) => {
      const txt = itemText(m);
      return options.preferredKeywords!.some((kw) => txt.includes(kw.toLowerCase()));
    });
    if (kwMatches.length > 0) {
      pool = kwMatches;
    }
  }

  const inStockPool = pool.filter((m) => m.inStock);
  const activePool = inStockPool.length > 0 ? inStockPool : pool;

  const priorityOrder: ReadonlyArray<'ASTM' | 'AISC' | 'NSCP' | 'JIS'> =
    options.category === 'Steel' && options.steelRole === 'structural'
      ? ['AISC', 'NSCP', 'JIS']
      : ['ASTM', 'NSCP', 'JIS'];

  for (const std of priorityOrder) {
    const stdMatches = activePool.filter((m) => hasStandardToken(m, std));
    if (stdMatches.length > 0) {
      return {
        item: pickRandom(stdMatches),
        catalogMissing: false,
        matchedTier: std,
      };
    }
  }

  return {
    item: pickRandom(activePool),
    catalogMissing: false,
    matchedTier: 'RANDOM',
  };
}

export function computeConcreteEstimate(
  volumeCuM: number,
  mixClass: 'AA' | 'A' | 'B' | 'C',
  wastePercent: number,
  materials: MaterialItem[]
) {
  const spec = CONCRETE_MIX_SPECS[mixClass];
  const factor = 1 + Math.max(0, wastePercent) / 100;
  const bags = Math.ceil(volumeCuM * spec.cementBagsPerCuM * factor);
  const sand = Number((volumeCuM * spec.sandPerCuM * factor).toFixed(2));
  const gravel = Number((volumeCuM * spec.gravelPerCuM * factor).toFixed(2));

  const cementLookup = lookupCatalogueMaterial(materials, {
    category: 'Cement',
    preferredCodes: ['CEM-40-T1'],
    preferredKeywords: ['portland', 'type i', 'c150', 'pns 07'],
  });
  const sandLookup = lookupCatalogueMaterial(materials, {
    category: 'Aggregates',
    preferredCodes: ['AGG-SND-S1'],
    requiredKeywords: ['sand', 's1', 'fine aggregate', 'concreting'],
    excludeKeywords: ['gravel', '3/4', 'coarse'],
  });
  const gravelLookup = lookupCatalogueMaterial(materials, {
    category: 'Aggregates',
    preferredCodes: ['AGG-GRV-34'],
    requiredKeywords: ['gravel', '3/4', 'crushed', 'coarse', '#57', '#67', '19mm', '20mm'],
    excludeKeywords: ['sand'],
  });

  const cementMat = cementLookup.item;
  const sandMat = sandLookup.item;
  const gravelMat = gravelLookup.item;

  const ts = Date.now();
  const lines: BoqLineItem[] = [
    {
      id: `boq-conc-cem-${ts}-1`,
      dpwhItemNo: 'Item 405(1)',
      materialId: cementMat?.id,
      description: cementMat?.name || 'Portland Cement Type I (40 kg Bag)',
      specification: cementMat?.specification || `Concrete ${spec.label} (${spec.ratio}) · ${volumeCuM.toFixed(2)} m³`,
      supplier: cementMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: cementMat?.barangay || 'Carmen',
      unit: cementMat?.unit || 'bag',
      quantity: bags,
      unitPrice: cementMat?.unitPrice || 248,
      wastePercent,
      catalogMissing: cementLookup.catalogMissing,
    },
    {
      id: `boq-conc-snd-${ts}-2`,
      dpwhItemNo: 'Item 405(2)',
      materialId: sandMat?.id,
      description: sandMat?.name || 'Washed River Sand (S1 Fine Aggregate)',
      specification: sandMat?.specification || `Concrete ${spec.label} Fine Aggregate`,
      supplier: sandMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: sandMat?.barangay || 'Bulua',
      unit: sandMat?.unit || 'cu.m',
      quantity: sand,
      unitPrice: sandMat?.unitPrice || 1150,
      wastePercent,
      catalogMissing: sandLookup.catalogMissing,
    },
    {
      id: `boq-conc-grv-${ts}-3`,
      dpwhItemNo: 'Item 405(3)',
      materialId: gravelMat?.id,
      description: gravelMat?.name || 'Crushed Gravel 3/4" (G1 Coarse Aggregate)',
      specification: gravelMat?.specification || `Concrete ${spec.label} Coarse Aggregate`,
      supplier: gravelMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: gravelMat?.barangay || 'Tablon',
      unit: gravelMat?.unit || 'cu.m',
      quantity: gravel,
      unitPrice: gravelMat?.unitPrice || 1380,
      wastePercent,
      catalogMissing: gravelLookup.catalogMissing,
    },
  ];

  return { bags, sand, gravel, lines };
}

export function computeMasonryEstimate(
  wallAreaSqM: number,
  chbSize: 4 | 5 | 6,
  plasterSides: 0 | 1 | 2,
  wastePercent: number,
  materials: MaterialItem[]
) {
  const chbSpec = CHB_SPECS[chbSize];
  const factor = 1 + Math.max(0, wastePercent) / 100;

  const chbCount = Math.ceil(wallAreaSqM * chbSpec.pcsPerSqM * factor);

  // Mortar + 16mm Plastering (0.192 bags/m²/face, 0.016 m³/m²/face)
  const mortarCement = wallAreaSqM * chbSpec.mortarCementPerSqM;
  const plasterCement = wallAreaSqM * plasterSides * 0.192;
  const totalCementBags = Math.ceil((mortarCement + plasterCement) * factor);

  const mortarSand = wallAreaSqM * chbSpec.mortarSandPerSqM;
  const plasterSand = wallAreaSqM * plasterSides * 0.016;
  const totalSandCuM = Number(((mortarSand + plasterSand) * factor).toFixed(2));

  // 10mm Rebar (Vertical @ 600mm O.C. + Horizontal @ every 3 layers ~ 3.35m / sq.m)
  const rebar10mmLengths = Math.ceil(((wallAreaSqM * 3.35) / 6.0) * factor);

  const sizeMm = chbSize === 4 ? '100mm' : chbSize === 5 ? '125mm' : '150mm';
  const chbLookup = lookupCatalogueMaterial(materials, {
    category: 'Blocks',
    preferredCodes: [chbSpec.materialCode],
    requiredKeywords: [`${chbSize}"`, `${chbSize} inch`, sizeMm, 'chb', 'hollow block'],
    preferredKeywords: [`${chbSize}"`, sizeMm],
  });
  const cementLookup = lookupCatalogueMaterial(materials, {
    category: 'Cement',
    preferredCodes: ['CEM-40-IP'],
    preferredKeywords: ['pozzolan', 'type ip', 'c595', 'pns 63', 'portland'],
  });
  const sandLookup = lookupCatalogueMaterial(materials, {
    category: 'Aggregates',
    preferredCodes: ['AGG-SND-PL'],
    requiredKeywords: ['sand', 'bistay', 'plaster', 'fine'],
    excludeKeywords: ['gravel', '3/4', 'coarse'],
  });
  const rebarLookup = lookupCatalogueMaterial(materials, {
    category: 'Steel',
    steelRole: 'rebar',
    preferredCodes: ['REB-10-G33'],
    requiredKeywords: ['10mm', '10 mm'],
    excludeKeywords: ['i-beam', 'w-beam', 't-beam', 'wide flange', 'channel', 'angle bar', 'plate'],
  });

  const chbMat = chbLookup.item;
  const cementMat = cementLookup.item;
  const sandMat = sandLookup.item;
  const rebarMat = rebarLookup.item;

  const ts = Date.now();
  const lines: BoqLineItem[] = [
    {
      id: `boq-chb-${ts}-1`,
      dpwhItemNo: 'Item 1046(2)',
      materialId: chbMat?.id,
      description: chbMat?.name || chbSpec.label,
      specification: chbMat?.specification || `Masonry Wall ${wallAreaSqM.toFixed(1)} m² (12.5 pcs/m²)`,
      supplier: chbMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: chbMat?.barangay || 'Kauswagan',
      unit: chbMat?.unit || 'pc',
      quantity: chbCount,
      unitPrice: chbMat?.unitPrice || 20,
      wastePercent,
      catalogMissing: chbLookup.catalogMissing,
    },
    {
      id: `boq-chb-cem-${ts}-2`,
      dpwhItemNo: 'Item 1027(1)',
      materialId: cementMat?.id,
      description: cementMat?.name || 'Blended Pozzolan Cement Type IP (40 kg Bag)',
      specification: cementMat?.specification || `Mortar + ${plasterSides}-Side 16mm Plaster`,
      supplier: cementMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: cementMat?.barangay || 'Lapasan',
      unit: cementMat?.unit || 'bag',
      quantity: totalCementBags,
      unitPrice: cementMat?.unitPrice || 236,
      wastePercent,
      catalogMissing: cementLookup.catalogMissing,
    },
    {
      id: `boq-chb-snd-${ts}-3`,
      dpwhItemNo: 'Item 1027(2)',
      materialId: sandMat?.id,
      description: sandMat?.name || 'Fine Screened Plastering Sand (Bistay)',
      specification: sandMat?.specification || 'Masonry Mortar & Plaster Aggregate',
      supplier: sandMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: sandMat?.barangay || 'Bulua',
      unit: sandMat?.unit || 'cu.m',
      quantity: totalSandCuM,
      unitPrice: sandMat?.unitPrice || 1290,
      wastePercent,
      catalogMissing: sandLookup.catalogMissing,
    },
    {
      id: `boq-chb-reb-${ts}-4`,
      dpwhItemNo: 'Item 404(1)',
      materialId: rebarMat?.id,
      description: rebarMat?.name || 'Reinforcing Bar (Rebar) 10mm x 6.0m',
      specification: rebarMat?.specification || 'Vertical @ 600mm O.C. & Horizontal @ 3 layers',
      supplier: rebarMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: rebarMat?.barangay || 'Agora',
      unit: rebarMat?.unit || 'length',
      quantity: rebar10mmLengths,
      unitPrice: rebarMat?.unitPrice || 168,
      wastePercent,
      catalogMissing: rebarLookup.catalogMissing,
    },
  ];

  return { chbCount, totalCementBags, totalSandCuM, rebar10mmLengths, lines };
}

export function groupItemsBySupplier(items: BoqLineItem[]): SupplierOrderGroup[] {
  const map = new Map<string, SupplierOrderGroup>();
  for (const item of items) {
    if (item.quantity <= 0) continue;
    const key = `${item.supplier}__${item.barangay}`;
    const lineTotal = item.quantity * item.unitPrice;
    const existing = map.get(key);
    if (existing) {
      existing.items.push(item);
      existing.subtotal = Number((existing.subtotal + lineTotal).toFixed(2));
    } else {
      map.set(key, {
        supplier: item.supplier,
        barangay: item.barangay,
        items: [item],
        subtotal: Number(lineTotal.toFixed(2)),
      });
    }
  }
  return Array.from(map.values());
}

// ---------------------------------------------------------------------------
// Formworks & Lumber Staging Calculator (DPWH Item 903 / Max Fajardo)
// ---------------------------------------------------------------------------

export type FormworkMemberType = 'beam' | 'column' | 'slab' | 'wall';
export type FormboardThickness = '12mm' | '18mm';
export type StagingLumberProfile = '2x3' | '2x4';

export interface FormworkEstimateInput {
  memberType: FormworkMemberType;
  widthM: number; // Beam b, Column c1, Slab W, Wall L
  depthOrLengthM: number; // Beam d, Column c2, Slab L, Wall length
  spanOrHeightM: number; // Beam span L, Column height H, Slab edge depth, Wall height H
  stagingHeightM: number; // Floor-to-soffit shoring height (for beam/slab falsework)
  memberCount: number;
  plywoodThickness: FormboardThickness;
  lumberProfile: StagingLumberProfile;
  reuseCycles: 1 | 2 | 3 | 4;
  wastePercent: number;
}

export interface FormworkEstimateResult {
  contactAreaSqM: number;
  plywoodSheets: number;
  lumberBdFt: number;
  lumberPieces10ft: number;
  nailsKg: number;
  lines: BoqLineItem[];
}

export function computeFormworksEstimate(
  input: FormworkEstimateInput,
  materials: MaterialItem[]
): FormworkEstimateResult {
  const count = Math.max(1, Math.floor(input.memberCount) || 1);
  const w = Math.max(0, input.widthM);
  const d = Math.max(0, input.depthOrLengthM);
  const h = Math.max(0, input.spanOrHeightM);
  const shoringH = Math.max(0, input.stagingHeightM);
  const reuse = Math.max(1, input.reuseCycles);
  const factor = 1 + Math.max(0, input.wastePercent) / 100;

  let contactAreaSqM = 0;
  let framingBdFtPerSqM = 4.6;
  let shoringBdFtTotal = 0;

  if (input.memberType === 'beam') {
    // 2 sides + soffit bottom
    contactAreaSqM = (w + 2 * d) * h * count;
    framingBdFtPerSqM = 4.8;
    // Vertical T-shores every ~1.0m along beam span + ledgers & braces
    const shorePosts = Math.ceil(h / 1.0) + 1;
    shoringBdFtTotal = shorePosts * count * Math.max(2.0, shoringH) * 2.2;
  } else if (input.memberType === 'column') {
    // 4 sides perimeter * clear height
    contactAreaSqM = 2 * (w + d) * h * count;
    framingBdFtPerSqM = 5.2; // yokes, battens & diagonal braces
    shoringBdFtTotal = count * Math.max(2.0, h) * 1.4;
  } else if (input.memberType === 'slab') {
    // Soffit area (w * d) + perimeter edge band
    const soffit = w * d;
    const edgeBand = 2 * (w + d) * Math.min(0.4, h || 0.15);
    contactAreaSqM = (soffit + edgeBand) * count;
    framingBdFtPerSqM = 3.4; // joists & stringers
    // Shoring grid @ 1.20m x 1.20m spacing + cross bracing
    const postGridCount = Math.ceil((soffit / 1.44) * count);
    shoringBdFtTotal = postGridCount * Math.max(2.4, shoringH) * 2.1;
  } else {
    // Wall: 2 opposite faces
    contactAreaSqM = 2 * d * h * count;
    framingBdFtPerSqM = 5.0; // vertical studs, double walers, rakers
    shoringBdFtTotal = Math.ceil(d / 1.2) * count * Math.max(2.0, h) * 1.8;
  }

  contactAreaSqM = Number(contactAreaSqM.toFixed(2));
  const SHEET_AREA_SQM = 2.9768; // 4ft x 8ft (1.22m x 2.44m)
  const plywoodSheets =
    contactAreaSqM > 0
      ? Math.ceil(((contactAreaSqM / SHEET_AREA_SQM) / reuse) * factor)
      : 0;

  const contactLumberBdFt = contactAreaSqM * framingBdFtPerSqM;
  // Shoring lumber can also be reused across cycles, though less aggressively than phenolic sheets
  const effectiveShoringReuse = Math.min(2, reuse);
  const rawBdFt =
    contactAreaSqM > 0
      ? (contactLumberBdFt / reuse + shoringBdFtTotal / effectiveShoringReuse) * factor
      : 0;
  const lumberBdFt = Number(rawBdFt.toFixed(1));

  // 2"x3"x10' = 5.0 bd.ft/pc; 2"x4"x10' = 6.67 bd.ft/pc
  const bdFtPerPiece = input.lumberProfile === '2x3' ? 5.0 : 6.67;
  const lumberPieces10ft = lumberBdFt > 0 ? Math.ceil(lumberBdFt / bdFtPerPiece) : 0;

  const nailsKg =
    contactAreaSqM > 0
      ? Number((plywoodSheets * 0.35 + lumberBdFt * 0.025).toFixed(1))
      : 0;

  const plyLookup = lookupCatalogueMaterial(materials, {
    category: 'Plywood',
    preferredKeywords:
      input.plywoodThickness === '18mm'
        ? ['18mm', '3/4', 'phenolic', 'formboard']
        : ['12mm', '1/2', 'marine', 'formwork'],
  });

  const lumLookup = lookupCatalogueMaterial(materials, {
    category: 'Lumber',
    preferredKeywords:
      input.lumberProfile === '2x3'
        ? ['2" x 3"', '2x3', '2 x 3', 'coco', 'good lumber']
        : ['2" x 4"', '2x4', '2 x 4', 'good lumber', 'apitong'],
  });

  const nailLookup = lookupCatalogueMaterial(materials, {
    category: 'Fasteners',
    requiredKeywords: ['nail', 'cw nail', 'common wire'],
  });

  const plyMat = plyLookup.item;
  const lumMat = lumLookup.item;
  const nailMat = nailLookup.item;

  const memberLabel =
    input.memberType === 'beam'
      ? 'Beam'
      : input.memberType === 'column'
      ? 'Column'
      : input.memberType === 'slab'
      ? 'Suspended Slab'
      : 'Concrete Wall';

  const ts = Date.now();
  const lines: BoqLineItem[] = [
    {
      id: `boq-fw-ply-${ts}-1`,
      dpwhItemNo: 'Item 903(2)',
      materialId: plyMat?.id,
      description:
        plyMat?.name ||
        (input.plywoodThickness === '18mm'
          ? 'Phenolic Formboard 3/4" (18mm) 4x8'
          : 'Marine / Formwork Plywood 1/2" (12mm) 4x8'),
      specification:
        plyMat?.specification ||
        `${memberLabel} Formwork (${contactAreaSqM.toFixed(1)} m², ${reuse}x reuse)`,
      supplier: plyMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: plyMat?.barangay || 'Carmen',
      unit: plyMat?.unit || 'sheet',
      quantity: plywoodSheets,
      unitPrice: plyMat?.unitPrice || (input.plywoodThickness === '18mm' ? 1480 : 960),
      wastePercent: input.wastePercent,
      catalogMissing: plyLookup.catalogMissing,
    },
    {
      id: `boq-fw-lum-${ts}-2`,
      dpwhItemNo: 'Item 903(2)',
      materialId: lumMat?.id,
      description:
        lumMat?.name ||
        `Formwork & Staging Lumber ${input.lumberProfile === '2x3' ? '2" x 3"' : '2" x 4"'} x 10'`,
      specification:
        lumMat?.specification ||
        `Staging & Shoring (${lumberBdFt} bd.ft · ${shoringH.toFixed(1)}m height)`,
      supplier: lumMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: lumMat?.barangay || 'Lapasan',
      unit: lumMat?.unit || 'pc',
      quantity: lumberPieces10ft,
      unitPrice: lumMat?.unitPrice || (input.lumberProfile === '2x3' ? 245 : 320),
      wastePercent: input.wastePercent,
      catalogMissing: lumLookup.catalogMissing,
    },
    {
      id: `boq-fw-nail-${ts}-3`,
      dpwhItemNo: 'Item 903(2)',
      materialId: nailMat?.id,
      description: nailMat?.name || 'Common Wire Nails Assorted (2" / 3" / 4")',
      specification: nailMat?.specification || 'Formwork Cleats, Ribs & Staging Fasteners',
      supplier: nailMat?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: nailMat?.barangay || 'Carmen',
      unit: nailMat?.unit || 'kg',
      quantity: Math.ceil(nailsKg),
      unitPrice: nailMat?.unitPrice || 85,
      wastePercent: input.wastePercent,
      catalogMissing: nailLookup.catalogMissing,
    },
  ];

  return {
    contactAreaSqM,
    plywoodSheets,
    lumberBdFt,
    lumberPieces10ft,
    nailsKg,
    lines,
  };
}

// ---------------------------------------------------------------------------
// Technical NSCP 2015 Rebar Length & Cut-List Calculator (BETA)
// ---------------------------------------------------------------------------

export type NscpRebarElementType = 'beam' | 'column' | 'slab' | 'stairs';
export type RebarDiaMm = 10 | 12 | 16 | 20 | 25 | 28 | 32;
export type CommercialBarLengthM = 6.0 | 7.5 | 9.0 | 10.5 | 12.0;

export interface NscpRebarInput {
  elementType: NscpRebarElementType;
  memberCount: number;
  commercialLengthM: CommercialBarLengthM;
  wastePercent: number;

  // Beam inputs
  beamSpanM: number;
  beamWidthMm: number;
  beamDepthMm: number;
  beamSupportWidthMm: number;
  beamMainDiaMm: RebarDiaMm;
  beamTopContCount: number;
  beamTopExtraCount: number;
  beamBotContCount: number;
  beamStirrupDiaMm: 10 | 12;
  beamStirrupEndSpacingMm: number;
  beamStirrupMidSpacingMm: number;

  // Column inputs
  colHeightM: number;
  colWidthMm: number;
  colDepthMm: number;
  colMainDiaMm: RebarDiaMm;
  colMainCount: number;
  colTieDiaMm: 10 | 12;
  colTieConfinedSpacingMm: number;
  colTieMidSpacingMm: number;
  colIncludeCrosstie: boolean;

  // Slab inputs
  slabLxM: number;
  slabLyM: number;
  slabThicknessMm: number;
  slabType: 'one-way' | 'two-way';
  slabMainDiaMm: 10 | 12 | 16;
  slabShortSpacingMm: number;
  slabLongSpacingMm: number;
  slabIncludeTopSupportBars: boolean;

  // Stairs inputs
  stairRunM: number;
  stairRiseM: number;
  stairWidthM: number;
  stairWaistMm: number;
  stairMainDiaMm: 12 | 16;
  stairMainSpacingMm: number;
  stairTempDiaMm: 10 | 12;
  stairTempSpacingMm: number;
  stairDoubleMat: boolean;
}

export interface RebarScheduleRow {
  label: string;
  diaMm: number;
  pieceCount: number;
  cutLengthPerPieceM: number;
  totalLinearM: number;
  commercialPieces: number;
  weightKg: number;
  nscpNote: string;
}

export interface NscpRebarResult {
  schedule: RebarScheduleRow[];
  totalWeightKg: number;
  totalCommercialPieces: number;
  lines: BoqLineItem[];
}

function rebarUnitWeightKgPerM(diaMm: number): number {
  return (diaMm * diaMm) / 162;
}

function computeBarWithLapAndWaste(
  singleRunM: number,
  commercialLenM: number,
  diaMm: number,
  lapMultiplier = 48
): { effectiveRunM: number; spliceCount: number; lapLengthM: number } {
  const dbM = diaMm / 1000;
  const lapLengthM = Number((lapMultiplier * dbM).toFixed(3));
  if (singleRunM <= commercialLenM) {
    return { effectiveRunM: singleRunM, spliceCount: 0, lapLengthM };
  }
  const usableStep = Math.max(0.5, commercialLenM - lapLengthM);
  const spliceCount = Math.ceil((singleRunM - commercialLenM) / usableStep);
  return {
    effectiveRunM: Number((singleRunM + spliceCount * lapLengthM).toFixed(3)),
    spliceCount,
    lapLengthM,
  };
}

export function computeNscpRebarEstimate(
  input: NscpRebarInput,
  materials: MaterialItem[]
): NscpRebarResult {
  const count = Math.max(1, Math.floor(input.memberCount) || 1);
  const commLen = input.commercialLengthM;
  const wasteFactor = 1 + Math.max(0, input.wastePercent) / 100;
  const schedule: RebarScheduleRow[] = [];

  if (input.elementType === 'beam') {
    const ln = Math.max(0.5, input.beamSpanM);
    const b = Math.max(150, input.beamWidthMm);
    const h = Math.max(200, input.beamDepthMm);
    const colW = Math.max(200, input.beamSupportWidthMm);
    const coverMm = 40;
    const dbMainM = input.beamMainDiaMm / 1000;
    const hook90M = 12 * dbMainM;
    const anchorageEachEndM = Math.max(0.15, (colW - coverMm) / 1000) + hook90M;

    const rawContBarM = ln + 2 * anchorageEachEndM;
    const { effectiveRunM: effContBarM, spliceCount } = computeBarWithLapAndWaste(
      rawContBarM,
      commLen,
      input.beamMainDiaMm,
      48
    );

    const contCount =
      (Math.max(0, input.beamTopContCount) + Math.max(0, input.beamBotContCount)) * count;
    if (contCount > 0) {
      const totalM = Number((contCount * effContBarM * wasteFactor).toFixed(2));
      const commPcs = Math.ceil(totalM / commLen);
      schedule.push({
        label: 'Continuous Top & Bottom Main Bars',
        diaMm: input.beamMainDiaMm,
        pieceCount: contCount,
        cutLengthPerPieceM: Number(effContBarM.toFixed(2)),
        totalLinearM: totalM,
        commercialPieces: commPcs,
        weightKg: Number((totalM * rebarUnitWeightKgPerM(input.beamMainDiaMm)).toFixed(1)),
        nscpNote: `Incl. 2×12db (90°) hooks${spliceCount > 0 ? ` + ${spliceCount}×48db lap` : ''}`,
      });
    }

    const extraCount = Math.max(0, input.beamTopExtraCount) * 2 * count; // Both support ends
    if (extraCount > 0) {
      const extraSingleM = Number((ln / 3 + anchorageEachEndM).toFixed(3));
      const { effectiveRunM: effExtraM } = computeBarWithLapAndWaste(
        extraSingleM,
        commLen,
        input.beamMainDiaMm,
        48
      );
      const totalM = Number((extraCount * effExtraM * wasteFactor).toFixed(2));
      schedule.push({
        label: 'Top Support Cut Bars (L/3 Negative Moment)',
        diaMm: input.beamMainDiaMm,
        pieceCount: extraCount,
        cutLengthPerPieceM: Number(effExtraM.toFixed(2)),
        totalLinearM: totalM,
        commercialPieces: Math.ceil(totalM / commLen),
        weightKg: Number((totalM * rebarUnitWeightKgPerM(input.beamMainDiaMm)).toFixed(1)),
        nscpNote: 'NSCP 409/418 L/3 support top cut + 12db end hook',
      });
    }

    // Seismic Stirrups: 2h confinement zone at both ends (NSCP 418.6.4)
    const zoneLenM = Math.min(ln / 2, (2 * h) / 1000);
    const midLenM = Math.max(0, ln - 2 * zoneLenM);
    const s1 = Math.max(50, input.beamStirrupEndSpacingMm) / 1000;
    const s2 = Math.max(50, input.beamStirrupMidSpacingMm) / 1000;
    const stirrupsPerBeam =
      2 * (Math.floor(zoneLenM / s1) + 1) + (midLenM > 0 ? Math.max(0, Math.ceil(midLenM / s2) - 1) : 0);
    const totalStirrups = stirrupsPerBeam * count;
    const innerW = Math.max(60, b - 2 * coverMm) / 1000;
    const innerH = Math.max(80, h - 2 * coverMm) / 1000;
    const hook135 = Math.max(6 * (input.beamStirrupDiaMm / 1000), 0.075);
    const stirrupCutM = Number((2 * (innerW + innerH) + 2 * hook135).toFixed(3));
    const totalStirrupM = Number((totalStirrups * stirrupCutM * wasteFactor).toFixed(2));

    schedule.push({
      label: 'Closed Seismic Stirrups (135° Hooks)',
      diaMm: input.beamStirrupDiaMm,
      pieceCount: totalStirrups,
      cutLengthPerPieceM: Number(stirrupCutM.toFixed(2)),
      totalLinearM: totalStirrupM,
      commercialPieces: Math.ceil(totalStirrupM / commLen),
      weightKg: Number((totalStirrupM * rebarUnitWeightKgPerM(input.beamStirrupDiaMm)).toFixed(1)),
      nscpNote: `2h end zones @ ${input.beamStirrupEndSpacingMm}mm; mid @ ${input.beamStirrupMidSpacingMm}mm`,
    });
  } else if (input.elementType === 'column') {
    const H = Math.max(1.0, input.colHeightM);
    const c1 = Math.max(200, input.colWidthMm);
    const c2 = Math.max(200, input.colDepthMm);
    const coverMm = 40;
    const dbMainM = input.colMainDiaMm / 1000;
    const dowelLapM = 40 * dbMainM; // NSCP column lap splice above floor slab
    const rawColBarM = H + dowelLapM;
    const { effectiveRunM: effColBarM, spliceCount } = computeBarWithLapAndWaste(
      rawColBarM,
      commLen,
      input.colMainDiaMm,
      40
    );

    const totalMainBars = Math.max(4, Math.floor(input.colMainCount)) * count;
    const totalMainM = Number((totalMainBars * effColBarM * wasteFactor).toFixed(2));
    schedule.push({
      label: 'Vertical Longitudinal Main Bars + Dowel Splice',
      diaMm: input.colMainDiaMm,
      pieceCount: totalMainBars,
      cutLengthPerPieceM: Number(effColBarM.toFixed(2)),
      totalLinearM: totalMainM,
      commercialPieces: Math.ceil(totalMainM / commLen),
      weightKg: Number((totalMainM * rebarUnitWeightKgPerM(input.colMainDiaMm)).toFixed(1)),
      nscpNote: `Clear height + 40db dowel splice${spliceCount > 0 ? ` (+${spliceCount} extra lap)` : ''}`,
    });

    // NSCP 418.7.5 Confined length lo = max(c1, c2, H/6, 450mm)
    const loM = Math.min(H / 2, Math.max(c1 / 1000, c2 / 1000, H / 6, 0.45));
    const midHM = Math.max(0, H - 2 * loM);
    const so = Math.max(50, input.colTieConfinedSpacingMm) / 1000;
    const sc = Math.max(50, input.colTieMidSpacingMm) / 1000;
    const setsPerCol =
      2 * (Math.floor(loM / so) + 1) + (midHM > 0 ? Math.max(0, Math.ceil(midHM / sc) - 1) : 0);
    const totalTies = setsPerCol * count;

    const innerC1 = Math.max(80, c1 - 2 * coverMm) / 1000;
    const innerC2 = Math.max(80, c2 - 2 * coverMm) / 1000;
    const hook135 = Math.max(6 * (input.colTieDiaMm / 1000), 0.075);
    const outerHoopM = 2 * (innerC1 + innerC2) + 2 * hook135;
    const crosstieM = input.colIncludeCrosstie ? Math.min(innerC1, innerC2) + 2 * hook135 : 0;
    const cutPerTieSetM = Number((outerHoopM + crosstieM).toFixed(3));
    const totalTieM = Number((totalTies * cutPerTieSetM * wasteFactor).toFixed(2));

    schedule.push({
      label: input.colIncludeCrosstie
        ? 'Seismic Perimeter Hoops + Crossties (135°)'
        : 'Seismic Perimeter Hoops (135° Hooks)',
      diaMm: input.colTieDiaMm,
      pieceCount: totalTies,
      cutLengthPerPieceM: Number(cutPerTieSetM.toFixed(2)),
      totalLinearM: totalTieM,
      commercialPieces: Math.ceil(totalTieM / commLen),
      weightKg: Number((totalTieM * rebarUnitWeightKgPerM(input.colTieDiaMm)).toFixed(1)),
      nscpNote: `lo = ${loM.toFixed(2)}m end zones @ ${input.colTieConfinedSpacingMm}mm; mid @ ${input.colTieMidSpacingMm}mm`,
    });
  } else if (input.elementType === 'slab') {
    const lx = Math.max(0.5, input.slabLxM);
    const ly = Math.max(0.5, input.slabLyM);
    const coverM = 0.02;
    const dbM = input.slabMainDiaMm / 1000;
    const hookM = 12 * dbM;

    const sShort = Math.max(75, input.slabShortSpacingMm) / 1000;
    const sLong = Math.max(75, input.slabLongSpacingMm) / 1000;

    // Short span main bottom bars distributed along Ly
    const shortBarQty = (Math.ceil(ly / sShort) + 1) * count;
    const rawShortLen = Math.max(0.4, lx - 2 * coverM + 2 * hookM);
    const { effectiveRunM: effShortLen } = computeBarWithLapAndWaste(
      rawShortLen,
      commLen,
      input.slabMainDiaMm,
      48
    );
    const totalShortM = Number((shortBarQty * effShortLen * wasteFactor).toFixed(2));

    schedule.push({
      label: 'Short-Span Bottom Main Bars (Lx)',
      diaMm: input.slabMainDiaMm,
      pieceCount: shortBarQty,
      cutLengthPerPieceM: Number(effShortLen.toFixed(2)),
      totalLinearM: totalShortM,
      commercialPieces: Math.ceil(totalShortM / commLen),
      weightKg: Number((totalShortM * rebarUnitWeightKgPerM(input.slabMainDiaMm)).toFixed(1)),
      nscpNote: `20mm clear cover + 12db hooks @ ${input.slabShortSpacingMm}mm O.C.`,
    });

    // Long span distribution / two-way bars distributed along Lx
    const longBarQty = (Math.ceil(lx / sLong) + 1) * count;
    const rawLongLen = Math.max(0.4, ly - 2 * coverM + 2 * hookM);
    const { effectiveRunM: effLongLen } = computeBarWithLapAndWaste(
      rawLongLen,
      commLen,
      input.slabMainDiaMm,
      48
    );
    const totalLongM = Number((longBarQty * effLongLen * wasteFactor).toFixed(2));

    schedule.push({
      label:
        input.slabType === 'two-way'
          ? 'Long-Span Bottom Main Bars (Ly)'
          : 'Temperature & Shrinkage Bars (Ly)',
      diaMm: input.slabMainDiaMm,
      pieceCount: longBarQty,
      cutLengthPerPieceM: Number(effLongLen.toFixed(2)),
      totalLinearM: totalLongM,
      commercialPieces: Math.ceil(totalLongM / commLen),
      weightKg: Number((totalLongM * rebarUnitWeightKgPerM(input.slabMainDiaMm)).toFixed(1)),
      nscpNote: `${input.slabType === 'two-way' ? 'Two-way' : 'One-way temp'} @ ${input.slabLongSpacingMm}mm O.C.`,
    });

    if (input.slabIncludeTopSupportBars) {
      // L/4 top negative bars along both edges of short span + long span (if two-way)
      const topShortQty = shortBarQty * 2;
      const topShortCut = Number((lx * 0.25 + hookM + 0.15).toFixed(2));
      const topShortM = topShortQty * topShortCut;

      const topLongQty = input.slabType === 'two-way' ? longBarQty * 2 : 0;
      const topLongCut = Number((ly * 0.25 + hookM + 0.15).toFixed(2));
      const topLongM = topLongQty * topLongCut;

      const totalTopM = Number(((topShortM + topLongM) * wasteFactor).toFixed(2));
      const totalTopQty = topShortQty + topLongQty;
      schedule.push({
        label: 'Top Edge Support Cut Bars (L/4 Negative)',
        diaMm: input.slabMainDiaMm,
        pieceCount: totalTopQty,
        cutLengthPerPieceM: Number((totalTopM / Math.max(1, totalTopQty)).toFixed(2)),
        totalLinearM: totalTopM,
        commercialPieces: Math.ceil(totalTopM / commLen),
        weightKg: Number((totalTopM * rebarUnitWeightKgPerM(input.slabMainDiaMm)).toFixed(1)),
        nscpNote: 'NSCP 407/408 L/4 top edge strips (+150mm beam embed + hook)',
      });
    }
  } else {
    // Stairs (Inclined Waist Slab)
    const run = Math.max(0.5, input.stairRunM);
    const rise = Math.max(0.3, input.stairRiseM);
    const width = Math.max(0.6, input.stairWidthM);
    const slopedLen = Math.sqrt(run * run + rise * rise);
    const dbMainM = input.stairMainDiaMm / 1000;
    const anchorageM = 40 * dbMainM;
    const matMultiplier = input.stairDoubleMat ? 2 : 1;

    const sMain = Math.max(75, input.stairMainSpacingMm) / 1000;
    const mainCount = (Math.ceil(width / sMain) + 1) * matMultiplier * count;
    const rawMainLen = slopedLen + 2 * anchorageM;
    const { effectiveRunM: effMainLen } = computeBarWithLapAndWaste(
      rawMainLen,
      commLen,
      input.stairMainDiaMm,
      48
    );
    const totalMainM = Number((mainCount * effMainLen * wasteFactor).toFixed(2));

    schedule.push({
      label: input.stairDoubleMat
        ? 'Inclined Waist Longitudinal Bars (Double Mat)'
        : 'Inclined Waist Longitudinal Bars (Single Mat)',
      diaMm: input.stairMainDiaMm,
      pieceCount: mainCount,
      cutLengthPerPieceM: Number(effMainLen.toFixed(2)),
      totalLinearM: totalMainM,
      commercialPieces: Math.ceil(totalMainM / commLen),
      weightKg: Number((totalMainM * rebarUnitWeightKgPerM(input.stairMainDiaMm)).toFixed(1)),
      nscpNote: `Slope ${slopedLen.toFixed(2)}m + 2×40db landing anchorage @ ${input.stairMainSpacingMm}mm O.C.`,
    });

    const sTemp = Math.max(75, input.stairTempSpacingMm) / 1000;
    const tempCount = (Math.ceil(slopedLen / sTemp) + 1) * matMultiplier * count;
    const tempCutM = Number((width - 0.04 + 2 * (12 * (input.stairTempDiaMm / 1000))).toFixed(2));
    const totalTempM = Number((tempCount * tempCutM * wasteFactor).toFixed(2));

    schedule.push({
      label: 'Transverse Temperature & Step Ties',
      diaMm: input.stairTempDiaMm,
      pieceCount: tempCount,
      cutLengthPerPieceM: tempCutM,
      totalLinearM: totalTempM,
      commercialPieces: Math.ceil(totalTempM / commLen),
      weightKg: Number((totalTempM * rebarUnitWeightKgPerM(input.stairTempDiaMm)).toFixed(1)),
      nscpNote: `Width ${width.toFixed(2)}m @ ${input.stairTempSpacingMm}mm O.C. along slope`,
    });
  }

  // Group commercial rebar pieces by diameter for clean BOQ output
  const byDia = new Map<number, { pcs: number; weightKg: number; linearM: number }>();
  for (const row of schedule) {
    const existing = byDia.get(row.diaMm) ?? { pcs: 0, weightKg: 0, linearM: 0 };
    existing.pcs += row.commercialPieces;
    existing.weightKg = Number((existing.weightKg + row.weightKg).toFixed(1));
    existing.linearM = Number((existing.linearM + row.totalLinearM).toFixed(2));
    byDia.set(row.diaMm, existing);
  }

  const ts = Date.now();
  const elementLabel =
    input.elementType.charAt(0).toUpperCase() + input.elementType.slice(1);

  const lines: BoqLineItem[] = Array.from(byDia.entries()).map(([diaMm, agg], idx) => {
    const rebarLookup = lookupCatalogueMaterial(materials, {
      category: 'Steel',
      steelRole: 'rebar',
      requiredKeywords: [`${diaMm}mm`, `${diaMm} mm`],
      excludeKeywords: ['i-beam', 'w-beam', 't-beam', 'wide flange', 'channel', 'angle bar', 'plate'],
    });
    const matched = rebarLookup.item;
    const fallbackPricePerBar = Math.round(rebarUnitWeightKgPerM(diaMm) * commLen * 48);
    return {
      id: `boq-nscp-reb-${ts}-${idx}`,
      dpwhItemNo: 'Item 404(1)',
      materialId: matched?.id,
      description:
        matched?.name || `Reinforcing Bar (Rebar) ${diaMm}mm x ${commLen.toFixed(1)}m (BETA NSCP)`,
      specification:
        matched?.specification ||
        `[BETA NSCP ${elementLabel}] ${agg.linearM}m net (~${agg.weightKg} kg)`,
      supplier: matched?.supplier || 'Unlisted (Fallback CDO Rate)',
      barangay: matched?.barangay || 'Agora',
      unit: matched?.unit || `len (${commLen}m)`,
      quantity: agg.pcs,
      unitPrice: matched?.unitPrice || fallbackPricePerBar,
      wastePercent: input.wastePercent,
      catalogMissing: rebarLookup.catalogMissing,
    };
  });

  const totalWeightKg = Number(
    schedule.reduce((acc, r) => acc + r.weightKg, 0).toFixed(1)
  );
  const totalCommercialPieces = schedule.reduce((acc, r) => acc + r.commercialPieces, 0);

  return { schedule, totalWeightKg, totalCommercialPieces, lines };
}

function inferLookupOptionsForBoqLine(line: BoqLineItem): CatalogueLookupOptions | null {
  const itemNo = (line.dpwhItemNo || '').toLowerCase();
  const text = `${line.description || ''} ${line.specification || ''}`.toLowerCase();

  // Concrete & Mortar Cement
  if (itemNo.includes('405(1)') || (text.includes('cement') && !text.includes('hollow block'))) {
    const isPozzolan = text.includes('pozzolan') || text.includes('type ip') || text.includes('c595');
    return {
      category: 'Cement',
      preferredCodes: [isPozzolan ? 'CEM-40-IP' : 'CEM-40-T1'],
      preferredKeywords: isPozzolan
        ? ['pozzolan', 'type ip', 'c595', 'pns 63', 'portland']
        : ['portland', 'type i', 'c150', 'pns 07'],
    };
  }

  // Fine / Plaster Sand
  if (itemNo.includes('405(2)') || itemNo.includes('1027(2)') || text.includes('sand')) {
    const isPlaster = text.includes('bistay') || text.includes('plaster') || text.includes('screened');
    return {
      category: 'Aggregates',
      preferredCodes: [isPlaster ? 'AGG-SND-PL' : 'AGG-SND-S1'],
      requiredKeywords: isPlaster
        ? ['sand', 'bistay', 'plaster', 'fine']
        : ['sand', 's1', 'fine aggregate', 'concreting'],
      excludeKeywords: ['gravel', '3/4', 'coarse'],
    };
  }

  // Coarse Gravel
  if (itemNo.includes('405(3)') || text.includes('gravel')) {
    return {
      category: 'Aggregates',
      preferredCodes: ['AGG-GRV-34'],
      requiredKeywords: ['gravel', '3/4', 'crushed', 'coarse', '#57', '#67', '19mm', '20mm'],
      excludeKeywords: ['sand'],
    };
  }

  // CHB Blocks
  if (itemNo.includes('1046') || text.includes('chb') || text.includes('hollow block')) {
    const chbSize =
      text.includes('6"') || text.includes('150mm')
        ? 6
        : text.includes('4"') || text.includes('100mm')
        ? 4
        : 5;
    const sizeMm = chbSize === 4 ? '100mm' : chbSize === 5 ? '125mm' : '150mm';
    return {
      category: 'Blocks',
      preferredCodes: [CHB_SPECS[chbSize].materialCode],
      requiredKeywords: [`${chbSize}"`, `${chbSize} inch`, sizeMm, 'chb', 'hollow block'],
      preferredKeywords: [`${chbSize}"`, sizeMm],
    };
  }

  // Rebar Steel
  if (
    itemNo.includes('404') ||
    text.includes('rebar') ||
    text.includes('reinforcing bar') ||
    text.includes('reinforcing steel')
  ) {
    const diaMatch = text.match(/\b(10|12|16|20|25|28|32)\s*mm\b/);
    const dia = diaMatch ? Number(diaMatch[1]) : 10;
    return {
      category: 'Steel',
      steelRole: 'rebar',
      preferredCodes: dia === 10 ? ['REB-10-G33'] : undefined,
      requiredKeywords: [`${dia}mm`, `${dia} mm`],
      excludeKeywords: ['i-beam', 'w-beam', 't-beam', 'wide flange', 'channel', 'angle bar', 'plate'],
    };
  }

  // Structural Steel Elements
  if (
    text.includes('i-beam') ||
    text.includes('w-beam') ||
    text.includes('wide flange') ||
    text.includes('angle bar') ||
    text.includes('channel')
  ) {
    return {
      category: 'Steel',
      steelRole: 'structural',
      requiredKeywords: ['i-beam', 'w-beam', 'wide flange', 'angle', 'channel', 'structural'],
    };
  }

  // Formworks Plywood / Formboard
  if (
    text.includes('phenolic') ||
    text.includes('formboard') ||
    text.includes('plywood')
  ) {
    const is18 = text.includes('18mm') || text.includes('3/4');
    return {
      category: 'Plywood',
      preferredKeywords: is18
        ? ['18mm', '3/4', 'phenolic', 'formboard']
        : ['12mm', '1/2', 'marine', 'formwork'],
    };
  }

  // Formwork / Staging Lumber
  if (text.includes('lumber') || text.includes('2x3') || text.includes('2x4') || text.includes('2" x')) {
    const is2x3 = text.includes('2x3') || text.includes('2" x 3"');
    return {
      category: 'Lumber',
      preferredKeywords: is2x3
        ? ['2" x 3"', '2x3', '2 x 3', 'coco', 'good lumber']
        : ['2" x 4"', '2x4', '2 x 4', 'good lumber', 'apitong'],
    };
  }

  // Common Wire Nails
  if (text.includes('nail')) {
    return {
      category: 'Fasteners',
      requiredKeywords: ['nail', 'cw nail', 'common wire'],
    };
  }

  return null;
}

export function refreshBoqLineLookups(
  items: BoqLineItem[],
  materials: MaterialItem[]
): {
  items: BoqLineItem[];
  matchedCount: number;
  missingCount: number;
  updatedCount: number;
} {
  let matchedCount = 0;
  let missingCount = 0;
  let updatedCount = 0;

  const refreshed = items.map((line) => {
    const existingMat = line.materialId
      ? materials.find((m) => m.id === line.materialId)
      : undefined;

    if (existingMat && existingMat.inStock) {
      matchedCount += 1;
      const changed =
        existingMat.unitPrice !== line.unitPrice ||
        existingMat.supplier !== line.supplier ||
        existingMat.barangay !== line.barangay ||
        existingMat.name !== line.description ||
        Boolean(line.catalogMissing);
      if (changed) updatedCount += 1;
      return {
        ...line,
        materialId: existingMat.id,
        description: existingMat.name,
        specification: existingMat.specification,
        supplier: existingMat.supplier,
        barangay: existingMat.barangay,
        unit: existingMat.unit,
        unitPrice: existingMat.unitPrice,
        catalogMissing: false,
      };
    }

    const inferred = inferLookupOptionsForBoqLine(line);
    if (inferred) {
      const lookup = lookupCatalogueMaterial(materials, inferred);
      if (!lookup.catalogMissing && lookup.item) {
        const nextMat = lookup.item;
        matchedCount += 1;
        updatedCount += 1;
        return {
          ...line,
          materialId: nextMat.id,
          description: nextMat.name,
          specification: nextMat.specification,
          supplier: nextMat.supplier,
          barangay: nextMat.barangay,
          unit: nextMat.unit,
          unitPrice: nextMat.unitPrice,
          catalogMissing: false,
        };
      }
      missingCount += 1;
      if (!line.catalogMissing) updatedCount += 1;
      return {
        ...line,
        materialId: undefined,
        catalogMissing: true,
      };
    }

    // Custom / uncategorized field row: check exact name match in catalogue
    const exactByName = materials.find(
      (m) => m.name.trim().toLowerCase() === line.description.trim().toLowerCase() && m.inStock
    );
    if (exactByName) {
      matchedCount += 1;
      updatedCount += 1;
      return {
        ...line,
        materialId: exactByName.id,
        description: exactByName.name,
        specification: exactByName.specification,
        supplier: exactByName.supplier,
        barangay: exactByName.barangay,
        unit: exactByName.unit,
        unitPrice: exactByName.unitPrice,
        catalogMissing: false,
      };
    }

    if (line.catalogMissing) {
      missingCount += 1;
    }
    return line;
  });

  return { items: refreshed, matchedCount, missingCount, updatedCount };
}

export function isBoqLineAvailableInMarket(
  line: BoqLineItem,
  materials: MaterialItem[]
): { available: boolean; reason?: string; matchedMaterial?: MaterialItem } {
  if (line.quantity <= 0 || line.unitPrice <= 0) {
    return { available: false, reason: 'Zero quantity or unpriced item' };
  }
  if (line.catalogMissing) {
    return { available: false, reason: 'Not found in live CDO catalogue' };
  }
  if (line.materialId) {
    const matched = materials.find((m) => m.id === line.materialId);
    if (!matched) {
      return { available: false, reason: 'Removed from live CDO catalogue' };
    }
    if (!matched.inStock) {
      return {
        available: false,
        reason: 'Currently out of stock at depot',
        matchedMaterial: matched,
      };
    }
    return { available: true, matchedMaterial: matched };
  }

  const byName = materials.find(
    (m) => m.name.trim().toLowerCase() === line.description.trim().toLowerCase()
  );
  if (!byName) {
    return { available: false, reason: 'Custom field item (not in supplier index)' };
  }
  if (!byName.inStock) {
    return {
      available: false,
      reason: 'Currently out of stock at depot',
      matchedMaterial: byName,
    };
  }
  return { available: true, matchedMaterial: byName };
}


