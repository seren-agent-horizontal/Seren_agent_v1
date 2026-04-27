import type { CandidateNodeMapping, EvidencePath } from "../../../shared/src/types.js";
import type { GraphTraversalStore } from "../../../storage/src/contracts.js";

export class PathRagEvidenceAdapter {
  constructor(private readonly graphStore: GraphTraversalStore) {}

  async validateCandidatePaths(
    mappings: CandidateNodeMapping[],
  ): Promise<EvidencePath[]> {
    return this.graphStore.findEvidencePaths(mappings);
  }
}
