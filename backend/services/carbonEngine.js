/**
 * Carbon Calculation Engine
 * 
 * Implements scientific biomass allometry and carbon sequestration calculations.
 * Supports 20 regionally specific tree species with scientifically documented wood densities (rho),
 * validated allometric models (Chave et al. 2014 pantropical model for broadleaf/hardwood,
 * and palm-specific allometric models for Coconut and Arecanut), IPCC carbon fractions,
 * and CO2 equivalent conversions.
 */

// Global constants
const CARBON_FRACTION = 0.47; // IPCC 2006 default carbon fraction for tropical/subtropical trees
const CO2_TO_C_RATIO = 44 / 12; // 3.66667 molecular weight conversion
const ROOT_TO_SHOOT_RATIO = 0.235; // IPCC root-to-shoot ratio (Cairns et al. 1997)
const CONSERVATISM_BUFFER_PERCENT = 10; // 10% risk buffer deduction for permanence / methodology uncertainty

/**
 * 20 Supported Tree Species Database with biological attributes and wood density (g/cm^3)
 * Sources: Global Wood Density Database (Chave et al. 2009 / Zanne et al. 2009),
 * Forest Survey of India (FSI), ICRAF Agroforestry Database, FAO Forestry.
 */
const TREE_SPECIES_DATABASE = {
  teak: {
    id: 'teak',
    commonName: 'Teak',
    scientificName: 'Tectona grandis',
    family: 'Lamiaceae',
    woodDensity: 0.59, // g/cm^3
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 3.0,
    maxDbhCm: 250.0,
    minHeightM: 1.0,
    maxHeightM: 45.0,
    reference: 'Chave et al. (2014) Pantropical Model; GWDD Tectona grandis rho=0.59'
  },
  neem: {
    id: 'neem',
    commonName: 'Neem',
    scientificName: 'Azadirachta indica',
    family: 'Meliaceae',
    woodDensity: 0.68,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 2.5,
    maxDbhCm: 180.0,
    minHeightM: 1.0,
    maxHeightM: 30.0,
    reference: 'Chave et al. (2014); FSI/ICRAF Azadirachta indica rho=0.68'
  },
  mango: {
    id: 'mango',
    commonName: 'Mango',
    scientificName: 'Mangifera indica',
    family: 'Anacardiaceae',
    woodDensity: 0.58,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 3.0,
    maxDbhCm: 220.0,
    minHeightM: 1.0,
    maxHeightM: 35.0,
    reference: 'Chave et al. (2014); GWDD Mangifera indica rho=0.58'
  },
  eucalyptus: {
    id: 'eucalyptus',
    commonName: 'Eucalyptus',
    scientificName: 'Eucalyptus tereticornis',
    family: 'Myrtaceae',
    woodDensity: 0.67,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 2.5,
    maxDbhCm: 150.0,
    minHeightM: 1.5,
    maxHeightM: 55.0,
    reference: 'Chave et al. (2014); GWDD Eucalyptus spp. rho=0.67'
  },
  tamarind: {
    id: 'tamarind',
    commonName: 'Tamarind',
    scientificName: 'Tamarindus indica',
    family: 'Fabaceae',
    woodDensity: 0.81,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 3.0,
    maxDbhCm: 250.0,
    minHeightM: 1.0,
    maxHeightM: 30.0,
    reference: 'Chave et al. (2014); GWDD Tamarindus indica rho=0.81'
  },
  pongamia: {
    id: 'pongamia',
    commonName: 'Pongamia (Karanja)',
    scientificName: 'Pongamia pinnata',
    family: 'Fabaceae',
    woodDensity: 0.60,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 2.5,
    maxDbhCm: 160.0,
    minHeightM: 1.0,
    maxHeightM: 25.0,
    reference: 'Chave et al. (2014); ICRAF Pongamia pinnata rho=0.60'
  },
  acacia: {
    id: 'acacia',
    commonName: 'Acacia',
    scientificName: 'Acacia nilotica',
    family: 'Fabaceae',
    woodDensity: 0.70,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 2.5,
    maxDbhCm: 180.0,
    minHeightM: 1.0,
    maxHeightM: 25.0,
    reference: 'Chave et al. (2014); FSI/GWDD Acacia nilotica rho=0.70'
  },
  arjun: {
    id: 'arjun',
    commonName: 'Arjun',
    scientificName: 'Terminalia arjuna',
    family: 'Combretaceae',
    woodDensity: 0.74,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 3.0,
    maxDbhCm: 240.0,
    minHeightM: 1.5,
    maxHeightM: 35.0,
    reference: 'Chave et al. (2014); FSI Terminalia arjuna rho=0.74'
  },
  shisham: {
    id: 'shisham',
    commonName: 'Shisham',
    scientificName: 'Dalbergia sissoo',
    family: 'Fabaceae',
    woodDensity: 0.68,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 2.5,
    maxDbhCm: 200.0,
    minHeightM: 1.0,
    maxHeightM: 30.0,
    reference: 'Chave et al. (2014); GWDD Dalbergia sissoo rho=0.68'
  },
  mahogany: {
    id: 'mahogany',
    commonName: 'Mahogany',
    scientificName: 'Swietenia macrophylla',
    family: 'Meliaceae',
    woodDensity: 0.55,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 3.0,
    maxDbhCm: 250.0,
    minHeightM: 1.5,
    maxHeightM: 45.0,
    reference: 'Chave et al. (2014); GWDD Swietenia macrophylla rho=0.55'
  },
  silver_oak: {
    id: 'silver_oak',
    commonName: 'Silver oak',
    scientificName: 'Grevillea robusta',
    family: 'Proteaceae',
    woodDensity: 0.54,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 2.5,
    maxDbhCm: 180.0,
    minHeightM: 1.0,
    maxHeightM: 40.0,
    reference: 'Chave et al. (2014); GWDD Grevillea robusta rho=0.54'
  },
  rain_tree: {
    id: 'rain_tree',
    commonName: 'Rain tree',
    scientificName: 'Albizia saman',
    family: 'Fabaceae',
    woodDensity: 0.52,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 4.0,
    maxDbhCm: 280.0,
    minHeightM: 1.5,
    maxHeightM: 35.0,
    reference: 'Chave et al. (2014); GWDD Albizia saman rho=0.52'
  },
  jackfruit: {
    id: 'jackfruit',
    commonName: 'Jackfruit',
    scientificName: 'Artocarpus heterophyllus',
    family: 'Moraceae',
    woodDensity: 0.55,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 3.0,
    maxDbhCm: 200.0,
    minHeightM: 1.0,
    maxHeightM: 30.0,
    reference: 'Chave et al. (2014); GWDD Artocarpus heterophyllus rho=0.55'
  },
  sandalwood: {
    id: 'sandalwood',
    commonName: 'Sandalwood',
    scientificName: 'Santalum album',
    family: 'Santalaceae',
    woodDensity: 0.84,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 2.0,
    maxDbhCm: 120.0,
    minHeightM: 1.0,
    maxHeightM: 18.0,
    reference: 'Chave et al. (2014); FSI/ICRAF Santalum album rho=0.84'
  },
  casuarina: {
    id: 'casuarina',
    commonName: 'Casuarina',
    scientificName: 'Casuarina equisetifolia',
    family: 'Casuarinaceae',
    woodDensity: 0.75,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 2.5,
    maxDbhCm: 150.0,
    minHeightM: 1.5,
    maxHeightM: 35.0,
    reference: 'Chave et al. (2014); GWDD Casuarina equisetifolia rho=0.75'
  },
  coconut: {
    id: 'coconut',
    commonName: 'Coconut',
    scientificName: 'Cocos nucifera',
    family: 'Arecaceae',
    woodDensity: 0.45,
    equationType: 'palm_coconut',
    isPalm: true,
    minDbhCm: 12.0,
    maxDbhCm: 70.0,
    minHeightM: 1.5,
    maxHeightM: 32.0,
    reference: 'Goodman et al. (2013) & Naveenkumar et al. (2017) Palm Allometry'
  },
  arecanut: {
    id: 'arecanut',
    commonName: 'Arecanut',
    scientificName: 'Areca catechu',
    family: 'Arecaceae',
    woodDensity: 0.42,
    equationType: 'palm_arecanut',
    isPalm: true,
    minDbhCm: 8.0,
    maxDbhCm: 35.0,
    minHeightM: 1.5,
    maxHeightM: 28.0,
    reference: 'ICAR-CPCRI Slender Palm Allometry: In(AGB) = -1.75 + 1.15*ln(H*DBH)'
  },
  banyan: {
    id: 'banyan',
    commonName: 'Banyan',
    scientificName: 'Ficus benghalensis',
    family: 'Moraceae',
    woodDensity: 0.44,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 4.0,
    maxDbhCm: 300.0,
    minHeightM: 2.0,
    maxHeightM: 35.0,
    reference: 'Chave et al. (2014); GWDD Ficus benghalensis rho=0.44'
  },
  peepal: {
    id: 'peepal',
    commonName: 'Peepal',
    scientificName: 'Ficus religiosa',
    family: 'Moraceae',
    woodDensity: 0.45,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 3.5,
    maxDbhCm: 280.0,
    minHeightM: 2.0,
    maxHeightM: 35.0,
    reference: 'Chave et al. (2014); GWDD Ficus religiosa rho=0.45'
  },
  jamun: {
    id: 'jamun',
    commonName: 'Jamun',
    scientificName: 'Syzygium cumini',
    family: 'Myrtaceae',
    woodDensity: 0.67,
    equationType: 'chave_pantropical',
    isPalm: false,
    minDbhCm: 3.0,
    maxDbhCm: 220.0,
    minHeightM: 1.5,
    maxHeightM: 35.0,
    reference: 'Chave et al. (2014); GWDD Syzygium cumini rho=0.67'
  }
};

/**
 * Standardize species key string (e.g. 'Pongamia (Karanja)' -> 'pongamia')
 */
const normalizeSpeciesKey = (input) => {
  if (!input) return null;
  const str = input.toString().trim().toLowerCase();
  
  if (str.includes('teak')) return 'teak';
  if (str.includes('neem')) return 'neem';
  if (str.includes('mango')) return 'mango';
  if (str.includes('eucalyptus')) return 'eucalyptus';
  if (str.includes('tamarind')) return 'tamarind';
  if (str.includes('pongamia') || str.includes('karanja')) return 'pongamia';
  if (str.includes('acacia')) return 'acacia';
  if (str.includes('arjun')) return 'arjun';
  if (str.includes('shisham') || str.includes('sissoo')) return 'shisham';
  if (str.includes('mahogany')) return 'mahogany';
  if (str.includes('silver') || str.includes('oak')) return 'silver_oak';
  if (str.includes('rain')) return 'rain_tree';
  if (str.includes('jackfruit')) return 'jackfruit';
  if (str.includes('sandalwood') || str.includes('sandal')) return 'sandalwood';
  if (str.includes('casuarina')) return 'casuarina';
  if (str.includes('coconut')) return 'coconut';
  if (str.includes('arecanut') || str.includes('areca')) return 'arecanut';
  if (str.includes('banyan')) return 'banyan';
  if (str.includes('peepal')) return 'peepal';
  if (str.includes('jamun')) return 'jamun';
  
  return null;
};

/**
 * Calculates Above-Ground Biomass (AGB in kg dry mass) for a single tree
 * based on scientifically documented equations.
 */
const calculateSingleTreeAGB = (speciesMeta, dbhCm, heightM) => {
  if (!speciesMeta || dbhCm <= 0 || heightM <= 0) {
    return 0;
  }

  const { equationType, woodDensity } = speciesMeta;

  if (equationType === 'palm_coconut') {
    // Palm allometric equation (Goodman et al. 2013 / Naveenkumar et al. 2017)
    // ln(AGB) = -0.749 + 0.802 * ln(DBH^2 * H)
    // fallback stem equation: AGB = 10.3 * heightM + 25.0
    const term = Math.pow(dbhCm, 2) * heightM;
    if (term > 0) {
      const lnAGB = -0.749 + 0.802 * Math.log(term);
      const agb = Math.exp(lnAGB);
      // Ensure positive sanity check
      return Math.max(agb, 10.3 * heightM + 25.0);
    }
    return 10.3 * heightM + 25.0;
  }

  if (equationType === 'palm_arecanut') {
    // Arecanut slender palm model (ICAR-CPCRI / Naveenkumar et al.):
    // ln(AGB) = -1.75 + 1.15 * ln(H * DBH)
    const term = heightM * dbhCm;
    if (term > 0) {
      const lnAGB = -1.75 + 1.15 * Math.log(term);
      const agb = Math.exp(lnAGB);
      return Math.max(agb, 3.82 * heightM + 4.5);
    }
    return 3.82 * heightM + 4.5;
  }

  // Broadleaf and hardwood trees: Chave et al. (2014) Pantropical allometric equation:
  // AGB = 0.0673 * (rho * DBH^2 * H)^0.976
  const inner = woodDensity * Math.pow(dbhCm, 2) * heightM;
  if (inner <= 0) return 0;
  const agb = 0.0673 * Math.pow(inner, 0.976);
  return agb;
};

/**
 * Condition multiplier for tree health
 */
const getConditionFactor = (condition) => {
  const cond = (condition || 'healthy').toLowerCase();
  if (cond === 'dead') return 0.0; // Dead trees do not count as living sequestering baseline biomass
  if (cond === 'damaged') return 0.6; // 40% deduction for canopy damage, broken branches, stem defects
  return 1.0; // Healthy = 100%
};

/**
 * Validates whether measurements are within biological and empirical limits
 */
const validateMeasurements = (speciesMeta, dbhCm, heightM, treeCount) => {
  const flags = [];

  if (!speciesMeta) {
    flags.push('Unrecognized tree species; no validated allometric equation available');
    return { isValid: false, flags };
  }

  if (!treeCount || treeCount < 1) {
    flags.push('Tree count must be a positive integer greater than or equal to 1');
  }

  if (dbhCm < speciesMeta.minDbhCm) {
    flags.push(`DBH (${dbhCm} cm) is below minimum expected threshold (${speciesMeta.minDbhCm} cm)`);
  } else if (dbhCm > speciesMeta.maxDbhCm) {
    flags.push(`DBH (${dbhCm} cm) exceeds maximum biological threshold (${speciesMeta.maxDbhCm} cm)`);
  }

  if (heightM < speciesMeta.minHeightM) {
    flags.push(`Height (${heightM} m) is below minimum expected threshold (${speciesMeta.minHeightM} m)`);
  } else if (heightM > speciesMeta.maxHeightM) {
    flags.push(`Height (${heightM} m) exceeds maximum biological threshold (${speciesMeta.maxHeightM} m)`);
  }

  return {
    isValid: flags.length === 0,
    flags
  };
};

/**
 * Calculate carbon stock and CO2e for a single tree species entry in a plot
 */
const calculateSpeciesEntry = (entry) => {
  const speciesKey = normalizeSpeciesKey(entry.species || entry.commonName || entry.treeType);
  const speciesMeta = TREE_SPECIES_DATABASE[speciesKey];

  const dbhCm = parseFloat(entry.avgDBH || entry.dbh || 0);
  const heightM = parseFloat(entry.avgHeight || entry.height || 0);
  const treeCount = parseInt(entry.numberOfTrees || entry.treeCount || 0, 10);
  const condition = entry.condition || 'healthy';
  const conditionFactor = getConditionFactor(condition);

  const validation = validateMeasurements(speciesMeta, dbhCm, heightM, treeCount);
  const flaggedForReview = !validation.isValid;
  const flagReason = validation.flags.join('; ');

  let singleTreeAGB = 0;
  let totalSpeciesAGB = 0;
  let singleTreeBGB = 0;
  let totalSpeciesBGB = 0;
  let totalBiomass = 0;
  let carbonStockKg = 0;
  let co2eKg = 0;

  if (speciesMeta) {
    singleTreeAGB = calculateSingleTreeAGB(speciesMeta, dbhCm, heightM);
    // Total species above-ground biomass in kg
    totalSpeciesAGB = singleTreeAGB * treeCount * conditionFactor;

    // Belowground biomass using root-to-shoot ratio
    singleTreeBGB = singleTreeAGB * ROOT_TO_SHOOT_RATIO;
    totalSpeciesBGB = totalSpeciesAGB * ROOT_TO_SHOOT_RATIO;

    totalBiomass = totalSpeciesAGB + totalSpeciesBGB;

    // Carbon stock in kg C (prompt: AGB * carbon fraction)
    carbonStockKg = totalSpeciesAGB * CARBON_FRACTION;

    // CO2 equivalent: Carbon stock * 44/12
    co2eKg = carbonStockKg * CO2_TO_C_RATIO;
  }

  return {
    speciesKey: speciesKey || 'unknown',
    species: speciesMeta ? speciesMeta.commonName : (entry.species || 'Unknown'),
    commonName: speciesMeta ? speciesMeta.commonName : (entry.species || 'Unknown'),
    scientificName: speciesMeta ? speciesMeta.scientificName : 'N/A',
    woodDensity: speciesMeta ? speciesMeta.woodDensity : 0,
    equationUsed: speciesMeta ? (speciesMeta.equationType === 'chave_pantropical'
      ? 'Chave (2014) Pantropical: 0.0673*(rho*DBH^2*H)^0.976'
      : speciesMeta.equationType === 'palm_coconut'
        ? 'Goodman (2013) / Naveenkumar (2017) Palm Allometry'
        : 'ICAR-CPCRI Slender Palm Model: In(AGB) = -1.75 + 1.15*ln(H*DBH)') : 'None',
    equationReference: speciesMeta ? speciesMeta.reference : 'None',
    numberOfTrees: treeCount,
    treeCount,
    plantingYear: entry.plantingYear || null,
    estimatedAge: entry.estimatedAge || null,
    avgDBH: dbhCm,
    avgHeight: heightM,
    measurementDate: entry.measurementDate || new Date(),
    condition,
    conditionFactor,
    singleTreeAGB_kg: Math.round(singleTreeAGB * 100) / 100,
    totalSpeciesAGB_kg: Math.round(totalSpeciesAGB * 100) / 100,
    totalSpeciesBGB_kg: Math.round(totalSpeciesBGB * 100) / 100,
    totalBiomass_kg: Math.round(totalBiomass * 100) / 100,
    carbonStock_kg: Math.round(carbonStockKg * 100) / 100,
    co2e_kg: Math.round(co2eKg * 100) / 100,
    co2e_tonnes: Math.round((co2eKg / 1000) * 1000) / 1000,
    flagged: flaggedForReview,
    flagReason: flagReason || null
  };
};

/**
 * Calculates complete plot carbon baseline or assessment from list of tree species
 */
const calculatePlotCarbon = (treeEntries = []) => {
  let totalTrees = 0;
  let totalAGB_kg = 0;
  let totalBGB_kg = 0;
  let totalBiomass_kg = 0;
  let totalCarbonStock_kg = 0;
  let totalCO2e_kg = 0;
  let hasFlags = false;
  const flagReasons = [];

  const speciesBreakdown = treeEntries.map((entry) => {
    const calculated = calculateSpeciesEntry(entry);
    totalTrees += calculated.treeCount;
    totalAGB_kg += calculated.totalSpeciesAGB_kg;
    totalBGB_kg += calculated.totalSpeciesBGB_kg;
    totalBiomass_kg += calculated.totalBiomass_kg;
    totalCarbonStock_kg += calculated.carbonStock_kg;
    totalCO2e_kg += calculated.co2e_kg;

    if (calculated.flagged) {
      hasFlags = true;
      flagReasons.push(`${calculated.commonName}: ${calculated.flagReason}`);
    }

    return calculated;
  });

  const totalCO2e_tonnes = totalCO2e_kg / 1000;

  return {
    totalTrees,
    totalAGB_kg: Math.round(totalAGB_kg * 100) / 100,
    totalBGB_kg: Math.round(totalBGB_kg * 100) / 100,
    totalBiomass_kg: Math.round(totalBiomass_kg * 100) / 100,
    totalCarbonStock_kg: Math.round(totalCarbonStock_kg * 100) / 100,
    totalCarbonStock_tonnes: Math.round((totalCarbonStock_kg / 1000) * 1000) / 1000,
    totalCO2e_kg: Math.round(totalCO2e_kg * 100) / 100,
    totalCO2e_tonnes: Math.round(totalCO2e_tonnes * 1000) / 1000,
    carbonFractionUsed: CARBON_FRACTION,
    co2ConversionRatioUsed: '44/12 (3.6667)',
    speciesBreakdown,
    flaggedForReview: hasFlags,
    flagReason: flagReasons.join(' | ') || null,
    calculationEngineVersion: 'CarbonEngine v2.0-scientific (Chave 2014 & Goodman 2013 Palm)'
  };
};

/**
 * Calculates net sequestration, accounting for baseline, tree mortality,
 * buffer pool deduction, and prior credit issuances.
 */
const calculateNetSequestration = (baselineAssessment, currentMeasurementList, previouslyIssuedCredits = 0) => {
  const currentAssessment = calculatePlotCarbon(currentMeasurementList);

  const baselineCO2eKg = baselineAssessment.totalCO2e_kg || 0;
  const currentCO2eKg = currentAssessment.totalCO2e_kg || 0;

  // Gross incremental CO2e sequestered above the standing baseline
  const grossIncreaseKg = Math.max(0, currentCO2eKg - baselineCO2eKg);
  const grossIncreaseTonnes = grossIncreaseKg / 1000;

  // Risk buffer / Conservatism uncertainty deduction (10%)
  const bufferDeductionTonnes = grossIncreaseTonnes * (CONSERVATISM_BUFFER_PERCENT / 100);
  const netRiskAdjustedTonnes = Math.max(0, grossIncreaseTonnes - bufferDeductionTonnes);

  // Eligible newly earned credits after subtracting previously issued credits
  const eligibleNewCredits = Math.max(0, Math.floor(netRiskAdjustedTonnes - previouslyIssuedCredits));

  return {
    baselineCO2eKg,
    currentCO2eKg,
    grossIncreaseKg: Math.round(grossIncreaseKg * 100) / 100,
    grossIncreaseTonnes: Math.round(grossIncreaseTonnes * 1000) / 1000,
    conservatismBufferPercent: CONSERVATISM_BUFFER_PERCENT,
    bufferDeductionTonnes: Math.round(bufferDeductionTonnes * 1000) / 1000,
    netRiskAdjustedTonnes: Math.round(netRiskAdjustedTonnes * 1000) / 1000,
    previouslyIssuedCredits,
    eligibleNewCredits,
    currentAssessment
  };
};

module.exports = {
  TREE_SPECIES_DATABASE,
  CARBON_FRACTION,
  CO2_TO_C_RATIO,
  ROOT_TO_SHOOT_RATIO,
  CONSERVATISM_BUFFER_PERCENT,
  normalizeSpeciesKey,
  calculateSingleTreeAGB,
  calculateSpeciesEntry,
  calculatePlotCarbon,
  calculateNetSequestration
};
