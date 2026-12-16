/**
 * Current version of each document a user must accept. Bumping a version makes
 * every user accept it again on their next visit.
 */
export const REQUIRED_CONSENTS = {
  privacy: "2026-12-16",
  terms: "2026-12-15",
  adult_declaration: "2026-12-15",
} as const;

export type ConsentDocument = keyof typeof REQUIRED_CONSENTS;
export interface ConsentVersion {
  document: ConsentDocument;
  version: string;
}

export function requiredConsents(): ConsentVersion[] {
  return Object.entries(REQUIRED_CONSENTS).map(([document, version]) => ({
    document: document as ConsentDocument,
    version,
  }));
}

export function missingConsents(accepted: ConsentVersion[]): ConsentVersion[] {
  return requiredConsents().filter(
    (required) =>
      !accepted.some((a) => a.document === required.document && a.version === required.version),
  );
}
