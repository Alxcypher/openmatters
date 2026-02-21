export const LEGAL_SOURCES = [
  { id: "legislation-gov-uk", name: "legislation.gov.uk", region: "UK", status: "planned" },
  { id: "cornell-law", name: "law.cornell.edu", region: "US", status: "planned" },
  { id: "austlii", name: "austlii.edu.au", region: "AU", status: "planned" },
  { id: "eur-lex", name: "eur-lex.europa.eu", region: "EU", status: "planned" },
  { id: "canlii", name: "canlii.org", region: "CA", status: "planned" }
];

export function getSourcesByRegion(region) {
  return LEGAL_SOURCES.filter(s => s.region === region);
}

export function getAllSources() {
  return LEGAL_SOURCES;
}
