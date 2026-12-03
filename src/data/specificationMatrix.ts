import type { MaterialCategory } from '../types/slate';

export type SpecInstitute =
  | 'ASTM'
  | 'ACI'
  | 'AISC'
  | 'NSCP'
  | 'JIS'
  | 'PNS'
  | 'DPWH'
  | 'PEC'
  | 'NEC'
  | 'UL'
  | 'IEC'
  | 'AWWA'
  | 'NSF'
  | 'NPCP'
  | 'ISO';

export interface SpecInstituteMeta {
  id: SpecInstitute;
  name: string;
}

export const SPEC_INSTITUTES: readonly SpecInstituteMeta[] = [
  { id: 'ASTM', name: 'ASTM International' },
  { id: 'ACI', name: 'American Concrete Institute' },
  { id: 'AISC', name: 'American Institute of Steel Construction' },
  { id: 'NSCP', name: 'National Structural Code of the Philippines' },
  { id: 'JIS', name: 'Japanese Industrial Standards' },
  { id: 'PNS', name: 'Philippine National Standards' },
  { id: 'DPWH', name: 'DPWH Standard Specifications' },
  { id: 'PEC', name: 'Philippine Electrical Code (IIEE)' },
  { id: 'NEC', name: 'National Electrical Code (NFPA 70)' },
  { id: 'UL', name: 'Underwriters Laboratories (UL)' },
  { id: 'IEC', name: 'International Electrotechnical Commission' },
  { id: 'AWWA', name: 'American Water Works Association' },
  { id: 'NSF', name: 'NSF International (Potable Water & Piping)' },
  { id: 'NPCP', name: 'Revised National Plumbing Code of the Philippines' },
  { id: 'ISO', name: 'International Organization for Standardization' },
];

export interface SpecQuestionItem {
  id: string;
  question: string;
  hint: string;
  inputType: 'select';
  options: readonly string[];
}

export type CategorySpecMatrix = Record<
  MaterialCategory,
  Record<SpecInstitute, readonly SpecQuestionItem[]>
>;

function qSelect(
  id: string,
  question: string,
  hint: string,
  options: readonly string[]
): SpecQuestionItem {
  return { id, question, hint, inputType: 'select', options };
}

export const SPECIFICATION_MATRIX: CategorySpecMatrix = {
  Cement: {
    ASTM: [
      qSelect(
        'cem-astm-type',
        'ASTM Cement Classification',
        'ASTM C150 covers Portland; C595 covers Blended Pozzolan; C1157 covers Performance Hydraulic.',
        [
          'ASTM C150 Type I (Ordinary Portland)',
          'ASTM C150 Type II / V (Sulfate Resistant)',
          'ASTM C595 Type IP (Portland-Pozzolan)',
          'ASTM C1157 Type GU (General Use)',
        ]
      ),
      qSelect(
        'cem-astm-strength',
        '28-Day Mortar Cube Compressive Strength Tier',
        'ASTM C150 Type I minimum 28-day compressive strength is 28.0 MPa.',
        [
          '>= 42.5 MPa (High-Strength Grade)',
          '32.5 – 42.4 MPa (Standard Structural Grade)',
          '28.0 – 32.4 MPa (ASTM C150 Minimum Compliant)',
          'Below 28.0 MPa (Masonry / Non-Structural)',
        ]
      ),
      qSelect(
        'cem-astm-setting',
        'Vicat Initial & Final Setting Time Range',
        'Standard ASTM requirement: initial set >= 45 min, final set <= 375 min.',
        [
          'Normal Set (Initial 60–180 min / Final <= 375 min)',
          'Extended / Hot-Weather Set (Initial >= 90 min / Final <= 375 min)',
          'Rapid / Early Set (Initial 45–60 min / Final <= 240 min)',
        ]
      ),
      qSelect(
        'cem-astm-soundness',
        'Autoclave Expansion & Loss on Ignition (LOI) Limit',
        'ASTM C150 limit: autoclave expansion <= 0.80%, LOI <= 3.0%.',
        [
          '<= 0.20% Expansion / <= 2.0% LOI (Premium Low-Alkali)',
          '<= 0.80% Expansion / <= 3.0% LOI (ASTM C150 Compliant)',
          '<= 0.80% Expansion / <= 5.0% LOI (Blended Type IP)',
        ]
      ),
    ],
    ACI: [
      qSelect(
        'cem-aci-318',
        'ACI 318 Structural Concrete Exposure Class Duty',
        'ACI 318 exposure classes define suitability for moist, coastal sulfate, or structural pours.',
        [
          'Normal Structural (Class F0 / S0 / C0)',
          'Moderate Sulfate / Coastal (Class S1 / C1)',
          'Severe Sulfate / Marine (Class S2 / S3)',
        ]
      ),
      qSelect(
        'cem-aci-wcr',
        'Target Maximum Water-Cementitious Ratio (w/c)',
        'ACI 318 caps structural concrete w/c typically at 0.40–0.50 depending on exposure.',
        [
          '<= 0.40 (High-Durability / Marine)',
          '0.45 (Structural Frame / Slab)',
          '0.50 – 0.55 (General Non-Exposed Concrete)',
        ]
      ),
    ],
    AISC: [],
    NSCP: [
      qSelect(
        'cem-nscp-403',
        'NSCP Section 419 Approved Structural Application',
        'NSCP 2015 Section 419 governs structural concrete cementitious materials.',
        [
          'Special Moment Resisting Frames & Columns',
          'Footings, Slabs-on-Grade & Beams',
          'Non-Structural Masonry & Plastering Only',
        ]
      ),
      qSelect(
        'cem-nscp-chloride',
        'Water-Soluble Chloride Ion Content Limit',
        'NSCP limits chloride content <= 0.15% for reinforced concrete in moist conditions.',
        [
          '<= 0.05% Cl- (Prestressed / Marine Grade)',
          '<= 0.15% Cl- (NSCP Reinforced Concrete Compliant)',
          '<= 0.30% Cl- (Dry Interior / Plain Concrete Only)',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'cem-jis-grade',
        'JIS R 5210 / R 5211 Cement Grade',
        'JIS R 5210 defines Portland classes; R 5211 defines Pozzolan/Fly-Ash blended classes.',
        [
          'JIS R 5210 Normal Portland',
          'JIS R 5210 High-Early-Strength',
          'JIS R 5211 Portland Pozzolan Class B',
        ]
      ),
      qSelect(
        'cem-jis-fineness',
        'Blaine Specific Surface Fineness Tier',
        'JIS R 5210 Normal Portland minimum Blaine fineness is >= 2,500 cm2/g.',
        [
          '>= 3,500 cm2/g (High Fineness / Early Gain)',
          '3,000 – 3,499 cm2/g (Standard Structural)',
          '2,500 – 2,999 cm2/g (JIS Minimum Compliant)',
        ]
      ),
      qSelect(
        'cem-jis-so3',
        'SO3 & MgO Chemical Composition Compliance',
        'JIS R 5210 limits SO3 <= 3.0%–3.5% and MgO <= 5.0%.',
        [
          'SO3 <= 3.0% & MgO <= 3.0% (Low-Magnesia)',
          'SO3 <= 3.5% & MgO <= 5.0% (JIS R 5210 Compliant)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'cem-pns-std',
        'DTI-BPS Philippine National Standard',
        'PNS 07 covers Portland Cement; PNS 63 covers Pozzolan Cement.',
        [
          'PNS 07 (Ordinary Portland Cement)',
          'PNS 63 (Portland-Pozzolan Blended)',
          'PNS ASTM C1157 (Hydraulic Cement)',
        ]
      ),
      qSelect(
        'cem-pns-mark',
        'DTI-BPS PS / ICC Certification Status',
        'Mandatory DTI Bureau of Philippine Standards product certification mark.',
        [
          'Active DTI-BPS PS Mark (Domestic Plant Certified)',
          'Active DTI-BPS ICC Sticker (Imported Certified)',
          'Mill Batch Certified (Pending Sticker Verification)',
        ]
      ),
      qSelect(
        'cem-pns-weight',
        'Packaging Format & Net Bag Tolerance',
        'Standard commercial Philippine cement bag is 40 kg (+/- 0.8 kg tolerance).',
        [
          '40 kg Bag (+/- 0.5 kg Precision Filled)',
          '40 kg Bag (+/- 0.8 kg PNS Standard Tolerance)',
          '1-Metric-Ton Bulk Jumbo Bag / Silo Bulk',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'cem-dpwh-700',
        'DPWH Item 700 / 405 Concrete Class Eligibility',
        'DPWH Item 700 governs hydraulic cement used in Item 405 Structural Concrete.',
        [
          'Class AA / A (4000–3000 psi Structural)',
          'Class B / C (2400 psi Footing & Curbs)',
          'Class P (4500+ psi Precast / Pavement)',
        ]
      ),
      qSelect(
        'cem-dpwh-source',
        'DPWH BRS Mill Certificate & Plant Accreditation',
        'Required traceability reference for DPWH project material approval.',
        [
          'DPWH BRS Accredited Plant + Current Mill Test Cert',
          'Third-Party Lab Tested Lot (BRS / ASTM C150)',
          'Commercial Depot Stock (No BRS Lot Cert)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Steel: {
    ASTM: [
      qSelect(
        'stl-astm-grade',
        'ASTM Steel Grade Designation',
        'A615/A706 covers reinforcing bars (rebar); A36/A572/A992 cover structural steel sections.',
        [
          'ASTM A615 Grade 40 (275 MPa Rebar)',
          'ASTM A615 Grade 60 (415 MPa Rebar)',
          'ASTM A706 Grade 60 (Weldable Seismic Rebar)',
          'ASTM A36 (250 MPa Structural Carbon Steel)',
          'ASTM A992 / A572 Gr. 50 (345 MPa Structural)',
        ]
      ),
      qSelect(
        'stl-astm-yield',
        'Verified Mill Yield (Fy) & Tensile (Fu) Tier',
        'Values verified from mill certificate or UTM laboratory break.',
        [
          'Fy >= 415 MPa / Fu >= 620 MPa (Grade 60 / High-Tensile)',
          'Fy >= 345 MPa / Fu >= 450 MPa (Grade 50 Structural)',
          'Fy >= 275 MPa / Fu >= 485 MPa (Grade 40 Intermediate)',
          'Fy >= 250 MPa / Fu >= 400 MPa (A36 / Grade 33 Mild)',
        ]
      ),
      qSelect(
        'stl-astm-elong',
        '180-Degree Cold-Bend & Elongation Compliance',
        'ASTM A615 Grade 60 typically requires >= 7%–9% elongation depending on bar diameter.',
        [
          'Passed 180° Bend / >= 12% Elongation (Seismic Ductile)',
          'Passed 180° Bend / 7%–11% Elongation (ASTM Compliant)',
          'Passed 90° Structural Bend Only',
        ]
      ),
    ],
    ACI: [],
    AISC: [
      qSelect(
        'stl-aisc-profile',
        'Steel Bar or Structural Section Profile',
        'Identify whether this item is a reinforcing bar, merchant bar, or AISC rolled/built-up section.',
        [
          'Reinforcing Bar (Rebar)',
          'Wide-Flange / I-Beam (W / S / IPE Section)',
          'T-Beam / Structural Tee (WT)',
          'Channel / Angle Bar (C / L Section)',
          'Hollow Structural Section (Square / Rect Tube)',
          'Flat Bar / Structural Steel Plate',
        ]
      ),
      qSelect(
        'stl-aisc-strength',
        'Nominal Yield Strength Class (Fy)',
        'Standard AISC/structural nominal yield strengths range from 230 MPa to 415+ MPa.',
        [
          '~230–250 MPa (Grade 33 / A36 Mild Structural)',
          '~275 MPa (Grade 40 Intermediate)',
          '~345 MPa (Grade 50 / A992 High-Strength)',
          '~415 MPa (Grade 60 High-Yield)',
        ]
      ),
      qSelect(
        'stl-aisc-dim',
        'Standard Size / Thickness & Section Weight Class',
        'Select the bar diameter range or structural section weight series.',
        [
          'Small Rebar (10mm – 12mm / 0.617–0.888 kg/m)',
          'Medium Rebar (16mm – 20mm / 1.578–2.466 kg/m)',
          'Heavy Rebar (25mm – 36mm / 3.853–7.990 kg/m)',
          'Light Structural Section / Angle (< 20 kg/m)',
          'Medium / Heavy Rolled Section (>= 20 kg/m)',
          'Plate / Sheet Gauge (3mm – 25mm Thickness)',
        ]
      ),
      qSelect(
        'stl-aisc-weld',
        'AISC 360 Connection & Weldability Qualification',
        'Low carbon equivalent (<= 0.55%) is required for field welding without preheat issues.',
        [
          'Yes — Weldable & Bolted Connections',
          'Bolted Connections Only (Non-Weldable Carbon)',
          'Mechanical Lap / Tied Rebar Assembly Only',
        ]
      ),
    ],
    NSCP: [
      qSelect(
        'stl-nscp-421',
        'NSCP Seismic Zone 4 Moment Frame Compliance',
        'NSCP Section 421 requires controlled actual-to-specified yield ratio and weldability.',
        [
          'Yes — Seismic Zone 4 Special Moment Frame Compliant',
          'Intermediate / Gravity Frame Only',
          'Non-Structural / Secondary Ties Only',
        ]
      ),
      qSelect(
        'stl-nscp-ratio',
        'Tensile-to-Yield Ratio (Fu / Fy) Verification',
        'NSCP seismic rebar requires Fu / Fy >= 1.25 and actual Fy within specified overstrength limit.',
        [
          'Fu / Fy >= 1.25 & Fy <= Fy_spec + 125 MPa (Zone 4 Compliant)',
          'Fu / Fy 1.15 – 1.24 (Gravity / Non-Seismic Frame)',
          'Standard Mill Tolerance (Non-Seismic Verified)',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'stl-jis-grade',
        'JIS Structural or Reinforcing Steel Grade',
        'JIS G 3112 covers SD rebar; JIS G 3101 covers SS400 rolled sections.',
        [
          'JIS G 3112 SD295A / SD295B',
          'JIS G 3112 SD345',
          'JIS G 3112 SD390',
          'JIS G 3101 SS400 (Structural)',
          'JIS G 3106 SM490 (Weldable Structural)',
        ]
      ),
      qSelect(
        'stl-jis-mass',
        'Linear Weight Variance Tolerance (JIS G 3112)',
        'JIS G 3112 tolerances range between +/- 3.5% and +/- 6.0% depending on bar size.',
        [
          'Full Weight (+/- 3.5% Heavy Bar Tolerance)',
          'Standard Weight (+/- 5.0% Medium Bar Tolerance)',
          'Light Tolerance (+/- 6.0% Small Bar Tolerance)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'stl-pns-49',
        'PNS 49 Reinforcing Bar Grade & Color Marking',
        'PNS 49 defines Grade 230 (white), Grade 275 (yellow), and Grade 415 (green/red) weldable bars.',
        [
          'PNS 49 Grade 230 (Structural / White)',
          'PNS 49 Grade 275 (Intermediate / Yellow)',
          'PNS 49 Grade 415 (High-Tensile / Green)',
          'PNS 49 Grade 415W (Weldable / Red)',
        ]
      ),
      qSelect(
        'stl-pns-mark',
        'Mill Embossment & DTI-BPS PS License Status',
        'Every PNS rebar carries rolled bar diameter, grade line, and manufacturer mark.',
        [
          'Embossed Size + Grade Line + Active BPS PS Mark',
          'Embossed Size + Active BPS ICC Import Clearance',
          'Commercial Non-Embossed / Cut-to-Length Stock',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'stl-dpwh-404',
        'DPWH Standard Specification Item',
        'Item 404 covers Reinforcing Steel; Item 403 covers Structural Metalwork.',
        [
          'DPWH Item 404 (Reinforcing Steel)',
          'DPWH Item 403 (Structural Steelwork)',
          'DPWH Item 710 (Wire / Mesh / Prestressing)',
        ]
      ),
      qSelect(
        'stl-dpwh-utm',
        'DPWH Region X / Third-Party UTM Lab Approval',
        'DPWH requires sampled bars to pass tensile & bend tests before placement.',
        [
          'Passed DPWH BRS / Region X UTM Tensile & Bend Test',
          'Passed Accredited Third-Party UTM Laboratory Test',
          'Mill Test Certificate Only (Pending Field Sample)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Aggregates: {
    ASTM: [
      qSelect(
        'agg-astm-c33',
        'ASTM C33 Gradation Size Classification',
        'Fine aggregate passes 3/8" sieve; coarse #57/#67/#8 cover common concrete crushed sizes.',
        [
          'ASTM C33 Fine Sand (S1 Concrete Sand)',
          'ASTM C33 Size #57 (25mm–4.75mm Gravel)',
          'ASTM C33 Size #67 (19mm / 3/4" Crushed)',
          'ASTM C33 Size #8 (9.5mm / 3/8" Pea Gravel)',
        ]
      ),
      qSelect(
        'agg-astm-la',
        'Los Angeles (LA) Abrasion Loss Class',
        'ASTM C33 caps LA abrasion wear loss at <= 50% (<= 40% for heavy pavement/DPWH).',
        [
          '<= 25% Loss (Hard Basalt / Heavy Pavement Grade)',
          '26% – 40% Loss (DPWH Structural Concrete Compliant)',
          '41% – 50% Loss (ASTM C33 General Concrete Limit)',
        ]
      ),
      qSelect(
        'agg-astm-fines',
        'Material Finer Than #200 (0.075mm) Sieve',
        'Washed concrete sand must be <= 3%–5%; crushed gravel <= 1% passing #200.',
        [
          '<= 1.0% Passing #200 (Washed Crushed Coarse Stone)',
          '<= 3.0% Passing #200 (Washed Structural Concrete Sand)',
          '3.1% – 5.0% Passing #200 (General Masonry / Plaster Sand)',
        ]
      ),
    ],
    ACI: [
      qSelect(
        'agg-aci-sg',
        'SSD Bulk Specific Gravity & Absorption Class',
        'ACI 211 mix design requires SSD specific gravity (typically 2.55–2.75) and absorption.',
        [
          'SG 2.65–2.75 / Absorption <= 1.5% (Dense Basalt/River)',
          'SG 2.55–2.64 / Absorption 1.6%–2.5% (Standard Normal)',
          'SG < 2.55 / Absorption > 2.5% (Porous / Lightweight)',
        ]
      ),
      qSelect(
        'agg-aci-asr',
        'Alkali-Silica Reactivity (ASR) Screening',
        'ACI 221 prevents expansive gel cracking in wet tropical concrete.',
        [
          'Yes — Non-Reactive (Passed ASTM C1260 / C289)',
          'Petrographic Examination Only',
        ]
      ),
    ],
    AISC: [],
    NSCP: [
      qSelect(
        'agg-nscp-max',
        'Nominal Maximum Aggregate Size (NMAS)',
        'NSCP 403 limits max aggregate <= 3/4 clear rebar spacing and <= 1/5 narrow form width.',
        [
          '3/4 inch (19mm — Standard Columns/Beams)',
          '3/8 inch (9.5mm — Congested Seismic Joints)',
          '1 inch (25mm — Footings & Mass Concrete)',
          'Fine Sand (< 4.75mm)',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'agg-jis-5005',
        'JIS A 5005 Oven-Dry Particle Density Class',
        'JIS A 5005 specifies dry density >= 2.50 g/cm3 for crushed structural concrete stone.',
        [
          '>= 2.65 g/cm3 (High-Density Structural Rock)',
          '2.50 – 2.64 g/cm3 (JIS A 5005 Compliant)',
          '2.30 – 2.49 g/cm3 (General Fill / Non-Structural)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'agg-pns-18',
        'PNS 18 Concrete Aggregate Source Classification',
        'Philippine National Standard for washed river vs crushed basalt/limestone aggregates.',
        [
          'Washed River Sand / Gravel',
          'Crushed Basalt / Hard Rock Aggregate',
          'Blended Road Sub-Base / Base Course',
        ]
      ),
      qSelect(
        'agg-pns-moisture',
        'Stockpile Surface Moisture Condition at Dispatch',
        'Helps batching crews adjust mixing water.',
        [
          'Oven / Sun-Dried (< 1.0% Moisture)',
          'SSD / Damp Stockpile (1.5% – 4.0% Moisture)',
          'Freshly Washed / Wet (> 4.0% Moisture)',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'agg-dpwh-item',
        'DPWH Aggregate Item Specification',
        'Item 405 covers concrete aggregates; Items 200/201 cover road sub-base and base course.',
        [
          'DPWH Item 405 (Structural Concrete Aggregate)',
          'DPWH Item 311 (PCCP Concrete Aggregate)',
          'DPWH Item 200 / 201 (Subbase / Base Course)',
        ]
      ),
      qSelect(
        'agg-dpwh-pi',
        'Plasticity Index (PI) & Sulfate Soundness Compliance',
        'DPWH Item 200/201 requires PI <= 6%–12%; concrete aggregate soundness loss <= 12%.',
        [
          'Non-Plastic (PI = 0) / Soundness Loss <= 6%',
          'PI <= 6% / Soundness Loss <= 12% (DPWH Compliant)',
          'PI 7% – 12% (Subbase Course Limit)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Blocks: {
    ASTM: [
      qSelect(
        'blk-astm-type',
        'ASTM C90 / C129 Masonry Classification',
        'ASTM C90 requires >= 13.1 MPa (1,900 psi) net area compressive strength.',
        [
          'ASTM C90 Load-Bearing CHB (>= 13.1 MPa)',
          'ASTM C129 Non-Load-Bearing Partition (>= 4.14 MPa)',
        ]
      ),
      qSelect(
        'blk-astm-size',
        'Nominal Block Thickness & Modular Dimension',
        'Standard Philippine CHB modular face is 200mm x 400mm (12.5 pcs/sq.m).',
        [
          '4" (100mm x 200mm x 400mm)',
          '5" (125mm x 200mm x 400mm)',
          '6" (150mm x 200mm x 400mm)',
          '8" (200mm x 200mm x 400mm)',
        ]
      ),
      qSelect(
        'blk-astm-comp',
        '3-Unit Sample Compressive Strength Tier',
        'Select tested crushing machine compressive strength tier.',
        [
          '>= 1,900 psi (13.1 MPa — ASTM C90 Load-Bearing)',
          '1,000 – 1,899 psi (6.9–13.0 MPa — Heavy Infill)',
          '600 – 999 psi (4.14–6.8 MPa — Standard Non-Load Bearing)',
          '350 – 599 psi (2.4–4.1 MPa — Light Partition Only)',
        ]
      ),
    ],
    ACI: [
      qSelect(
        'blk-aci-shell',
        'Minimum Face-Shell Thickness & Core Cell Alignment',
        'ACI 530 / ASTM C90 requires >= 19mm–25mm face shell depending on width for grout cells.',
        [
          '>= 25mm Face Shell / Aligned 3-Core Grout Cells',
          '19mm – 24mm Face Shell / Standard 3-Core Cells',
          '< 19mm Thin-Wall Partition Unit',
        ]
      ),
    ],
    AISC: [],
    NSCP: [
      qSelect(
        'blk-nscp-ch7',
        'NSCP Chapter 7 Masonry Wall Duty',
        'Structural exterior walls require higher compressive psi and vertical/horizontal rebar grouting.',
        [
          'Reinforced Structural Shear / Bearing Wall',
          'Reinforced Infill / Exterior Perimeter Wall',
          'Interior Non-Structural Partition Only',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'blk-jis-5406',
        'JIS A 5406 Concrete Block Strength Class',
        'JIS Type A = 4 MPa, Type B = 6 MPa, Type C = 8 MPa gross compressive strength.',
        ['JIS Type A (~4 MPa)', 'JIS Type B (~6 MPa)', 'JIS Type C (~8+ MPa)']
      ),
    ],
    PNS: [
      qSelect(
        'blk-pns-compaction',
        'Compaction Method & Curing Duration',
        'Machine vibro-compacted blocks cured >= 14–28 days achieve uniform density.',
        [
          'Machine Vibro-Compacted (28-Day Cured)',
          'Machine Vibro-Compacted (14-Day Cured)',
          'Manual / Semi-Mechanized Yard Press',
        ]
      ),
      qSelect(
        'blk-pns-abs',
        'Water Absorption & Unit Weight Class',
        'Standard PNS/ASTM normal-weight blocks absorb <= 208 kg/m3.',
        [
          'Normal Weight (<= 208 kg/m3 Absorption)',
          'Medium Weight (<= 240 kg/m3 Absorption)',
          'Lightweight Aggregate Block (<= 288 kg/m3)',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'blk-dpwh-1046',
        'DPWH Item 704 / 1046 Lot Compressive Approval',
        'DPWH Item 1046 requires certified lot compressive testing prior to masonry erection.',
        [
          'Passed DPWH 3-Unit Lot Test (>= 700 psi Non-Load Bearing)',
          'Passed DPWH 3-Unit Lot Test (>= 1,000 psi Load Bearing)',
          'Plant Batch Certified (Pending Project Sampling)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Lumber: {
    ASTM: [
      qSelect(
        'lum-astm-grade',
        'ASTM D245 Structural Visual Grade',
        'Visual grading checks knot size, wane, splits, and slope of grain.',
        [
          'Select Structural (Highest Framing Grade)',
          'No. 1 Structural Framing',
          'No. 2 Standard Framing',
          'Utility / Temporary Formwork Only',
        ]
      ),
      qSelect(
        'lum-astm-mc',
        'Pin-Meter Moisture Content (MC%) Tier',
        'ASTM defines Kiln-Dried (KD) framing lumber as <= 19% moisture content.',
        [
          '<= 15% MC (Kiln-Dried Interior / Joinery Grade)',
          '16% – 19% MC (Kiln-Dried Framing Lumber)',
          '20% – 25% MC (Air-Dried Structural)',
          '> 25% MC (Green / Unseasoned Formwork)',
        ]
      ),
    ],
    ACI: [
      qSelect(
        'lum-aci-347',
        'ACI 347 Concrete Formwork & Shoring Rating',
        'Requires straight grain and checked allowable bending/compression under wet concrete.',
        [
          'Yes — Heavy Shoring & Joist Formwork',
          'Light Edge Formwork / Bracing Only',
          'No — Finish Carpentry / Millwork Only',
        ]
      ),
    ],
    AISC: [],
    NSCP: [
      qSelect(
        'lum-nscp-ch6',
        'NSCP Chapter 6 Philippine Timber Strength Group',
        'NSCP classifies Yakal/Molave (High), Apitong/Narra (Medium), Mahogany/Gmelina (Low).',
        [
          'High Strength Group (e.g. Yakal / Ipil)',
          'Medium Strength Group (e.g. Apitong / Guijo / Tanguile)',
          'Moderately Low Strength Group (e.g. Gmelina / Pine)',
          'Temporary / Coco Lumber Formwork',
        ]
      ),
      qSelect(
        'lum-nscp-fb',
        'NSCP Table 602 Allowable Bending Stress (Fb) Class',
        'NSCP Table 602 lists stress ratings for structural roof trusses and beams.',
        [
          'Fb >= 20.0 MPa (High-Strength Truss & Girder)',
          'Fb 14.0 – 19.9 MPa (Medium Structural Rafter/Purlin)',
          'Fb 9.0 – 13.9 MPa (Light Partition & Ceiling Framing)',
          'Non-Structural / Formwork Only',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'lum-jis-plane',
        'Surfacing Finish & Straightness Check',
        'S4S = Surfaced 4 Sides; Rough Sawn = unplaned framing lumber.',
        ['S4S (Planed 4 Sides, Straight)', 'S2S (Planed 2 Sides)', 'Rough Sawn (Unplaned)']
      ),
    ],
    PNS: [
      qSelect(
        'lum-pns-species',
        'Timber Species & DENR Origin Category',
        'Verify legitimate DENR-compliant species and plantation source.',
        [
          'Plantation Hardwood (Gmelina / Mahogany / Falcata)',
          'Imported Structural Softwood (Radiata / Southern Yellow Pine)',
          'Certified Tropical Hardwood (Apitong / Yakal / Guijo)',
          'Coco Lumber (Formwork / Temporary Scaffolds)',
        ]
      ),
      qSelect(
        'lum-pns-treat',
        'Anti-Termite / Preservative Treatment',
        'Pressure-treated or kiln-treated timber resists subterranean termites in CDO.',
        [
          'Pressure-Treated (CCA / ACQ / Boron)',
          'Surface Applied Wood Preservative (Solignum)',
          'Untreated Natural Wood',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'lum-dpwh-1003',
        'DPWH Item 713 / 1003 Soundness & Dressing Tolerance',
        'Lumber must be free from rot, active pinholes, and large loose knots.',
        [
          'Sound Heartwood — Full Nominal / S4S Tolerance Passed',
          'Sound Commercial — Minor Tight Knots Allowed',
          'Temporary Formwork Grade Only',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Plywood: {
    ASTM: [
      qSelect(
        'ply-astm-grade',
        'Veneer Face / Back Structural Grade',
        'A/B faces are smooth architectural; C/D faces are structural sheathing.',
        [
          'B/B Smooth Formwork / Architectural',
          'C/C Exterior Sheathing',
          'C/D Structural Roof/Floor Sheathing',
        ]
      ),
      qSelect(
        'ply-astm-glue',
        'ASTM Adhesive Bondline Classification',
        'Exterior phenolic glue resists wet concrete pours and exterior moisture.',
        [
          'Phenolic Waterproof Exterior (WBP)',
          'MR Moisture-Resistant Urea-Melamine',
          'Interior Standard Urea Glue',
        ]
      ),
    ],
    ACI: [
      qSelect(
        'ply-aci-347',
        'ACI 347 Formwork Reuse & Surface Finish Class',
        'ACI 347 phenolic film-faced plywood typically achieves 8–15 pours with architectural smoothness.',
        [
          'Film-Faced Formboard (8–15 Pours / Architectural Smooth)',
          'Marine / Exterior Formboard (3–6 Pours / General Finish)',
          'Non-Formwork Interior Joinery / Ceiling Sheet',
        ]
      ),
    ],
    AISC: [],
    NSCP: [
      qSelect(
        'ply-nscp-ply',
        'Cross-Laminated Veneer Ply Construction',
        'Higher ply counts (e.g. 5-ply for 12mm, 7–9 ply for 18mm) improve NSCP diaphragm shear capacity.',
        [
          '3-Ply (4.5mm – 6.0mm Thin Sheathing / Ceiling)',
          '5-Ply (9.0mm – 12.0mm Wall / Subfloor)',
          '7-Ply to 9-Ply (15.0mm – 18.0mm Heavy Formwork / Deck)',
          '11+ Ply (20.0mm+ Structural / Heavy Platform)',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'ply-jis-jas',
        'JAS Formaldehyde Emission & Water Resistance Grade',
        'JAS F**** (F-4 Star) indicates ultra-low indoor VOC emission.',
        [
          'JAS Type I (Waterproof) / F**** Low-VOC',
          'JAS Type II (Water-Resistant) / F***',
          'Standard Commercial Grade',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'ply-pns-196',
        'PNS 196 Philippine Plywood Classification',
        'PNS 196 classifies Ordinary, Marine, and Film-Faced Formboard sheets.',
        [
          'Ordinary Plywood (Interior)',
          'Marine Plywood (Water-Resistant Core)',
          'Phenolic Film-Faced Formboard',
        ]
      ),
      qSelect(
        'ply-pns-thick',
        'Nominal Sheet Thickness & DTI-BPS PS Mark',
        'Verify calibrated thickness and BPS certification on 4ft x 8ft sheet.',
        [
          '1/4" (4.8–5.5mm) — PNS 196 PS Certified',
          '1/2" (11.5–12.0mm) — PNS 196 PS Certified',
          '3/4" (17.5–18.0mm) — PNS 196 PS Certified',
          'Commercial Thin / Undersized Tolerance',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'ply-dpwh-1003',
        'DPWH Item 1003 Boil / Soak Delamination Check',
        'Zero delamination after soak cycle confirms genuine exterior glue.',
        [
          'Passed 4-Hr Boil Test / Zero Core Voids (Exterior/Formwork)',
          'Passed Cold Soak Test (Moisture-Resistant Interior)',
          'Dry Interior Use Only (Not Wet Tested)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Bricks: {
    ASTM: [
      qSelect(
        'brk-astm-grade',
        'ASTM C62 / C216 Weathering Grade',
        'SW = Severe Weathering (>= 20.7 MPa); MW = Moderate Weathering (>= 17.2 MPa).',
        [
          'Grade SW (Severe Weathering >= 20.7 MPa)',
          'Grade MW (Moderate Weathering >= 17.2 MPa)',
          'Grade NW (Interior Protected)',
        ]
      ),
      qSelect(
        'brk-astm-abs',
        '24-Hour Cold Water Absorption Tier',
        'ASTM C216 Grade SW caps cold absorption at <= 17%–22%.',
        [
          '<= 12% Absorption (Low-Porosity Hard Fired)',
          '12.1% – 17% Absorption (ASTM Grade SW Compliant)',
          '17.1% – 22% Absorption (ASTM Grade MW Compliant)',
        ]
      ),
    ],
    ACI: [
      qSelect(
        'brk-aci-ira',
        'Initial Rate of Absorption (IRA) Mortar Bond Class',
        'ACI 530 notes bricks with IRA > 30 g/min should be pre-wetted before laying.',
        [
          'Low IRA (<= 15 g/min — Lay Dry / Polymer Mortar)',
          'Optimal IRA (16 – 30 g/min — Standard Mortar Bond)',
          'High IRA (> 30 g/min — Requires Pre-Wetting)',
        ]
      ),
    ],
    AISC: [],
    NSCP: [
      qSelect(
        'brk-nscp-ch7',
        'NSCP Chapter 7 Masonry Wall Eligibility',
        'Must pass compressive and mortar bed-joint shear compatibility.',
        [
          'Yes — Confined Structural / Veneer Masonry',
          'Architectural Non-Bearing Facing Only',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'brk-jis-class',
        'JIS R 1250 / R 2304 Brick Class',
        'Verify firing grade (kiln vitrification vs refractory duty).',
        [
          'JIS R 1250 Class 1 Hard-Burned Clay Brick',
          'JIS R 1250 Class 2 Standard Clay Brick',
          'JIS R 2304 Refractory Firebrick (SK-30/34)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'brk-pns-dim',
        'Modular Brick Format & Solid/Cored Profile',
        'Confirm dimensional format and coring profile across batch.',
        [
          'Standard Solid Clay Brick (215 x 102 x 65mm)',
          'Cored / Frogged Facing Brick (215 x 102 x 65mm)',
          'Thin Architectural Brick Slip / Cladding (15–25mm)',
          'Interlocking Concrete Paver Block (60–80mm)',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'brk-dpwh-704',
        'DPWH Item 704 Efflorescence & Edge Soundness',
        'Note whether "Not Effloresced" and sharp edges were verified.',
        [
          'Zero Efflorescence / Sharp Arrises / Lot Tested',
          'Slight Efflorescence Allowed (Interior Concealed)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Mortar: {
    ASTM: [
      qSelect(
        'mrt-astm-type',
        'ASTM C270 / C1107 / ANSI Mortar Classification',
        'Type M >= 17.2 MPa, Type S >= 12.4 MPa, Type N >= 5.2 MPa; C1107 = non-shrink grout.',
        [
          'ASTM C270 Type M (17.2 MPa Heavy Load)',
          'ASTM C270 Type S (12.4 MPa Structural Masonry)',
          'ASTM C270 Type N (5.2 MPa General Above-Grade)',
          'ASTM C1107 Non-Shrink Precision Grout',
          'ANSI A118.4 / A118.15 Polymer Tile Adhesive',
        ]
      ),
      qSelect(
        'mrt-astm-strength',
        '28-Day Compressive or Shear Bond Strength Tier',
        'Verify lab cube compressive strength or adhesive shear bond.',
        [
          '>= 40 MPa (High-Strength Precision Non-Shrink Grout)',
          '17.2 – 39.9 MPa (Heavy Masonry / Structural Repair)',
          '5.2 – 17.1 MPa (Standard Masonry Mortar)',
          '>= 1.0 MPa Tensile/Shear Bond (Polymer Tile Adhesive)',
        ]
      ),
    ],
    ACI: [
      qSelect(
        'mrt-aci-flow',
        'Workability Pot Life & Consistency Grade',
        'ACI 530 / manufacturer TDS mixing tolerance prevents shrinkage cracking.',
        [
          'Trowel-Grade Thixotropic (30–45 min Open Pot Life)',
          'Extended Open-Time Polymer Mix (45–60 min Pot Life)',
          'Pourable / Pumpable High-Flow Grout (30 min Pot Life)',
        ]
      ),
    ],
    AISC: [],
    NSCP: [
      qSelect(
        'mrt-nscp-ch7',
        'NSCP Chapter 7 Seismic Masonry Compliance',
        'NSCP restricts reinforced seismic masonry walls to Type M or S mortar.',
        [
          'Yes — Qualified Type M / S Seismic Masonry',
          'No — Skimcoat / Non-Structural Plaster Only',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'mrt-jis-std',
        'JIS Adhesive or Finishing Plaster Standard',
        'JIS A 6916 covers surface finishing plaster; JIS A 5548 covers ceramic tile adhesive.',
        [
          'JIS A 6916 Surface Finishing Skimcoat',
          'JIS A 5548 Polymer-Modified Tile Adhesive',
          'Not JIS Rated (Custom Premix)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'mrt-pns-pack',
        'Packaging Weight & Shelf-Life Condition',
        'Cementitious premixes degrade after 6–12 months in humid storage.',
        [
          '20–25 kg Moisture-Sealed Bag (12-Mo Fresh Batch)',
          '40 kg Commercial Bag (6-Mo Fresh Batch)',
          '2-Component Pail / Resin Kit (12-Mo Shelf Life)',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'mrt-dpwh-1027',
        'DPWH Item 1027 / 1046 Application & Coverage Tier',
        'Document tested substrate coverage at standard coat thickness.',
        [
          'Thin-Coat Skim (8–12 sq.m / 20kg bag @ 2mm)',
          'Medium-Bed Tile Adhesive (4–6 sq.m / 25kg bag)',
          'Thick-Bed Masonry / Plaster (1.5–2.5 sq.m / 25kg bag)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Tiles: {
    ASTM: [
      qSelect(
        'til-astm-c373',
        'ASTM C373 Water Absorption Body Classification',
        'Porcelain <= 0.5% absorption; Vitreous <= 3.0%; Non-vitreous ceramic > 7.0%.',
        [
          'Impervious Porcelain (<= 0.5% absorption)',
          'Vitreous (> 0.5% to 3.0%)',
          'Semi-Vitreous / Glazed Ceramic (> 3.0%)',
        ]
      ),
      qSelect(
        'til-astm-pei',
        'ASTM C1027 PEI Surface Wear / Abrasion Rating',
        'PEI III = residential floors; PEI IV = commercial; PEI V = heavy public traffic.',
        [
          'PEI Class I / II (Wall & Light Bathroom)',
          'PEI Class III (Residential Floor)',
          'PEI Class IV (Commercial Floor)',
          'PEI Class V (Heavy Industrial / Mall)',
        ]
      ),
      qSelect(
        'til-astm-dcof',
        'Wet Slip Resistance (DCOF / R-Rating)',
        'ANSI A326.3 requires wet DCOF >= 0.42 for level interior wet areas.',
        [
          'High Slip-Resistance (Wet DCOF >= 0.55 / R11–R12 Exterior)',
          'Standard Wet Area (Wet DCOF >= 0.42 / R10 Bath & Deck)',
          'Smooth / Polished Dry Interior Only (DCOF < 0.42)',
        ]
      ),
    ],
    ACI: [],
    AISC: [],
    NSCP: [],
    JIS: [
      qSelect(
        'til-jis-5209',
        'JIS A 5209 Edge Profile & Dimensional Precision',
        'JIS A 5209 limits corner/edge warpage and caliber variance on rectified tiles.',
        [
          'Rectified Precision Edge (<= 0.5mm Bow / Tight Grout)',
          'Pressed Cushion Edge (Standard 3mm Grout Joint)',
          'Heavy-Duty Unglazed Quarry Body (9.5–12mm Thick)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'til-pns-13006',
        'PNS ISO 13006 DTI-BPS Certification Status',
        'PNS ISO 13006 certification is mandatory for imported & local tiles in PH.',
        [
          'Active DTI-BPS PS / ICC Sticker Verified on Carton',
          'Factory Certified ISO 13006 (Pending ICC Audit)',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'til-dpwh-1018',
        'DPWH Item 1018 Breaking Strength & Lot Uniformity',
        'Record breaking strength class and single-caliber tonality control.',
        [
          'Heavy Commercial (>= 1,300 N Breaking Strength / Single Lot)',
          'Standard Residential (>= 600 N Breaking Strength / Single Lot)',
          'Wall Cladding Only (< 600 N)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Roofing: {
    ASTM: [
      qSelect(
        'rof-astm-coat',
        'ASTM A653 / A792 Metallic Coating Mass',
        'Aluzinc AZ150 provides superior coastal corrosion protection over light GI.',
        [
          'Galvalume / Aluzinc AZ150 (55% Al-Zn)',
          'Galvalume / Aluzinc AZ100',
          'Hot-Dip Galvanized Z180 / Z275 (GI)',
          'Stainless Steel / Stone-Coated Alloy',
        ]
      ),
      qSelect(
        'rof-astm-bmt',
        'Base Metal Thickness (BMT) Gauge Class',
        'Micrometer-checked bare steel thickness excluding paint film.',
        [
          '0.60mm BMT / 0.65mm TCT (Heavy Gauge 24)',
          '0.50mm BMT / 0.55mm TCT (Gauge 24 Commercial)',
          '0.40mm – 0.45mm BMT / 0.50mm TCT (Gauge 26 Standard)',
          '0.30mm – 0.35mm BMT (Gauge 28 Light Duty)',
        ]
      ),
      qSelect(
        'rof-astm-paint',
        'Topcoat Resin System & Film Thickness',
        'PVDF / SMP resists tropical UV fading longer than standard polyester.',
        [
          'PVDF Fluorocarbon (25-micron Topcoat + Backer)',
          'SMP Silicone-Modified Polyester (20-micron)',
          'Standard Polyester Coil Coat (15–20 micron)',
          'Unpainted Bare Metallic Finish',
        ]
      ),
    ],
    ACI: [],
    AISC: [
      qSelect(
        'rof-aisc-purlin',
        'Steel Yield Grade & Max Rated Purlin Spacing',
        'Cold-formed ribbed sheets rely on high-tensile G550 (550 MPa) steel for wide purlins.',
        [
          'G550 Full-Hard (550 MPa) — Max 1.20m Purlin Span',
          'G550 Full-Hard (550 MPa) — Max 1.00m Purlin Span',
          'G300 Commercial Steel (300 MPa) — Max 0.80m Span',
        ]
      ),
    ],
    NSCP: [
      qSelect(
        'rof-nscp-wind',
        'NSCP Typhoon Uplift & Side-Lap Seam System',
        'Cagayan de Oro / Mindanao wind design speeds typically use 240–270 kph exposure checks.',
        [
          'Standing-Seam / Concealed Clip (High Typhoon Uplift)',
          'Exposed Rib-Type with Anti-Capillary Groove',
          'Traditional Corrugated Overlap Sheet',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'rof-jis-3312',
        'JIS G 3302 / G 3312 Coated Sheet Classification',
        'JIS G 3312 covers prepainted hot-dip zinc-coated steel coils.',
        [
          'JIS G 3312 CGCC (Prepainted Commercial)',
          'JIS G 3322 (Prepainted 55% Al-Zn Alloy)',
          'JIS G 3302 SGCC (Unpainted Galvanized)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'rof-pns-67',
        'Effective Coverage Width & PNS 67 PS Certification',
        'Confirm net lap-to-lap width vs gross width and BPS certification.',
        [
          '1,000mm Effective Width (PNS 67 PS Certified)',
          '760mm – 900mm Effective Tile/Rib Span (PNS 67 Certified)',
          'Custom Standing-Seam Width (400–600mm)',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'rof-dpwh-1014',
        'DPWH Item 1014 Salt-Spray & Roll-Form Tolerance',
        'Prepainted metal sheets must meet salt-spray and bend adhesion checks.',
        [
          '1,000-Hr ASTM B117 Salt-Spray Pass (+/- 3mm Cut)',
          '500-Hr Salt-Spray Pass (Inland Commercial)',
          'Standard Roll-Formed Sheet (No Salt-Spray Cert)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Glass: {
    ASTM: [
      qSelect(
        'gls-astm-type',
        'ASTM Safety / Float Glass Processing Type',
        'C1048 covers Tempered/Heat-Strengthened; C1172 covers Laminated PVB safety glass.',
        [
          'ASTM C1036 Annealed Float Glass',
          'ASTM C1048 Fully Tempered Safety (FT)',
          'ASTM C1048 Heat-Strengthened (HS)',
          'ASTM C1172 Laminated PVB Safety Glass',
          'Double-Glazed IGU (Insulated Unit)',
        ]
      ),
      qSelect(
        'gls-astm-thick',
        'Nominal Pane / Composite Assembly Thickness',
        'Select exact glass thickness or laminated/IGU build-up.',
        [
          '6.0mm Single Monolithic Pane',
          '8.0mm – 10.0mm Heavy Structural Pane',
          '12.0mm – 15.0mm Frameless Balustrade / Door',
          '11.52mm – 13.52mm Laminated Safety (PVB Interlayer)',
          '22mm – 24mm Double-Glazed IGU (6+12A+6)',
        ]
      ),
    ],
    ACI: [],
    AISC: [],
    NSCP: [
      qSelect(
        'gls-nscp-wind',
        'NSCP Section 207 Design Wind Load Rating',
        'NSCP Section 207 wind load dictates glass thickness vs frame mullion spacing.',
        [
          'High Wind Facade (>= 2.5 kPa / Curtain Wall)',
          'Standard Commercial Wind (1.5 – 2.4 kPa)',
          'Interior Partition / Low Exposure (<= 1.4 kPa)',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'gls-jis-3206',
        'Solar Heat Gain (SHGC) & Daylight (VLT) Tier',
        'Tropical glazing balances daylight VLT against cooling load SHGC.',
        [
          'Low-E Solar Control (VLT 50–70% / SHGC <= 0.45)',
          'Tinted / Reflective Heat-Absorbing (SHGC 0.46–0.65)',
          'Clear High-Transmittance (VLT >= 85% / SHGC > 0.70)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'gls-pns-193',
        'PNS 193 / BPS ICC Safety Stamp Verification',
        'Safety glass must bear an indelible ceramic-fired certification mark.',
        [
          'Permanent Ceramic-Fired PNS 193 / ICC Temper Stamp',
          'Annealed Non-Tempered Float (Factory Labeled)',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'gls-dpwh-edge',
        'DPWH Item 1012 Edgework & Sealant Finish',
        'Exposed frameless edges require flat-polished edges; framed edges require seamed arris.',
        [
          'Flat-Polished Exposed Edge',
          'Seamed / Arrissed Structural Frame Edge',
          'Beveled Decorative Edge',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Insulation: {
    ASTM: [
      qSelect(
        'ins-astm-rval',
        'ASTM C518 Thermal Resistance (R-Value) Class',
        'ASTM C518 / C553 measures thermal resistance per thickness.',
        [
          'High Thermal R-19+ (50–100mm Mineral Wool / PU)',
          'Standard Roof R-11 to R-15 (50mm Batt / Blanket)',
          'Reflective Radiant Barrier (R-4 to R-8 Foil Foam)',
        ]
      ),
      qSelect(
        'ins-astm-e84',
        'ASTM E84 Flame Spread / Fire Classification',
        'Class A requires Flame Spread Index <= 25 and Smoke Developed <= 50.',
        [
          'Class A Non-Combustible (FSI <= 25, SDI <= 50)',
          'Class B Self-Extinguishing Foam (FSI 26–75)',
          'Uncertified / Standard Foil Bubble',
        ]
      ),
      qSelect(
        'ins-astm-nrc',
        'Acoustic NRC & Bulk Density Tier',
        'Rockwool batts typically range 40–100 kg/m3 with NRC 0.70–0.95.',
        [
          '60–100 kg/m3 Acoustic Board (NRC 0.85–0.95)',
          '40–55 kg/m3 Partition Batt (NRC 0.70–0.84)',
          'Lightweight Closed-Cell Foam (Thermal Only)',
        ]
      ),
    ],
    ACI: [],
    AISC: [],
    NSCP: [
      qSelect(
        'ins-nscp-env',
        'Philippine Green Building Code Envelope Compliance',
        'Requires verified R-value and fire-safe installation under roof decks/plenums.',
        [
          'Yes — Meets Green Building Roof/Wall R-Value',
          'Acoustic Interior Partition Only',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'ins-jis-9504',
        'JIS A 9504 / A 9521 Service Temperature Rating',
        'Mineral wool handles 650°C+; fiberglass ~250°C; PE/XLPE foam ~80–100°C.',
        [
          'High-Temp Rockwool (Up to 650°C+)',
          'Fiberglass Wool Blanket (Up to 250°C)',
          'PE / XLPE / Rubber Foam (Up to 90–105°C)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'ins-pns-dim',
        'Nominal Thickness & Vapor Facing Type',
        'Specify facing membrane and nominal thickness.',
        [
          '50mm Thick — Reinforced Foil Scrim Kraft (FSK)',
          '25mm Thick — Double-Sided Pure Aluminum Foil',
          '50mm–100mm — Unfaced Acoustic / Thermal Slab',
          '10mm–15mm — Reflective PE Foam / Bubble Sheet',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'ins-dpwh-vapor',
        'Moisture & Vapor Barrier Permeance Rating',
        'Humid CDO roofs require low-perm facing to prevent condensation drip.',
        [
          'Ultra-Low Perm Vapor Retarder (<= 0.02 perm FSK/Foil)',
          'Closed-Cell Non-Wicking Foam Barrier',
          'Breathable Unfaced Batt (Requires Separate Vapor Barrier)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Drywall: {
    ASTM: [
      qSelect(
        'drw-astm-type',
        'ASTM C1396 / C1186 Board Grade',
        'Type X provides 1-hr/2-hr fire rating; MR green board resists humid bath zones.',
        [
          'ASTM C1396 Regular Gypsum Board',
          'ASTM C1396 Moisture-Resistant (Green MR)',
          'ASTM C1396 Type X Fire-Rated Gypsum',
          'ASTM C1186 Fiber-Cement Flat Sheet (Type A/B)',
        ]
      ),
      qSelect(
        'drw-astm-thick',
        'Nominal Board Thickness & Stud Spacing',
        'Common PH boards: 9mm/12mm/15mm at 400mm or 600mm O.C. metal studs.',
        [
          '6.0mm – 9.0mm Ceiling / Eaves (@ 400mm O.C.)',
          '12.0mm – 12.5mm Standard Wall Partition (@ 600mm O.C.)',
          '15.0mm – 16.0mm Fire-Rated / Acoustic Wall (@ 600mm O.C.)',
          '18.0mm – 20.0mm Heavy Flooring / Sub-Deck Board',
        ]
      ),
    ],
    ACI: [],
    AISC: [],
    NSCP: [
      qSelect(
        'drw-nscp-fire',
        'Fire-Resistance Assembly Rating',
        'Double-layer Type X or thick fiber-cement achieves 1–2 hr fire separation.',
        [
          '2-Hour Fire-Rated Assembly (Double Layer)',
          '1-Hour Fire-Rated Assembly',
          'Non-Fire-Rated Interior Partition / Ceiling',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'drw-jis-sag',
        'Humid Sag Deflection & Flexural Strength Class',
        'High-humidity ceiling spans require sag-resistant gypsum or autoclaved fiber-cement.',
        [
          'High-Flexural Fiber-Cement (>= 10 MPa MOR / Zero Sag)',
          'Sag-Resistant Tropical Gypsum (<= 1.0mm Humid Sag)',
          'Standard Dry Interior Gypsum Board',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'drw-pns-asb',
        'Asbestos-Free Certification & Edge Profile',
        'All modern PNS fiber-cement boards must be 100% asbestos-free.',
        [
          '100% Asbestos-Free — Recessed Tapered Edge (TE)',
          '100% Asbestos-Free — Square Edge (SE)',
          '100% Asbestos-Free — Beveled Shiplap / Plank',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'drw-dpwh-1003',
        'DPWH Item 1003 Compatible Framing Gauge',
        'DPWH Item 1003 specifies compatible BMT of galvanized stud/channel framing.',
        [
          '0.60mm – 0.80mm Heavy GI Stud Framing (@ 400–600mm)',
          '0.45mm – 0.50mm Standard GI Stud / Furring',
          '0.35mm – 0.40mm Light Ceiling Furring Only',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Pipes: {
    ASTM: [
      qSelect(
        'pip-astm-std',
        'ASTM Pipe Specification & Schedule / Series Class',
        'D1785 Sch 40/80 covers pressure PVC; D2729/D3034 covers sanitary/drainage; F2389 PPR.',
        [
          'ASTM D1785 Schedule 40 uPVC Pressure',
          'ASTM D1785 Schedule 80 High-Pressure uPVC',
          'ASTM D2729 / D3034 Sanitary DWV Pipe',
          'ASTM F2389 / ISO 15874 PPR PN20 Hot/Cold',
          'ASTM D3350 HDPE PE100 Pressure Pipe',
          'ASTM A53 / A795 Black Iron / GI Fire & Water Pipe',
        ]
      ),
      qSelect(
        'pip-astm-psi',
        'Rated Working Pressure & Wall Thickness Class',
        'Select hydrostatic pressure capacity and SDR / wall schedule.',
        [
          'PN20 / Sch 80 (290 psi High-Pressure Hot & Cold)',
          'PN16 / SDR 11 (232 psi Main Potable Distribution)',
          'PN10 / Sch 40 (145–160 psi Standard Waterline)',
          'Series 1000 / Class 150 (Gravity Sanitary DWV)',
          'Series 600 (Light Vent & Storm Drain)',
        ]
      ),
    ],
    ACI: [],
    AISC: [],
    NSCP: [
      qSelect(
        'pip-nscp-joint',
        'Seismic & Leak-Proof Jointing System',
        'Solvent cement (uPVC), socket thermal fusion (PPR), or butt/electro-fusion (HDPE).',
        [
          'Solvent-Weld Bell & Spigot (uPVC)',
          'Socket Heat Fusion (PPR)',
          'Rubber Elastomeric Push-On Gasket',
          'Electrofusion / Butt Fusion (HDPE)',
          'Grooved / Threaded / Flanged Steel Joint',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'pip-jis-6741',
        'JIS K 6741 / K 6774 Thermal & Heavy-Metal Compliance',
        'Potable supply lines must be 100% lead-free (Pb-free stabilizer).',
        [
          'Lead-Free Ca-Zn Stabilized (Vicat >= 79°C Potable)',
          'High-Temp PPR / CPVC (Up to 95°C Hot Water)',
          'Non-Potable Drainage / Industrial Grade',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'pip-pns-65',
        'PNS 65 / PNS 1950 Series & DTI-BPS PS Mark',
        'Philippine pipes carry continuous stamped standard, series, diameter, and PS mark.',
        [
          'PNS 65 uPVC Potable Waterline (BPS PS Certified)',
          'PNS 1950 Series 1000 Sanitary DWV (BPS PS Certified)',
          'PNS ISO 15874 PPR / PNS ISO 4427 HDPE (PS Certified)',
          'PNS 26 / ASTM A53 GI Pipe (BPS PS Certified)',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'pip-dpwh-1002',
        'DPWH Item 1002 Hydrostatic Site Test Warranty',
        'DPWH Item 1002 waterlines are typically pressure-tested at 150 psi for 2 hours.',
        [
          '150+ psi / 2-Hr Hydrostatic Waterline Test Compliant',
          'Gravity Flow / 10-ft Head Sanitary Leak Test Compliant',
          '200+ psi Fire Protection / Riser Test Compliant',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [
      qSelect(
        'pip-awwa-class',
        'AWWA Waterworks Pipe Standard Classification',
        'AWWA governs municipal potable water transmission, distribution mains, and ductile/PVC pressure pipe.',
        [
          'AWWA C900 / C905 PVC Pressure Pipe (100–900mm)',
          'AWWA C901 / C906 Polyethylene (HDPE) Water Pipe',
          'AWWA C151 / C115 Ductile Iron Water Main',
          'AWWA C200 Welded Steel Water Transmission Pipe',
          'Not Applicable (Interior Building Plumbing Only)',
        ]
      ),
      qSelect(
        'pip-awwa-pc',
        'AWWA Pressure Class (PC) & Surge Tolerance',
        'AWWA C900 DR14 = 305 psi, DR18 = 235 psi, DR25 = 165 psi.',
        [
          'DR 14 — Pressure Class 305 psi (Heavy Municipal Main)',
          'DR 18 — Pressure Class 235 psi (Standard Distribution Main)',
          'DR 25 — Pressure Class 165 psi (Low-Head Transmission)',
          'PC 150–250 Ductile / Steel Class',
        ]
      ),
    ],
    NSF: [
      qSelect(
        'pip-nsf-61',
        'NSF/ANSI 61 & 14 Drinking Water Health Certification',
        'NSF/ANSI 61 certifies zero toxic leaching into potable drinking water; NSF 14 covers plastic pipe performance.',
        [
          'NSF/ANSI 61 + NSF 14 Certified (Potable Drinking Water)',
          'NSF/ANSI 372 Lead-Free Certified (<= 0.25% Weighted Lead)',
          'NSF/ANSI 14 DWV / Non-Potable Drainage Only',
          'Industrial / Irrigation Non-Potable Only',
        ]
      ),
      qSelect(
        'pip-nsf-chlorine',
        'Disinfectant & Chlorine Resistance Rating',
        'PEX/PPR/PVC pipes rated for chlorinated municipal water supplies.',
        [
          'CL5 Continuous Hot Chlorinated Water Rated (ASTM F2023)',
          'Cold Municipal Chlorinated Water Rated (23°C)',
          'Non-Chlorinated / Greywater / Storm Line Only',
        ]
      ),
    ],
    NPCP: [
      qSelect(
        'pip-npcp-service',
        'Revised National Plumbing Code (NPCP) Service Duty',
        'Defines permitted piping per R.A. 1378 Revised National Plumbing Code of the Philippines.',
        [
          'Cold Potable Water Distribution (Inside & Underground)',
          'Hot & Cold Potable Water Supply Riser',
          'Sanitary Soil, Waste & Vent (DWV) Stack',
          'Building Storm Drain & Roof Leader',
          'Fire Sprinkler / Standpipe Wet Riser',
        ]
      ),
      qSelect(
        'pip-npcp-size',
        'NPCP Nominal Pipe Diameter Range',
        'Standard nominal bore sizing per NPCP fixture unit sizing tables.',
        [
          '15mm – 25mm (1/2" – 1" Branch Water Supply)',
          '32mm – 50mm (1-1/4" – 2" Sub-Main / Lavatory Waste)',
          '65mm – 110mm (2-1/2" – 4" Soil Stack & Main Supply)',
          '150mm – 300mm+ (6" – 12" Building Sewer / Storm Main)',
        ]
      ),
    ],
    ISO: [
      qSelect(
        'pip-iso-std',
        'ISO International Piping Standard',
        'ISO 15874 covers PPR; ISO 4427 covers PE/HDPE; ISO 1452 covers uPVC water supply.',
        [
          'ISO 15874 (PP-R Hot & Cold Water Systems)',
          'ISO 4427 (PE80 / PE100 HDPE Water Supply)',
          'ISO 1452 (PVC-U Pressure Water Supply)',
          'ISO 3633 (PVC-U Soil & Waste Discharge)',
        ]
      ),
      qSelect(
        'pip-iso-sdr',
        'ISO Standard Dimension Ratio (SDR) Series',
        'Lower SDR means thicker pipe wall and higher pressure rating.',
        [
          'SDR 6 / SDR 7.4 (PN20–PN25 Heavy Hot/Cold)',
          'SDR 11 (PN16 High-Pressure Supply)',
          'SDR 13.6 / SDR 17 (PN10–PN12.5 Standard Supply)',
          'SDR 21 / SDR 26 / SDR 34 (Low-Pressure / Gravity DWV)',
        ]
      ),
    ],
  },

  Wiring: {
    ASTM: [
      qSelect(
        'wir-astm-cond',
        'ASTM Conductor or Metallic Conduit Material',
        'B3/B8 covers electrolytic copper conductors; A53/A135/A795 cover steel conduit substrates.',
        [
          'ASTM B3 Solid Annealed Electrolytic Copper',
          'ASTM B8 Concentric Stranded Copper (99.9% IACS)',
          'ASTM B230 / B231 Aluminum Alloy Feeder',
          'ASTM A53 / A513 Hot-Dip Galvanized Steel Conduit',
          'ASTM D1784 Rigid PVC Electrical Conduit Compound',
        ]
      ),
      qSelect(
        'wir-astm-size',
        'Conductor Gauge (mm2 / AWG) or Conduit Trade Size',
        'Select metric wire cross-section or standard electrical conduit diameter.',
        [
          'Wire: 2.0mm2 – 3.5mm2 (#14 – #12 AWG Lighting/Outlet)',
          'Wire: 5.5mm2 – 8.0mm2 (#10 – #8 AWG ACU/Sub-Feeder)',
          'Wire: 14mm2 – 50mm2 (#6 – #1/0 AWG Main Feeder)',
          'Wire: 60mm2 – 250mm2+ (Heavy Service Entrance)',
          'Conduit: 15mm – 25mm (1/2" – 1" Branch Raceway)',
          'Conduit: 32mm – 100mm (1-1/4" – 4" Feeder Raceway)',
        ]
      ),
      qSelect(
        'wir-astm-res',
        'Conductor Purity / Conduit Wall Duty Rating',
        'Confirms true copper conductivity or conduit wall mechanical protection.',
        [
          '100% Conductivity Copper (<= 5.21 Ohm/km @ 3.5mm2)',
          'Heavy-Wall Rigid Metal / Schedule 80 PVC (Exposed Impact)',
          'Intermediate / Thin-Wall EMT / Schedule 40 PVC (Concealed)',
        ]
      ),
    ],
    ACI: [],
    AISC: [],
    NSCP: [],
    JIS: [],
    PNS: [
      qSelect(
        'wir-pns-35',
        'PNS Electrical Standard & DTI-BPS PS/ICC Mark',
        'PNS 35 covers thermoplastic insulated wires; PNS 14/2065 covers PVC & steel electrical conduits.',
        [
          'PNS 35 THHN / THWN-2 Copper Wire (BPS PS Certified)',
          'PNS 2065 / PNS 14 Rigid uPVC Electrical Conduit (PS Mark)',
          'PNS Metallic EMT / RSC / IMC Conduit (BPS ICC Certified)',
          'PNS 163 / Flat Cord / Non-Metallic Sheathed Cable',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'wir-dpwh-1101',
        'DPWH Item 1100 / 1101 Commissioning & Raceway Spec',
        'DPWH Item 1100 covers conduits & boxes; Item 1101 covers wires & cables.',
        [
          'DPWH Item 1101 — Megger >= 500 MOhm @ 1,000V DC',
          'DPWH Item 1100 — Zinc-Coated RSC/IMC/EMT Raceway Spec',
          'DPWH Item 1100 — Thick-Wall uPVC Embedded Conduit Spec',
        ]
      ),
    ],
    PEC: [
      qSelect(
        'wir-pec-type',
        'Philippine Electrical Code (PEC) Product Category',
        'PEC Article 3.10 covers conductors; Articles 3.42–3.58 cover IMC, RSC, PVC, EMT, and flexible conduits.',
        [
          'THHN / THWN-2 Nylon-Jacketed Building Wire (90°C)',
          'TW / THW Moisture-Resistant Building Wire (60°C–75°C)',
          'Rigid Steel Conduit (RSC) / Intermediate Metal (IMC)',
          'Electrical Metallic Tubing (EMT)',
          'Rigid Polyvinyl Chloride Conduit (PVC — Thick/Thin Wall)',
          'Liquidtight / Flexible Metal Conduit (LFMC / FMC)',
        ]
      ),
      qSelect(
        'wir-pec-duty',
        'PEC Installation Environment & Raceway Duty',
        'Verify wet/dry/embedded/hazardous installation suitability per PEC 2017.',
        [
          'Dry & Wet Conduit Raceways (THWN-2 / 90°C, 600V)',
          'Concrete Slab Embedment & Underground Trench',
          'Exposed Indoor / Ceiling Plenum Raceway',
          'Exposed Outdoor Sunlight & Physical Damage Rated',
          'Direct Burial / Underground Feeder (UF / XLPE)',
        ]
      ),
    ],
    NEC: [
      qSelect(
        'wir-nec-article',
        'NEC (NFPA 70) Conductor / Conduit Classification',
        'NEC Chapter 3 governs wiring methods and materials.',
        [
          'NEC Art. 310 — 600V Copper Conductor (THHN/THWN-2)',
          'NEC Art. 344 / 342 — Rigid Metal (RMC) / Intermediate (IMC)',
          'NEC Art. 358 — Electrical Metallic Tubing (EMT)',
          'NEC Art. 352 — Rigid PVC Conduit (Schedule 40 / 80)',
          'NEC Art. 348 / 350 — Flexible Metal / Liquidtight Conduit',
        ]
      ),
      qSelect(
        'wir-nec-temp',
        'NEC Ampacity Temperature & Wet Location Rating',
        'Determines NEC Table 310.16 ampacity column (60°C, 75°C, or 90°C).',
        [
          '90°C Dry & Wet Rated (THWN-2 / XHHW-2)',
          '90°C Dry / 75°C Wet Rated (THHN / THWN)',
          '75°C Wet & Dry Rated (THW / RHW)',
          'Sunlight-Resistant & Oil-Resistant Raceway (PVC/Conduit)',
        ]
      ),
    ],
    UL: [
      qSelect(
        'wir-ul-std',
        'UL Listed Standard Designation',
        'UL 83 = thermoplastic wires; UL 6 = RSC; UL 1242 = IMC; UL 797 = EMT; UL 651 = Schedule 40/80 PVC conduit.',
        [
          'UL 83 (Thermoplastic-Insulated Wires & Cables)',
          'UL 6 / UL 1242 (Rigid Steel RSC / IMC Conduit)',
          'UL 797 (Electrical Metallic Tubing — EMT)',
          'UL 651 (Schedule 40 & 80 Rigid PVC Conduit)',
          'UL 360 / UL 1 (Liquidtight / Flexible Metal Conduit)',
          'UL 44 (Thermoset XLPE Insulated Wires)',
        ]
      ),
      qSelect(
        'wir-ul-flame',
        'UL Flame, Spark & Corrosion Listing',
        'UL VW-1 / FT1 verifies vertical flame retardance; HDG / interior enamel protects steel conduits.',
        [
          'UL VW-1 Flame Retardant + 7.5 kV Inline Spark Pass',
          'UL Listed Hot-Dip Galvanized Interior & Exterior (Conduit)',
          'UL Listed Heavy-Wall Impact & Sunlight Resistant (PVC)',
          'Low-Smoke Zero-Halogen (LSZH / UL 1685 Vertical Tray)',
        ]
      ),
    ],
    IEC: [
      qSelect(
        'wir-iec-std',
        'IEC International Cable / Conduit Standard',
        'IEC 60227 covers PVC cables; IEC 60502 covers XLPE power cables; IEC 61386 covers conduit systems.',
        [
          'IEC 60227 (PVC Insulated Cables up to 450/750V)',
          'IEC 60502-1 (XLPE Power Cables 0.6/1 kV)',
          'IEC 61386-21 (Rigid Electrical Conduit Systems)',
          'IEC 61386-22 (Pliable / Corrugated Conduit Systems)',
          'IEC 60332-1 / 60754 (Flame-Retardant / Low-Smoke)',
        ]
      ),
      qSelect(
        'wir-iec-ip',
        'IEC Ingress / Crush & Voltage Insulation Rating',
        'IEC 61386 classifies conduit compression strength (Light 320N, Medium 750N, Heavy 1250N).',
        [
          'Heavy Duty 1250N–4000N Crush / IP65–IP67 Sealed',
          'Medium Duty 750N Crush (Concrete Pour Rated)',
          'Light Duty 320N Crush (Dry Cavity / Surface)',
          '0.6 / 1.0 kV Dielectric Power Cable Insulation',
          '450 / 750 V Branch Circuit Cable Insulation',
        ]
      ),
    ],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Paint: {
    ASTM: [
      qSelect(
        'pnt-astm-type',
        'Architectural Coating Resin Chemistry & Sheen',
        'Identify latex, elastomeric, epoxy, enamel, and gloss level.',
        [
          '100% Acrylic Elastomeric Satin / Semi-Gloss',
          'Acrylic Flat / Matte Latex',
          'Semi-Gloss / Gloss Architectural Latex',
          '2-Part Epoxy Primer / Topcoat',
          'Alkyd Quick-Dry Enamel',
        ]
      ),
      qSelect(
        'pnt-astm-scrub',
        'ASTM D2486 Wash/Scrub & Low-VOC Grade',
        'Low-VOC paints (< 50 g/L) and high scrub resistance (> 1,000 cycles) verify quality.',
        [
          'Ultra-Low VOC (< 25 g/L) & > 2,000 Scrub Cycles',
          'Low VOC (< 50 g/L) & 1,000–2,000 Scrub Cycles',
          'Standard Solvent / Alkyd Coating',
        ]
      ),
      qSelect(
        'pnt-astm-solids',
        'Volume Solids & Hiding Coverage Tier',
        'Higher volume solids yield better hiding and dry film thickness.',
        [
          'High Solids (>= 40% Volume / 25–30 sq.m per 4L)',
          'Standard Solids (30%–39% Volume / 20–24 sq.m per 4L)',
          'Primer / Sealer Solids (25%–35% Volume)',
        ]
      ),
    ],
    ACI: [
      qSelect(
        'pnt-aci-ph',
        'ACI 515 Concrete Substrate pH & Moisture Tolerance',
        'ACI 515 warns fresh alkaline concrete (pH > 9) needs masonry neutralizer or alkali primer.',
        [
          'Alkali-Resistant (Tolerates up to pH 11–12 Fresh Concrete)',
          'Standard Cured Concrete Only (28d Cured / pH <= 9.0)',
          'Steel / Wood / Drywall Substrate Only',
        ]
      ),
    ],
    AISC: [],
    NSCP: [],
    JIS: [
      qSelect(
        'pnt-jis-dry',
        'Dry-to-Touch & Recoat Interval (30°C Ambient)',
        'Helps site painters avoid blistering or solvent entrapment.',
        [
          'Fast-Dry Waterborne (30 min Touch / 2-Hr Recoat)',
          'Standard Elastomeric (1-Hr Touch / 4-Hr Recoat)',
          'Solvent Enamel / Epoxy (2–4 Hr Touch / 8–16 Hr Recoat)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'pnt-pns-lead',
        'DENR Lead-Safe Compliance & Pack Size',
        'Philippine DENR CCO prohibits lead > 90 ppm in architectural paints.',
        [
          'Lead-Free (< 10 ppm) — 16L Tin / 20L Pail',
          'Lead-Free (< 10 ppm) — 4L Gallon Container',
          'Lead-Safe (< 90 ppm) — 1L / Industrial Kit',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'pnt-dpwh-1032',
        'DPWH Item 1032 3-Coat Dry Film Thickness (DFT)',
        'DPWH Item 1032 requires 1 primer + 2 finish coats meeting specified DFT.',
        [
          'Heavy Elastomeric / Epoxy (100–150 microns Total DFT)',
          'Standard 3-Coat Architectural (75–100 microns Total DFT)',
          '2-Coat Primer / Maintenance (50–70 microns DFT)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },

  Fasteners: {
    ASTM: [
      qSelect(
        'fst-astm-grade',
        'ASTM Bolt / Screw / Anchor Grade',
        'A307 = mild machine bolts; A325/F3125 = high-strength structural; F1554 = anchor rods.',
        [
          'ASTM A307 Grade A Carbon Bolt',
          'ASTM F3125 Grade A325 High-Strength Structural Bolt',
          'ASTM F3125 Grade A490 Alloy Bolt',
          'ASTM F1554 Grade 36 / 55 Anchor Bolt',
          'Stainless Steel 304 / 316 (ASTM F593)',
        ]
      ),
      qSelect(
        'fst-astm-load',
        'Rated Tensile Strength Tier',
        'A325 bolts hold ~830 MPa tensile; A307 holds ~415 MPa.',
        [
          '>= 1,040 MPa Tensile (A490 / Class 10.9 Heavy Structural)',
          '830 MPa Tensile (A325 / Class 8.8 Structural)',
          '415 – 550 MPa Tensile (A307 / F1554 Gr. 36 Standard)',
          'Common Wire / Self-Drilling Screw (Non-Structural)',
        ]
      ),
      qSelect(
        'fst-astm-coat',
        'Corrosion-Protection Surface Finish',
        'Hot-dip galvanizing (HDG) outperforms thin electro-zinc plating outdoors.',
        [
          'ASTM A153 Hot-Dip Galvanized (HDG)',
          'Stainless Steel (304 / 316)',
          'ASTM B633 Electro-Galvanized Zinc',
          'Black Oxide / Plain Oiled Carbon',
        ]
      ),
    ],
    ACI: [
      qSelect(
        'fst-aci-318',
        'ACI 318 Chapter 17 Concrete Anchor Qualification',
        'ACI 318 Chapter 17 governs wedge/epoxy anchor capacities in cracked concrete.',
        [
          'Seismic Cracked Concrete Qualified (Mechanical Wedge/Epoxy)',
          'Uncracked Concrete Only (Sleeve / Drop-In Anchor)',
          'Steel-to-Steel / Wood Fastener (Non-Concrete)',
        ]
      ),
    ],
    AISC: [
      qSelect(
        'fst-aisc-conn',
        'AISC 360 Structural Bolted Connection Condition',
        'High-strength A325/A490 joints require heavy hex nuts and ASTM F436 hardened washers.',
        [
          'Slip-Critical / Pretensioned (Heavy Hex + F436 Washer)',
          'Snug-Tightened Bearing Connection',
          'Light-Gauge Cold-Formed Tek Screw Joint',
        ]
      ),
    ],
    NSCP: [
      qSelect(
        'fst-nscp-base',
        'Diameter & Thread / Gauge Size Class',
        'Ensure adequate nut engagement plus >= 2 full protruding threads.',
        [
          'M6 – M10 (1/4" – 3/8" Light Anchors & Bracing)',
          'M12 – M16 (1/2" – 5/8" Purlin, Truss & Wedge Anchors)',
          'M20 – M24+ (3/4" – 1"+ Column Base & Girder Bolts)',
          'Tek Screw #10 / #12 / #14 or CW Nail #1–#6',
        ]
      ),
    ],
    JIS: [
      qSelect(
        'fst-jis-class',
        'JIS Property Class Head Marking',
        'Property Class 4.8 (mild), 8.8 (medium high-tensile), 10.9 (structural).',
        [
          'JIS Class 4.8 Mild Carbon',
          'JIS Class 8.8 High-Tensile',
          'JIS Class 10.9 Heavy Structural',
          'Not Applicable (Nails / Wood Screws)',
        ]
      ),
    ],
    PNS: [
      qSelect(
        'fst-pns-qty',
        'Packaging Format & Dimensional Tolerance Check',
        'Verify consistent wire gauge (CW nails) or #3/#4 self-drilling point.',
        [
          '25 kg Carton / Keg (CW Nails / Machine Bolts)',
          '100–500 pcs Box (Self-Drilling Tek Screws / Anchors)',
          'Per-Piece / Individual Assembly (Heavy Anchor Bolts)',
        ]
      ),
    ],
    DPWH: [
      qSelect(
        'fst-dpwh-403',
        'DPWH Item 403 Lot & Torque/Tension Verification',
        'Required for structural steel bridge and truss bolt approvals.',
        [
          'Mill Cert + Calibrated Torque / Skidmore-Wilhelm Verified',
          'Standard Factory Lot Certified (Commercial Grade)',
        ]
      ),
    ],
    PEC: [],
    NEC: [],
    UL: [],
    IEC: [],
    AWWA: [],
    NSF: [],
    NPCP: [],
    ISO: [],
  },
};

export type SelectedSpecsMap = Partial<Record<SpecInstitute, Record<string, string>>>;

export function getApplicableInstitutes(category: MaterialCategory | ''): SpecInstituteMeta[] {
  if (!category) return [];
  return SPEC_INSTITUTES.filter((inst) => SPECIFICATION_MATRIX[category][inst.id].length > 0);
}

export function getInstituteAnsweredCount(
  category: MaterialCategory | '',
  institute: SpecInstitute,
  selections: SelectedSpecsMap
): number {
  if (!category) return 0;
  const items = SPECIFICATION_MATRIX[category][institute];
  if (items.length === 0) return 0;
  const answers = selections[institute] ?? {};
  return items.filter((item) => (answers[item.id] ?? '').trim().length > 0).length;
}

export function getInstituteStatus(
  category: MaterialCategory | '',
  institute: SpecInstitute,
  selections: SelectedSpecsMap
): 'na' | 'none' | 'partial' | 'complete' {
  if (!category) return 'none';
  const items = SPECIFICATION_MATRIX[category][institute];
  if (items.length === 0) return 'na';
  const count = getInstituteAnsweredCount(category, institute, selections);
  if (count === 0) return 'none';
  if (count >= items.length) return 'complete';
  return 'partial';
}

export function formatSelectedSpecsSummary(
  category: MaterialCategory | '',
  selections: SelectedSpecsMap
): string {
  if (!category) return 'Not Specified';
  const parts: string[] = [];
  for (const inst of SPEC_INSTITUTES) {
    const items = SPECIFICATION_MATRIX[category][inst.id];
    if (items.length === 0) continue;
    const answers = selections[inst.id] ?? {};
    const answeredPairs = items
      .map((item) => ({ item, value: (answers[item.id] ?? '').trim() }))
      .filter((entry) => entry.value.length > 0);
    if (answeredPairs.length === 0) continue;
    const statusLabel = answeredPairs.length >= items.length ? 'Complete' : 'Partial';
    const valuesText = answeredPairs.map((entry) => entry.value).join('; ');
    parts.push(`${inst.id} (${statusLabel} ${answeredPairs.length}/${items.length}): ${valuesText}`);
  }
  return parts.length > 0 ? parts.join(' | ') : 'Not Specified';
}
