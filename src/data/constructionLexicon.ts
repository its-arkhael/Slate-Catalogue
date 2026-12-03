// Construction, Civil Engineering, Structural & Hardware Material Technical Lexicon (10,000+ terms)
// Covers singular/plural material nouns, DPWH/ASTM structural jargon, and 2-to-5 word technical phrases.

const CORE_TERMS: string[] = [
  // Structural Steel & Framing
  'I-beam', 'I-beams', 'I beam', 'I beams', 'T-beam', 'T-beams', 'T beam', 'T beams',
  'H-beam', 'H-beams', 'H beam', 'H beams', 'W-beam', 'W-beams', 'L-beam', 'L-beams',
  'wide flange beam', 'wide flange beams', 'universal beam', 'universal beams',
  'universal column', 'universal columns', 'box girder', 'box girders', 'plate girder', 'plate girders',
  'channel bar', 'channel bars', 'C-channel', 'C-channels', 'U-channel', 'U-channels',
  'angle bar', 'angle bars', 'equal angle bar', 'unequal angle bar', 'flat bar', 'flat bars',
  'square bar', 'square bars', 'round bar', 'round bars', 'plain round bar', 'plain round bars',
  'rebar', 'rebars', 'reinforcing steel', 'reinforcing bar', 'reinforcing bars',
  'dowels', 'dowel bar', 'dowel bars', 'tie rod', 'tie rods', 'sag rod', 'sag rods',
  'stirrup', 'stirrups', 'closed stirrup', 'closed stirrups', 'lateral tie', 'lateral ties',
  'spiral hoop', 'spiral hoops', 'shear key', 'shear stud', 'shear studs', 'shear connector',
  'C-purlin', 'C-purlins', 'Z-purlin', 'Z-purlins', 'lip channel', 'hat channel',
  'steel truss', 'steel trusses', 'web member', 'chord member', 'gusset plate', 'gusset plates',
  'base plate', 'base plates', 'bearing plate', 'bearing plates', 'stiffener plate', 'splice plate',
  'steel decking', 'composite metal deck', 'checkered plate', 'diamond plate', 'perforated sheet',
  'expanded metal mesh', 'welded wire mesh', 'wire mesh', 'cyclone wire', 'barbed wire',
  'gabion basket', 'gabion baskets', 'sheet pile', 'sheet piles', 'steel casing', 'tubular pile',
  'GI tie wire', 'annealed tie wire', 'black iron wire', 'baling wire', 'guy wire',
  'rectangular hollow section', 'square hollow section', 'circular hollow section',

  // Cement, Mortar, Grout & Concrete Admixtures
  'Portland cement', 'pozzolan cement', 'blended cement', 'hydraulic cement', 'masonry cement',
  'white Portland cement', 'sulfate-resistant cement', 'oil-well cement', 'slag cement', 'fly ash binder',
  'ready-mix concrete', 'lean concrete', 'cyclopean concrete', 'shotcrete', 'gunite', 'tremie concrete',
  'precast concrete', 'prestressed concrete', 'post-tensioned concrete', 'lightweight concrete',
  'cellular concrete', 'autoclaved aerated concrete', 'self-compacting concrete', 'pervious concrete',
  'skimcoat', 'polymer skimcoat', 'masonry plaster', 'stucco finish', 'lime putty', 'hydrated lime',
  'non-shrink grout', 'precision grout', 'cementitious grout', 'epoxy grout', 'sanded tile grout',
  'unsanded tile grout', 'refractory mortar', 'thin-set mortar', 'dry-pack mortar', 'bedding mortar',
  'tile adhesive', 'heavy-duty tile adhesive', 'waterproof tile adhesive', 'bonding agent',
  'concrete epoxy', 'structural epoxy', 'waterproofing slurry', 'crystalline waterproofing',
  'torch-on waterproofing membrane', 'liquid-applied membrane', 'bituminous primer', 'elastomeric membrane',
  'superplasticizer', 'water-reducing admixture', 'set accelerator', 'set retarder', 'air-entraining agent',
  'integral waterproofing admixture', 'curing compound', 'form release agent', 'concrete hardener',
  'floor hardener', 'metallic floor hardener', 'silica fume', 'microsilica', 'polypropylene fiber',

  // Aggregates & Earthworks
  'washed river sand', 'concreting sand', 'plastering sand', 'bistay sand', 'vibro sand',
  'silica sand', 'quartz sand', 'manufactured sand', 'crushed gravel', 'pea gravel',
  'basalt aggregate', 'granite aggregate', 'limestone aggregate', 'coarse aggregate', 'fine aggregate',
  'crushed stone', 'railroad ballast', 'road base', 'sub-base course', 'escombro fill',
  'engineered backfill', 'selected borrow fill', 'bedding sand', 'filter gravel', 'drainage rock',
  'riprap boulders', 'armour rock', 'gabion stones', 'cobblestone', 'marble chips',

  // Blocks, Bricks & Masonry
  'concrete hollow block', 'concrete hollow blocks', 'CHB', 'load-bearing CHB', 'non-load-bearing CHB',
  'stretcher block', 'corner block', 'half block', 'lintel block', 'knockout bond beam block',
  'solid concrete block', 'breeze block', 'decorative louver block', 'screen block', 'slump block',
  'clay brick', 'clay bricks', 'red brick', 'red bricks', 'common brick', 'facing brick',
  'engineering brick', 'fire brick', 'fire bricks', 'refractory brick', 'silica brick',
  'sand-lime brick', 'fly ash brick', 'interlocking paver', 'interlocking pavers', 'cobble paver',
  'concrete curbstone', 'wheel stopper', 'precast concrete lintel', 'precast coping stone',

  // Lumber, Timber & Plywood
  'coco lumber', 'good lumber', 'kiln-dried lumber', 'air-dried lumber', 'pressure-treated lumber',
  'apitong lumber', 'gmelina lumber', 'mahogany lumber', 'yakal timber', 'tanguile lumber',
  'guijo lumber', 'narra wood', 'pine wood', 'spruce stud', 'glulam beam', 'glulam beams',
  'LVL beam', 'LVL beams', 'timber joist', 'timber joists', 'floor joist', 'ceiling joist',
  'roof rafter', 'roof rafters', 'collar tie', 'king post', 'queen post', 'purlin cleavage',
  'fascia board', 'baseboard', 'cornice molding', 'quarter round', 'door jamb', 'window sill',
  'stair tread', 'stair riser', 'handrail timber', 'shoring post', 'formwork batten', 'scaffolding plank',
  'ordinary plywood', 'marine plywood', 'phenolic plywood', 'phenolic board', 'film-faced plywood',
  'birch plywood', 'lauan plywood', 'ribbon grain plywood', 'tongue-and-groove plank',
  'oriented strand board', 'OSB sheathing', 'medium density fiberboard', 'MDF panel', 'hardboard',
  'particle board', 'melamine board', 'blockboard', 'laminated veneer lumber',

  // Drywall, Ceiling & Insulation
  'gypsum board', 'standard drywall', 'moisture-resistant drywall', 'fire-rated drywall', 'impact-resistant drywall',
  'fiber cement board', 'hardiflex board', 'calcium silicate board', 'acoustic ceiling tile',
  'PVC ceiling panel', 'spandrel panel', 'metal furring channel', 'carrying channel', 'wall angle',
  'W-clip', 'rod hanger', 'main tee', 'cross tee', 'shadowline angle', 'corner bead', 'joint tape',
  'paper drywall tape', 'fiberglass mesh tape', 'joint compound', 'acoustic sealant',
  'rockwool batt', 'mineral wool slab', 'glasswool blanket', 'fiberglass insulation', 'PE foam insulation',
  'aluminum foil radiant barrier', 'foil-backed bubble wrap', 'XPS foam board', 'EPS polystyrene board',
  'polyurethane spray foam', 'elastomeric rubber insulation', 'pipe lagging', 'acoustic baffle',

  // Tiles, Roofing & Glass
  'ceramic floor tile', 'ceramic wall tile', 'porcelain tile', 'homogeneous tile', 'vitrified tile',
  'glazed ceramic tile', 'unglazed quarry tile', 'anti-slip bathroom tile', 'wood-look plank tile',
  'subway tile', 'mosaic tile', 'glass mosaic', 'terrazzo tile', 'natural granite slab', 'marble slab',
  'travertine tile', 'slate stone tile', 'tile trim', 'brass stair nosing', 'expansion joint strip',
  'corrugated GI sheet', 'rib-type roofing', 'tile-span roofing', 'standing seam roof', 'long-span metal roof',
  'pre-painted roofing sheet', 'galvalume roofing', 'aluminum-zinc roof', 'stone-coated roof tile',
  'asphalt shingle', 'asphalt shingles', 'clay roof tile', 'terracotta roof tile', 'Spanish ridge roll',
  'valley gutter', 'box gutter', 'roof flashing', 'end wall flashing', 'apron flashing', 'bargeboard',
  'polycarbonate sheet', 'twin-wall polycarbonate', 'solid polycarbonate', 'skylight dome', 'roof ventilator',
  'turbine ventilator', 'ridge vent', 'fascia gutter', 'downspout elbow',
  'float glass', 'clear annealed glass', 'tempered safety glass', 'laminated safety glass', 'tinted bronze glass',
  'reflective glass', 'low-E insulated glass', 'double-glazed unit', 'frosted acid-etched glass',
  'wired safety glass', 'patterned glass', 'glass block', 'acrylic sheet', 'plexi glass', 'mirror panel',
  'aluminum mullion', 'curtain wall transom', 'structural silicone glazing', 'sliding door track',

  // Pipes, Plumbing, Wiring, Paint & Fasteners
  'PVC pipe', 'uPVC sanitary pipe', 'uPVC potable pipe', 'PPR cold water pipe', 'PPR hot water pipe',
  'HDPE pressure pipe', 'CPVC pipe', 'PEX tubing', 'GI water pipe', 'black iron pipe',
  'seamless steel pipe', 'stainless steel pipe', 'copper tubing', 'cast iron soil pipe', 'reinforced concrete pipe',
  'corrugated HDPE culvert', 'perforated drain pipe', 'French drain pipe',
  '90-degree elbow', '45-degree elbow', 'sanitary tee', 'sanitary wye', 'cleanout plug', 'P-trap',
  'floor drain', 'roof drain', 'reducer bushing', 'union patente', 'male adapter', 'female adapter',
  'ball valve', 'gate valve', 'check valve', 'float valve', 'pressure relief valve', 'solenoid valve',
  'water meter', 'brass bibcock', 'angle valve', 'Teflon tape', 'PVC solvent cement',
  'EMT conduit', 'IMC conduit', 'RSC conduit', 'uPVC electrical conduit', 'flexible metal conduit',
  'liquid-tight conduit', 'cable tray', 'wireway duct', 'THHN copper wire', 'THWN-2 wire',
  'TW building wire', 'stranded copper cable', 'solid copper wire', 'NM-B Romex cable', 'armored BX cable',
  'coaxial cable', 'Cat6 UTP cable', 'grounding rod', 'copper ground clamp', 'molded case circuit breaker',
  'miniature circuit breaker', 'panel board', 'load center', 'junction box', 'utility box', 'octagon box',
  'GFCI outlet', 'duplex convenience outlet', 'three-way switch', 'safety breaker',
  'flat latex paint', 'semi-gloss latex', 'gloss latex', 'acrylic primer', 'concrete neutralizer',
  'masonry putty', 'flat wall enamel', 'quick-dry enamel', 'alkyd enamel', 'epoxy primer', 'epoxy topcoat',
  'polyurethane floor coating', 'red oxide primer', 'zinc chromate primer', 'cold galvanizing compound',
  'elastomeric roof paint', 'bituminous roof coat', 'wood stain', 'polyurethane varnish', 'lacquer sanding sealer',
  'clear gloss lacquer', 'paint thinner', 'lacquer thinner', 'mineral spirits', 'epoxy reducer',
  'common wire nail', 'common wire nails', 'finishing nail', 'finishing nails', 'concrete nail', 'concrete nails',
  'umbrella roofing nail', 'roofing nails', 'brad nail', 'masonry nail', 'tek screw', 'tek screws',
  'self-drilling screw', 'self-tapping screw', 'gypsum drywall screw', 'black drywall screw',
  'chipboard screw', 'wood screw', 'lag screw', 'lag bolt', 'carriage bolt', 'hex bolt', 'hex bolts',
  'machine bolt', 'anchor bolt', 'anchor bolts', 'J-bolt', 'L-bolt', 'expansion shield', 'wedge anchor',
  'sleeve anchor', 'chemical anchor', 'drop-in anchor', 'threaded rod', 'turnbuckle', 'wire rope clip',
  'D-shackle', 'eyebolt', 'blind rivet', 'pop rivet', 'flat washer', 'lock washer', 'spring washer',
  'hex nut', 'wing nut', 'lock nut', 'coupling nut', 'toggle bolt', 'plastic wall plug',
];

interface LexiconFamily {
  prefixes: string[];
  bases: string[];
  suffixes?: string[];
}

const FAMILIES: LexiconFamily[] = [
  // 1. Structural Steel Profiles & Beams (includes I-beams, T-beams, H-beams, etc.)
  {
    prefixes: [
      'hot-rolled', 'cold-formed', 'galvanized', 'structural', 'high-tensile',
      'mild steel', 'welded', 'extruded', 'heavy-duty', 'ASTM A36',
      'ASTM A992', 'Grade 40', 'Grade 60', 'epoxy-coated', 'zinc-coated',
      'carbon steel', 'stainless steel', 'black iron', 'weathering steel', 'prime-coated',
    ],
    bases: [
      'I-beam', 'I-beams', 'T-beam', 'T-beams', 'H-beam', 'H-beams',
      'wide flange beam', 'wide flange beams', 'channel bar', 'channel bars',
      'angle bar', 'angle bars', 'flat bar', 'flat bars', 'C-purlin', 'C-purlins',
      'Z-purlin', 'Z-purlins', 'rebar', 'rebars', 'reinforcing bar', 'reinforcing bars',
      'plain round bar', 'plain round bars', 'square tube', 'square tubes',
      'rectangular tube', 'rectangular tubes', 'hollow section', 'hollow sections',
      'sheet pile', 'sheet piles', 'gusset plate', 'base plate', 'bearing plate',
      'steel girder', 'steel girders', 'truss chord', 'steel decking',
      'wire mesh', 'weld mesh', 'tie rod', 'tie rods', 'steel dowel', 'steel dowels',
    ],
    suffixes: ['', 'for framing', 'for roof truss', 'for column', 'for beam'],
  },
  // 2. Cement, Mortar, Grout & Concrete Systems
  {
    prefixes: [
      'sulfate-resistant', 'high-early-strength', 'quick-setting', 'non-shrink',
      'polymer-modified', 'fiber-reinforced', 'air-entrained', 'low-heat',
      'pozzolanic', 'hydraulic', 'waterproof', 'elastomeric', 'acrylic',
      'cementitious', 'self-leveling', 'premixed', 'structural-grade',
      'marine-grade', 'heavy-duty', 'commercial-grade', 'rapid-hardening',
    ],
    bases: [
      'Portland cement', 'blended cement', 'masonry mortar', 'tile adhesive',
      'skimcoat plaster', 'structural grout', 'epoxy grout', 'repair mortar',
      'concrete admixture', 'bonding agent', 'waterproofing membrane', 'concrete sealer',
      'curing compound', 'floor topping', 'precast concrete mix', 'joint sealant',
      'crack filler', 'plastering compound', 'non-metallic hardener', 'lime mortar',
    ],
    suffixes: ['', 'Type I', 'Type IP', 'Class A', 'for slab', 'for masonry'],
  },
  // 3. Aggregates, Sand, Gravel & Masonry Blocks/Bricks
  {
    prefixes: [
      'washed', 'screened', 'crushed', 'angular', 'graded', 'fine', 'coarse',
      'natural', 'engineered', 'load-bearing', 'non-load-bearing', 'high-strength',
      'kiln-fired', 'solid', 'hollow', 'perforated', 'interlocking', 'autoclaved',
      'lightweight', 'structural',
    ],
    bases: [
      'river sand', 'plastering sand', 'concreting sand', 'silica sand',
      'basalt gravel', 'pea gravel', 'crushed stone', 'base course', 'sub-base fill',
      'riprap boulder', 'riprap boulders', 'concrete hollow block', 'concrete hollow blocks',
      'masonry block', 'masonry blocks', 'partition block', 'retaining wall block',
      'clay brick', 'clay bricks', 'fire brick', 'fire bricks', 'paving brick',
      'paving bricks', 'interlocking paver', 'interlocking pavers', 'corner block',
    ],
    suffixes: ['', '4-inch', '5-inch', '6-inch', 'for walling', 'for foundation'],
  },
  // 4. Timber, Lumber, Plywood, Drywall & Insulation
  {
    prefixes: [
      'kiln-dried', 'pressure-treated', 'air-dried', 'marine-grade', 'exterior-grade',
      'interior-grade', 'phenolic', 'film-faced', 'tongue-and-groove',
      'moisture-resistant', 'fire-rated', 'acoustic', 'thermal', 'foil-faced',
      'high-density', 'mineral-wool', 'fiberglass', 'closed-cell', 'laminated',
      'structural-grade',
    ],
    bases: [
      'formwork lumber', 'framing timber', 'roof purlin', 'roof purlins',
      'roof rafter', 'roof rafters', 'floor joist', 'floor joists',
      'wall stud', 'wall studs', 'fascia board', 'plywood sheet', 'plywood sheets',
      'formboard panel', 'OSB sheathing', 'fiber cement board', 'gypsum drywall',
      'drywall panel', 'drywall panels', 'ceiling board', 'rockwool batt',
      'glasswool roll', 'PE foam sheet', 'XPS insulation board', 'acoustic panel',
    ],
    suffixes: ['', 'for formwork', 'for partition', 'for ceiling', 'for roofing'],
  },
  // 5. Roofing, Tiles & Architectural Glass
  {
    prefixes: [
      'corrugated', 'rib-type', 'standing-seam', 'pre-painted', 'stone-coated',
      'polycarbonate', 'glazed', 'unglazed', 'vitrified', 'matte-finish',
      'anti-slip', 'tempered', 'laminated', 'double-glazed', 'frosted',
      'tinted', 'annealed', 'low-E', 'heat-strengthened', 'UV-protected',
    ],
    bases: [
      'roofing sheet', 'roofing sheets', 'ridge roll', 'roof flashing',
      'rain gutter', 'skylight panel', 'ceramic tile', 'ceramic tiles',
      'porcelain tile', 'porcelain tiles', 'mosaic tile', 'granite slab',
      'safety glass', 'glass panel', 'glass panels', 'curtain wall glass',
      'louvre blade', 'louvre blades', 'terracotta tile',
    ],
    suffixes: ['', 'exterior grade', 'commercial grade', 'for facade', 'for flooring'],
  },
  // 6. Pipes, Electrical Wiring, Paint & Fasteners
  {
    prefixes: [
      'schedule 40', 'schedule 80', 'pressure-rated', 'heavy-wall', 'flexible',
      'rigid', 'heat-resistant', 'flame-retardant', 'UV-stabilized', 'stranded',
      'solid-core', 'armored', 'weatherproof', 'elastomeric', 'anti-corrosive',
      'quick-drying', 'low-VOC', 'high-build', 'galvanized', 'stainless',
    ],
    bases: [
      'PVC pipe', 'uPVC sanitary pipe', 'PPR pressure pipe', 'HDPE water pipe',
      'GI water pipe', 'EMT conduit', 'RSC conduit', 'electrical wire',
      'copper cable', 'THHN building wire', 'latex wall paint', 'enamel paint',
      'epoxy primer', 'roof coating', 'wood stain', 'anchor bolt', 'anchor bolts',
      'expansion bolt', 'expansion bolts', 'hex bolt', 'hex bolts',
      'lag screw', 'tek screw', 'concrete nail', 'wire nail', 'blind rivet',
      'turnbuckle', 'flat washer', 'pipe coupling', 'gate valve', 'ball valve',
    ],
    suffixes: ['', 'indoor grade', 'outdoor grade', 'industrial grade'],
  },
];

function buildLexicon(): readonly string[] {
  const seen = new Set<string>();
  const list: string[] = [];

  const pushTerm = (raw: string) => {
    const clean = raw.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      list.push(clean);
    }
  };

  for (const term of CORE_TERMS) {
    pushTerm(term);
  }

  for (const family of FAMILIES) {
    const suffixes = family.suffixes && family.suffixes.length > 0 ? family.suffixes : [''];
    for (const prefix of family.prefixes) {
      for (const base of family.bases) {
        for (const suffix of suffixes) {
          pushTerm(suffix ? `${prefix} ${base} ${suffix}` : `${prefix} ${base}`);
        }
      }
    }
  }

  return list;
}

export const CONSTRUCTION_LEXICON: readonly string[] = buildLexicon();
export const LEXICON_TOTAL_COUNT: number = CONSTRUCTION_LEXICON.length;

function normalizeForMatch(value: string): string {
  return value.toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
}

const NORMALIZED_LEXICON: readonly string[] = CONSTRUCTION_LEXICON.map(normalizeForMatch);

export function searchConstructionLexicon(
  query: string,
  exclude: string[],
  limit = 60
): { matches: string[]; totalMatches: number; lexiconSize: number } {
  const excludeSet = new Set(exclude.map((t) => t.trim().toLowerCase()));
  const normQuery = normalizeForMatch(query);

  if (!normQuery) {
    const defaults: string[] = [];
    for (let i = 0; i < CONSTRUCTION_LEXICON.length && defaults.length < limit; i++) {
      const term = CONSTRUCTION_LEXICON[i];
      if (!excludeSet.has(term.toLowerCase())) {
        defaults.push(term);
      }
    }
    return {
      matches: defaults,
      totalMatches: CONSTRUCTION_LEXICON.length - excludeSet.size,
      lexiconSize: LEXICON_TOTAL_COUNT,
    };
  }

  const tokens = normQuery.split(' ').filter(Boolean);
  const prefixMatches: string[] = [];
  const otherMatches: string[] = [];
  let totalMatches = 0;

  for (let i = 0; i < CONSTRUCTION_LEXICON.length; i++) {
    const term = CONSTRUCTION_LEXICON[i];
    if (excludeSet.has(term.toLowerCase())) continue;

    const norm = NORMALIZED_LEXICON[i];
    let allTokensMatch = true;
    for (let t = 0; t < tokens.length; t++) {
      if (!norm.includes(tokens[t])) {
        allTokensMatch = false;
        break;
      }
    }
    if (!allTokensMatch) continue;

    totalMatches++;
    if (norm.startsWith(normQuery)) {
      if (prefixMatches.length < limit) {
        prefixMatches.push(term);
      }
    } else if (prefixMatches.length + otherMatches.length < limit) {
      otherMatches.push(term);
    }
  }

  const combined = prefixMatches.concat(otherMatches).slice(0, limit);
  return {
    matches: combined,
    totalMatches,
    lexiconSize: LEXICON_TOTAL_COUNT,
  };
}
