import type { DecomposedQuery, RoutedDomains, UserQuery } from "../../../shared/src/types.js";

const QUESTION_WORDS = new Set([
  "what",
  "when",
  "where",
  "which",
  "who",
  "whom",
  "whose",
  "why",
  "how",
  "does",
  "mean",
  "means",
]);

const FILLER_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "into",
  "onto",
  "about",
  "between",
  "through",
  "have",
  "has",
  "had",
  "will",
  "would",
  "could",
  "should",
  "there",
  "their",
  "them",
  "they",
  "your",
]);

const DOMAIN_RULES: Array<{ domain: string; cues: string[] }> = [
  {
    domain: "international-trade",
    cues: [
      "trade",
      "quotation",
      "contract",
      "shipment",
      "compliance",
      "incoterm",
      "invoice",
      "customer",
      "supplier",
      "payment",
      "logistics",
      "market",
      "tariff",
      "export",
      "import",
    ],
  },
  {
    domain: "product-strategy",
    cues: [
      "product",
      "workflow",
      "workspace",
      "mvp",
      "navigation",
      "ui",
      "feature",
      "roadmap",
      "strategy",
    ],
  },
  {
    domain: "machine-learning",
    cues: [
      "transformer",
      "attention",
      "machine",
      "learning",
      "neural",
      "network",
      "llm",
      "nlp",
      "model",
      "token",
    ],
  },
];

export class KagQueryAdapter {
  decompose(query: UserQuery): DecomposedQuery {
    const text = query.text.trim();
    const concepts = this.extractConceptVariables(text);
    const constraints = this.extractConstraints(text);
    const outputGoals = ["answer", "evidence_chain", "traceable_sources"];

    return {
      mainQuestion: text,
      conceptVariables: concepts,
      constraints,
      outputGoals,
      subQueries: [
        text,
        ...concepts.slice(0, 3).map(value => `Explain ${value}`),
      ],
    };
  }

  route(decomposed: DecomposedQuery): RoutedDomains {
    const matchedDomains = DOMAIN_RULES
      .map(rule => ({
        domain: rule.domain,
        score: rule.cues.reduce(
          (count, cue) => count + (decomposed.conceptVariables.includes(cue) ? 1 : 0),
          0,
        ),
      }))
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(item => item.domain);

    const mainDomains = matchedDomains.slice(0, 1);
    const relatedDomains = matchedDomains.slice(1, 3);
    const excludedDomains = decomposed.constraints.length > 0 ? ["off-boundary"] : [];
    return { mainDomains, relatedDomains, excludedDomains };
  }

  private extractConceptVariables(text: string): string[] {
    return Array.from(
      new Set(
        text
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter(token =>
            token.length > 2 &&
            !QUESTION_WORDS.has(token) &&
            !FILLER_WORDS.has(token),
          ),
      ),
    ).slice(0, 10);
  }

  private extractConstraints(text: string): string[] {
    const lowered = text.toLowerCase();
    const constraints: string[] = [];
    if (lowered.includes("only")) constraints.push("use bounded evidence only");
    if (lowered.includes("without")) constraints.push("exclude forbidden dependency");
    if (lowered.includes("not")) constraints.push("respect negated branch");
    if (lowered.includes("do not use internet") || lowered.includes("wiki only")) {
      constraints.push("knowledge boundary limited to wiki");
    }
    return constraints;
  }
}
