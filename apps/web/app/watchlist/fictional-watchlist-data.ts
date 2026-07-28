export type FictionalWatchlistBuilding = {
  address: string;
  averageOpenFindings: number;
  id: string;
  immediatelySeriousFindings: number;
  landlordId: string;
  mapPosition: {
    x: number;
    y: number;
  };
  neighborhood: string;
  seriousFindings: number;
  units: number;
};

export type FictionalWatchlistLandlord = {
  averageOpenFindings: number;
  buildings: FictionalWatchlistBuilding[];
  id: string;
  name: string;
  neighborhoods: string[];
  qualifyingBuildings: number;
  rank: number;
  representedUnits: number;
  sourceLabel: string;
  trend: readonly number[];
};

export type FictionalWatchlistBuildingWithLandlord =
  FictionalWatchlistBuilding & {
    landlord: FictionalWatchlistLandlord | null;
  };

export type FictionalWatchlistNeighborhood = {
  averageOpenFindings: number;
  buildings: FictionalWatchlistBuildingWithLandlord[];
  description: string;
  id: string;
  landlords: FictionalWatchlistLandlord[];
  name: string;
  representedUnits: number;
};

const buildings: FictionalWatchlistBuilding[] = [
  {
    address: "100 Demo Way",
    averageOpenFindings: 32.4,
    id: "demo-way-100",
    immediatelySeriousFindings: 18,
    landlordId: "telegraph-demo-holdings",
    mapPosition: { x: 56, y: 61 },
    neighborhood: "Southside",
    seriousFindings: 27,
    units: 18
  },
  {
    address: "2200 Sample Street",
    averageOpenFindings: 28.8,
    id: "sample-street-2200",
    immediatelySeriousFindings: 14,
    landlordId: "telegraph-demo-holdings",
    mapPosition: { x: 46, y: 42 },
    neighborhood: "Downtown",
    seriousFindings: 24,
    units: 16
  },
  {
    address: "55 Fictional Court",
    averageOpenFindings: 25.1,
    id: "fictional-court-55",
    immediatelySeriousFindings: 12,
    landlordId: "telegraph-demo-holdings",
    mapPosition: { x: 62, y: 67 },
    neighborhood: "Southside",
    seriousFindings: 19,
    units: 14
  },
  {
    address: "18 Placeholder Place",
    averageOpenFindings: 22.7,
    id: "placeholder-place-18",
    immediatelySeriousFindings: 9,
    landlordId: "telegraph-demo-holdings",
    mapPosition: { x: 40, y: 47 },
    neighborhood: "Downtown",
    seriousFindings: 17,
    units: 20
  },
  {
    address: "400 Example Avenue",
    averageOpenFindings: 17.4,
    id: "example-avenue-400",
    immediatelySeriousFindings: 7,
    landlordId: "telegraph-demo-holdings",
    mapPosition: { x: 52, y: 70 },
    neighborhood: "Southside",
    seriousFindings: 12,
    units: 15
  },
  {
    address: "12 Test Garden",
    averageOpenFindings: 27.5,
    id: "test-garden-12",
    immediatelySeriousFindings: 11,
    landlordId: "campanile-sample-properties",
    mapPosition: { x: 62, y: 27 },
    neighborhood: "Northside",
    seriousFindings: 21,
    units: 20
  },
  {
    address: "88 Prototype Road",
    averageOpenFindings: 24.6,
    id: "prototype-road-88",
    immediatelySeriousFindings: 10,
    landlordId: "campanile-sample-properties",
    mapPosition: { x: 67, y: 77 },
    neighborhood: "Elmwood",
    seriousFindings: 18,
    units: 18
  },
  {
    address: "2400 Demo Lane",
    averageOpenFindings: 21.2,
    id: "demo-lane-2400",
    immediatelySeriousFindings: 8,
    landlordId: "campanile-sample-properties",
    mapPosition: { x: 70, y: 33 },
    neighborhood: "Northside",
    seriousFindings: 16,
    units: 22
  },
  {
    address: "7 Example Crescent",
    averageOpenFindings: 19.8,
    id: "example-crescent-7",
    immediatelySeriousFindings: 7,
    landlordId: "campanile-sample-properties",
    mapPosition: { x: 74, y: 82 },
    neighborhood: "Elmwood",
    seriousFindings: 14,
    units: 12
  },
  {
    address: "303 Sample Circle",
    averageOpenFindings: 24.9,
    id: "sample-circle-303",
    immediatelySeriousFindings: 10,
    landlordId: "north-shattuck-fictional-homes",
    mapPosition: { x: 49, y: 21 },
    neighborhood: "North Berkeley",
    seriousFindings: 18,
    units: 16
  },
  {
    address: "90 Mockup Mews",
    averageOpenFindings: 21.3,
    id: "mockup-mews-90",
    immediatelySeriousFindings: 8,
    landlordId: "north-shattuck-fictional-homes",
    mapPosition: { x: 43, y: 27 },
    neighborhood: "North Berkeley",
    seriousFindings: 15,
    units: 14
  },
  {
    address: "1600 Test Terrace",
    averageOpenFindings: 18.5,
    id: "test-terrace-1600",
    immediatelySeriousFindings: 6,
    landlordId: "north-shattuck-fictional-homes",
    mapPosition: { x: 22, y: 36 },
    neighborhood: "West Berkeley",
    seriousFindings: 13,
    units: 18
  },
  {
    address: "44 Fictional Row",
    averageOpenFindings: 22.8,
    id: "fictional-row-44",
    immediatelySeriousFindings: 9,
    landlordId: "ohlone-test-residential",
    mapPosition: { x: 18, y: 49 },
    neighborhood: "West Berkeley",
    seriousFindings: 16,
    units: 14
  },
  {
    address: "725 Demo Boulevard",
    averageOpenFindings: 19.2,
    id: "demo-boulevard-725",
    immediatelySeriousFindings: 7,
    landlordId: "ohlone-test-residential",
    mapPosition: { x: 34, y: 50 },
    neighborhood: "Central Berkeley",
    seriousFindings: 14,
    units: 20
  },
  {
    address: "11 Sample Steps",
    averageOpenFindings: 17.3,
    id: "sample-steps-11",
    immediatelySeriousFindings: 6,
    landlordId: "ohlone-test-residential",
    mapPosition: { x: 31, y: 58 },
    neighborhood: "Central Berkeley",
    seriousFindings: 12,
    units: 13
  },
  {
    address: "500 Placeholder Path",
    averageOpenFindings: 19.1,
    id: "placeholder-path-500",
    immediatelySeriousFindings: 7,
    landlordId: "strawberry-creek-demo",
    mapPosition: { x: 34, y: 72 },
    neighborhood: "South Berkeley",
    seriousFindings: 13,
    units: 17
  },
  {
    address: "66 Prototype Plaza",
    averageOpenFindings: 17.6,
    id: "prototype-plaza-66",
    immediatelySeriousFindings: 6,
    landlordId: "strawberry-creek-demo",
    mapPosition: { x: 41, y: 78 },
    neighborhood: "South Berkeley",
    seriousFindings: 12,
    units: 15
  },
  {
    address: "9 Invented Alley",
    averageOpenFindings: 14.2,
    id: "invented-alley-9",
    immediatelySeriousFindings: 4,
    landlordId: "strawberry-creek-demo",
    mapPosition: { x: 28, y: 82 },
    neighborhood: "South Berkeley",
    seriousFindings: 9,
    units: 11
  },
  {
    address: "2750 Example Esplanade",
    averageOpenFindings: 17.9,
    id: "example-esplanade-2750",
    immediatelySeriousFindings: 6,
    landlordId: "ashby-fictional-partners",
    mapPosition: { x: 48, y: 86 },
    neighborhood: "South Berkeley",
    seriousFindings: 12,
    units: 16
  },
  {
    address: "31 Demo Drive",
    averageOpenFindings: 14.7,
    id: "demo-drive-31",
    immediatelySeriousFindings: 5,
    landlordId: "ashby-fictional-partners",
    mapPosition: { x: 79, y: 89 },
    neighborhood: "Claremont",
    seriousFindings: 10,
    units: 12
  }
];

const landlordDefinitions = [
  {
    id: "telegraph-demo-holdings",
    name: "Telegraph Demo Holdings",
    sourceLabel: "Invented source-reported owner label",
    trend: [94, 98, 101, 107, 112, 118, 121, 126, 130, 133, 129, 126.4]
  },
  {
    id: "campanile-sample-properties",
    name: "Campanile Sample Properties",
    sourceLabel: "Invented source-reported business label",
    trend: [72, 76, 78, 80, 84, 89, 91, 94, 96, 95, 93, 93.1]
  },
  {
    id: "north-shattuck-fictional-homes",
    name: "North Shattuck Fictional Homes",
    sourceLabel: "Invented source-reported owner label",
    trend: [55, 57, 59, 61, 64, 65, 66, 67, 68, 67, 66, 64.7]
  },
  {
    id: "ohlone-test-residential",
    name: "Ohlone Test Residential",
    sourceLabel: "Invented source-reported business label",
    trend: [49, 52, 54, 56, 58, 60, 61, 62, 61, 60, 59, 59.3]
  },
  {
    id: "strawberry-creek-demo",
    name: "Strawberry Creek Demo LLC",
    sourceLabel: "Invented source-reported owner label",
    trend: [42, 44, 46, 48, 49, 50, 51, 52, 53, 52, 51, 50.9]
  },
  {
    id: "ashby-fictional-partners",
    name: "Ashby Fictional Partners",
    sourceLabel: "Invented source-reported business label",
    trend: [31, 33, 35, 36, 38, 39, 40, 41, 40, 39, 38, 37.4]
  }
] as const;

export const fictionalWatchlistLandlords: FictionalWatchlistLandlord[] =
  landlordDefinitions.map((definition, index) => {
    const landlordBuildings = buildings.filter(
      (building) => building.landlordId === definition.id
    );
    return {
      ...definition,
      averageOpenFindings: definition.trend.at(-1) ?? 0,
      buildings: landlordBuildings,
      neighborhoods: [
        ...new Set(landlordBuildings.map((building) => building.neighborhood))
      ].sort(),
      qualifyingBuildings: landlordBuildings.length,
      rank: index + 1,
      representedUnits: landlordBuildings.reduce(
        (total, building) => total + building.units,
        0
      )
    };
  });

export const fictionalWatchlistBuildings = buildings
  .map((building) => ({
    ...building,
    landlord:
      fictionalWatchlistLandlords.find(
        (landlord) => landlord.id === building.landlordId
      ) ?? null
  }))
  .sort(
    (left, right) => right.averageOpenFindings - left.averageOpenFindings
  ) satisfies FictionalWatchlistBuildingWithLandlord[];

const neighborhoodDefinitions = [
  {
    description:
      "An invented cluster used to test how a dense, student-adjacent area could be summarized without implying real block-level conditions.",
    id: "southside",
    name: "Southside"
  },
  {
    description:
      "A demonstration of how a central, mixed-building area could connect neighborhood totals to individual evidence pages.",
    id: "downtown",
    name: "Downtown"
  },
  {
    description:
      "A fictional northern cluster that tests cross-portfolio comparisons and building-level drill-down.",
    id: "northside",
    name: "Northside"
  },
  {
    description:
      "An invented southeast cluster used to test a smaller neighborhood result and its accessible map alternative.",
    id: "elmwood",
    name: "Elmwood"
  },
  {
    description:
      "A fictional neighborhood grouping used to show how several buildings from one portfolio would be summarized.",
    id: "north-berkeley",
    name: "North Berkeley"
  },
  {
    description:
      "A demonstration cluster near the schematic's western edge, with no relationship to real parcels or addresses.",
    id: "west-berkeley",
    name: "West Berkeley"
  },
  {
    description:
      "An invented central grouping that exercises neighborhood navigation across multiple fictional buildings.",
    id: "central-berkeley",
    name: "Central Berkeley"
  },
  {
    description:
      "A fictional southern cluster used to test a neighborhood containing buildings from more than one invented portfolio.",
    id: "south-berkeley",
    name: "South Berkeley"
  },
  {
    description:
      "A single-building fictional area that demonstrates how the product handles a small neighborhood result.",
    id: "claremont",
    name: "Claremont"
  }
] as const;

export const fictionalWatchlistNeighborhoods: FictionalWatchlistNeighborhood[] =
  neighborhoodDefinitions.map((definition) => {
    const neighborhoodBuildings = fictionalWatchlistBuildings.filter(
      (building) => building.neighborhood === definition.name
    );
    const landlordIds = new Set(
      neighborhoodBuildings.map((building) => building.landlordId)
    );
    const neighborhoodLandlords = fictionalWatchlistLandlords.filter(
      (landlord) => landlordIds.has(landlord.id)
    );

    return {
      ...definition,
      averageOpenFindings: Number(
        (
          neighborhoodBuildings.reduce(
            (total, building) => total + building.averageOpenFindings,
            0
          ) / neighborhoodBuildings.length
        ).toFixed(1)
      ),
      buildings: neighborhoodBuildings,
      landlords: neighborhoodLandlords,
      representedUnits: neighborhoodBuildings.reduce(
        (total, building) => total + building.units,
        0
      )
    };
  });

export const fictionalWatchlistOverview = {
  averageOpenFindings: Number(
    (
      fictionalWatchlistLandlords.reduce(
        (total, landlord) => total + landlord.averageOpenFindings,
        0
      ) / fictionalWatchlistLandlords.length
    ).toFixed(1)
  ),
  buildings: fictionalWatchlistBuildings.length,
  edition: "Fictional 2026 preview",
  landlords: fictionalWatchlistLandlords.length,
  measurementPeriod: "January–December 2025 · invented observations",
  units: fictionalWatchlistBuildings.reduce(
    (total, building) => total + building.units,
    0
  )
} as const;

export function getFictionalWatchlistLandlord(id: string) {
  return fictionalWatchlistLandlords.find((landlord) => landlord.id === id);
}

export function getFictionalWatchlistNeighborhood(id: string) {
  return fictionalWatchlistNeighborhoods.find(
    (neighborhood) => neighborhood.id === id
  );
}
