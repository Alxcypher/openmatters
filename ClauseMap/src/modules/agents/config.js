export const AGENT_CONFIG = {
  confidentialityLevel: "strict",
  dataIsolation: true,
  contractTextNeverSent: true,
  allowedDataForAgents: ["clause categories", "clause titles", "date ranges"],
  blockedData: ["clause full text", "party names", "financial terms", "personal data"]
};
