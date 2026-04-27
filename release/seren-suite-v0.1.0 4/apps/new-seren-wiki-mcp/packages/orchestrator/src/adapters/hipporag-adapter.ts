import type { CandidateNodeMapping } from "../../../shared/src/types.js";

export class HippoRagExpansionAdapter {
  constructor(private readonly expansionLimit: number) {}

  async expand(mappings: CandidateNodeMapping[]): Promise<CandidateNodeMapping[]> {
    return mappings.map(mapping => ({
      ...mapping,
      conceptIds: Array.from(
        new Set([
          ...mapping.conceptIds,
          ...mapping.chunk.keywords.slice(0, this.expansionLimit),
          ...mapping.entityIds.map(value => value.toLowerCase()),
        ]),
      ),
    }));
  }
}
