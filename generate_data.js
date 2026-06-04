const fs = require('fs');
const path = require('path');

// Years: 2021-2033
const years = [2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

// Geographies with their region grouping
const regions = {
  "North America": ["U.S.", "Canada"],
  "Europe": ["U.K.", "Germany", "Italy", "France", "Spain", "Russia", "Rest of Europe"],
  "Asia Pacific": ["China", "India", "Japan", "South Korea", "ASEAN", "Australia", "Rest of Asia Pacific"],
  "Latin America": ["Brazil", "Argentina", "Mexico", "Rest of Latin America"],
  "Middle East & Africa": ["GCC", "South Africa", "Rest of Middle East & Africa"]
};

// Flat segment types: segment name -> market share within type
const flatSegmentTypes = {
  "By Adjuvant Type": {
    "Aluminium & Calcium Based Adjuvants": 0.35,
    "Emulsion Adjuvants": 0.25,
    "Polymer-Based Adjuvants": 0.20,
    "Liposome-Based Adjuvants": 0.12,
    "Others (Saponin-Based Adjuvants, etc.)": 0.08
  },
  "By Mechanisms of Action": {
    "Vehicles": 0.55,
    "Immunostimulant": 0.45
  },
  "By Vaccine Type": {
    "Inactivated (Killed) Vaccines": 0.22,
    "Live Attenuated Vaccines": 0.18,
    "Recombinant Vaccines": 0.20,
    "DNA/mRNA Vaccines": 0.15,
    "Subunit Vaccines": 0.15,
    "Vector-Based Vaccines": 0.10
  },
  "By Route of Administration": {
    "Injectable": 0.75,
    "Oral": 0.15,
    "Intranasal": 0.10
  },
  "By Application": {
    "Viral Diseases": 0.35,
    "Bacterial Diseases": 0.30,
    "Parasitic Diseases": 0.20,
    "Fungal Diseases": 0.08,
    "Others (Zoonotic Diseases, etc.)": 0.07
  },
  "By End User": {
    "Veterinary Vaccine Manufacturers": 0.35,
    "Veterinary Hospitals & Clinics": 0.30,
    "Contract Research & Manufacturing Organizations": 0.20,
    "Others (Academic & Research Institutes, etc.)": 0.15
  }
};

// Hierarchical segment: parent -> children shares (within parent)
const hierarchicalSegmentTypes = {
  "By Animal Type": {
    "Livestock Animals": {
      share: 0.65,
      children: {
        "Poultry": 0.28,
        "Swine": 0.22,
        "Cattle": 0.25,
        "Sheep": 0.08,
        "Aquaculture": 0.10,
        "Others (Goats, etc.)": 0.07
      }
    },
    "Companion Animals": {
      share: 0.35,
      children: {
        "Dogs": 0.45,
        "Cats": 0.35,
        "Horses": 0.12,
        "Other (Rabbits, etc.)": 0.08
      }
    }
  }
};

// Regional base values (USD Million) for 2021 - veterinary adjuvants / vaccines market
const regionBaseValues = {
  "North America": 145,
  "Europe": 110,
  "Asia Pacific": 75,
  "Latin America": 28,
  "Middle East & Africa": 22
};

const countryShares = {
  "North America": { "U.S.": 0.82, "Canada": 0.18 },
  "Europe": { "U.K.": 0.18, "Germany": 0.22, "Italy": 0.12, "France": 0.16, "Spain": 0.10, "Russia": 0.08, "Rest of Europe": 0.14 },
  "Asia Pacific": { "China": 0.28, "India": 0.12, "Japan": 0.25, "South Korea": 0.12, "ASEAN": 0.10, "Australia": 0.07, "Rest of Asia Pacific": 0.06 },
  "Latin America": { "Brazil": 0.45, "Argentina": 0.15, "Mexico": 0.25, "Rest of Latin America": 0.15 },
  "Middle East & Africa": { "GCC": 0.45, "South Africa": 0.25, "Rest of Middle East & Africa": 0.30 }
};

const regionGrowthRates = {
  "North America": 0.102,
  "Europe": 0.095,
  "Asia Pacific": 0.128,
  "Latin America": 0.112,
  "Middle East & Africa": 0.108
};

const segmentGrowthMultipliers = {
  "By Adjuvant Type": {
    "Aluminium & Calcium Based Adjuvants": 0.95,
    "Emulsion Adjuvants": 1.08,
    "Polymer-Based Adjuvants": 1.12,
    "Liposome-Based Adjuvants": 1.15,
    "Others (Saponin-Based Adjuvants, etc.)": 1.18
  },
  "By Mechanisms of Action": {
    "Vehicles": 0.98,
    "Immunostimulant": 1.06
  },
  "By Vaccine Type": {
    "Inactivated (Killed) Vaccines": 0.96,
    "Live Attenuated Vaccines": 1.02,
    "Recombinant Vaccines": 1.10,
    "DNA/mRNA Vaccines": 1.22,
    "Subunit Vaccines": 1.08,
    "Vector-Based Vaccines": 1.14
  },
  "By Route of Administration": {
    "Injectable": 0.97,
    "Oral": 1.10,
    "Intranasal": 1.18
  },
  "By Animal Type": {
    "Livestock Animals": 1.05,
    "Poultry": 1.08,
    "Swine": 1.04,
    "Cattle": 1.02,
    "Sheep": 0.98,
    "Aquaculture": 1.15,
    "Others (Goats, etc.)": 1.06,
    "Companion Animals": 1.10,
    "Dogs": 1.12,
    "Cats": 1.14,
    "Horses": 1.05,
    "Other (Rabbits, etc.)": 1.08
  },
  "By Application": {
    "Viral Diseases": 1.05,
    "Bacterial Diseases": 1.02,
    "Parasitic Diseases": 1.08,
    "Fungal Diseases": 0.95,
    "Others (Zoonotic Diseases, etc.)": 1.12
  },
  "By End User": {
    "Veterinary Vaccine Manufacturers": 1.06,
    "Veterinary Hospitals & Clinics": 1.02,
    "Contract Research & Manufacturing Organizations": 1.10,
    "Others (Academic & Research Institutes, etc.)": 1.04
  }
};

const volumePerMillionUSD = 520;

let seed = 42;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

function addNoise(value, noiseLevel = 0.03) {
  return value * (1 + (seededRandom() - 0.5) * 2 * noiseLevel);
}

function roundTo1(val) {
  return Math.round(val * 10) / 10;
}

function roundToInt(val) {
  return Math.round(val);
}

function generateTimeSeries(baseValue, growthRate, roundFn) {
  const series = {};
  for (let i = 0; i < years.length; i++) {
    const year = years[i];
    const rawValue = baseValue * Math.pow(1 + growthRate, i);
    series[year] = roundFn(addNoise(rawValue));
  }
  return series;
}

function sumTimeSeries(seriesList) {
  const result = {};
  for (const year of years) {
    result[year] = seriesList.reduce((sum, s) => sum + (s[year] || 0), 0);
  }
  return result;
}

function getGrowthMultiplier(segType, segName) {
  const typeMultipliers = segmentGrowthMultipliers[segType];
  if (!typeMultipliers) return 1;
  return typeMultipliers[segName] ?? 1;
}

function buildFlatSegments(geoBase, geoGrowth, segType, segments, roundFn) {
  const result = {};
  for (const [segName, share] of Object.entries(segments)) {
    const segGrowth = geoGrowth * getGrowthMultiplier(segType, segName);
    const segBase = geoBase * share;
    result[segName] = generateTimeSeries(segBase, segGrowth, roundFn);
  }
  return result;
}

function buildHierarchicalSegments(geoBase, geoGrowth, segType, hierarchy, roundFn) {
  const result = {};
  for (const [parentName, parentDef] of Object.entries(hierarchy)) {
    const parentBase = geoBase * parentDef.share;
    const parentGrowth = geoGrowth * getGrowthMultiplier(segType, parentName);
    const parentNode = {};
    const childSeriesList = [];

    for (const [childName, childShare] of Object.entries(parentDef.children)) {
      const childBase = parentBase * childShare;
      const childGrowth = geoGrowth * getGrowthMultiplier(segType, childName);
      const childSeries = generateTimeSeries(childBase, childGrowth, roundFn);
      parentNode[childName] = childSeries;
      childSeriesList.push(childSeries);
    }

    const parentTotals = sumTimeSeries(childSeriesList);
    for (const year of years) {
      parentNode[year] = roundFn(parentTotals[year]);
    }
    result[parentName] = parentNode;
  }
  return result;
}

function buildGeoSegments(geoBase, geoGrowth, roundFn) {
  const segments = {};
  for (const [segType, segDefs] of Object.entries(flatSegmentTypes)) {
    segments[segType] = buildFlatSegments(geoBase, geoGrowth, segType, segDefs, roundFn);
  }
  for (const [segType, hierarchy] of Object.entries(hierarchicalSegmentTypes)) {
    segments[segType] = buildHierarchicalSegments(geoBase, geoGrowth, segType, hierarchy, roundFn);
  }
  return segments;
}

function generateData(isVolume) {
  const data = {};
  const roundFn = isVolume ? roundToInt : roundTo1;
  const multiplier = isVolume ? volumePerMillionUSD : 1;

  const regionDataCache = {};

  for (const [regionName, countries] of Object.entries(regions)) {
    const regionBase = regionBaseValues[regionName] * multiplier;
    const regionGrowth = regionGrowthRates[regionName];

    data[regionName] = buildGeoSegments(regionBase, regionGrowth, roundFn);

    data[regionName]["By Country"] = {};
    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.06;
      const countryBase = regionBase * cShare;
      const countryGrowth = regionGrowth * countryGrowthVariation;
      data[regionName]["By Country"][country] = generateTimeSeries(countryBase, countryGrowth, roundFn);
    }

    regionDataCache[regionName] = { base: regionBase, growth: regionGrowth, segments: data[regionName] };

    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryBase = regionBase * cShare;
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.04;
      const countryGrowth = regionGrowth * countryGrowthVariation;
      data[country] = buildGeoSegments(countryBase, countryGrowth, roundFn);
    }
  }

  // Global: aggregate regions for each segment
  const globalBase = Object.values(regionBaseValues).reduce((a, b) => a + b, 0) * multiplier;
  const globalGrowth = 0.105;
  data["Global"] = buildGeoSegments(globalBase, globalGrowth, roundFn);

  data["Global"]["By Region"] = {};
  for (const regionName of Object.keys(regions)) {
    const regionBase = regionBaseValues[regionName] * multiplier;
    const regionGrowth = regionGrowthRates[regionName];
    data["Global"]["By Region"][regionName] = generateTimeSeries(regionBase, regionGrowth, roundFn);
  }

  return data;
}

function buildSegmentationAnalysis() {
  const analysis = { Global: {} };

  for (const [segType, segments] of Object.entries(flatSegmentTypes)) {
    analysis.Global[segType] = {};
    for (const segName of Object.keys(segments)) {
      analysis.Global[segType][segName] = {};
    }
  }

  for (const [segType, hierarchy] of Object.entries(hierarchicalSegmentTypes)) {
    analysis.Global[segType] = {};
    for (const [parentName, parentDef] of Object.entries(hierarchy)) {
      analysis.Global[segType][parentName] = {};
      for (const childName of Object.keys(parentDef.children)) {
        analysis.Global[segType][parentName][childName] = {};
      }
    }
  }

  analysis.Global["By Region"] = {};
  for (const [region, countries] of Object.entries(regions)) {
    analysis.Global["By Region"][region] = {};
    for (const country of countries) {
      analysis.Global["By Region"][region][country] = {};
    }
  }

  return analysis;
}

seed = 42;
const valueData = generateData(false);
seed = 7777;
const volumeData = generateData(true);
const segmentationAnalysis = buildSegmentationAnalysis();

const outDir = path.join(__dirname, 'public', 'data');
fs.writeFileSync(path.join(outDir, 'value.json'), JSON.stringify(valueData, null, 2));
fs.writeFileSync(path.join(outDir, 'volume.json'), JSON.stringify(volumeData, null, 2));
fs.writeFileSync(path.join(outDir, 'segmentation_analysis.json'), JSON.stringify(segmentationAnalysis, null, 2));

console.log('Generated value.json, volume.json, and segmentation_analysis.json');
console.log('Geographies:', Object.keys(valueData).length);
console.log('Global segment types:', Object.keys(valueData.Global).join(', '));
console.log('Sample By Adjuvant Type (Global 2021):', valueData.Global['By Adjuvant Type']['Aluminium & Calcium Based Adjuvants']['2021']);
console.log('Sample By Animal Type hierarchy:', Object.keys(valueData.Global['By Animal Type']['Livestock Animals']).filter(k => !/^\d{4}$/.test(k)));
