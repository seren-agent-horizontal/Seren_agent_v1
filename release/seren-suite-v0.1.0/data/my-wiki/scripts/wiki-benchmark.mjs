export const wikiBenchmarkQuestions = [
  {
    id: "q01_reframe_product",
    category: "strategy",
    question: "How should the product be reframed for international trade users, and what workflows should the UI revolve around?",
    referenceAnswer:
      "The product should stop presenting itself as a generic agent console and become an international trade workspace built on top of the wiki. The user-facing structure should revolve around customer, quotation, order, document, market, compliance, and risk workflows, while the agent and wiki remain the operational substrate underneath.",
    keyPoints: [
      "stop presenting as a generic agent console",
      "become an international trade workspace",
      "focus on customer, quotation, order, document, market, compliance, and risk workflows",
      "agent and wiki remain the substrate underneath"
    ]
  },
  {
    id: "q02_theme_and_purpose",
    category: "overview",
    question: "What theme and purpose does the overview page define for this wiki?",
    referenceAnswer:
      "The wiki theme is international trade operating systems, knowledge workflows, and document-heavy business support. Its purpose is to define how the repository should evolve from a generic LLM wiki control plane into a product that supports the daily workflows of international trade teams.",
    keyPoints: [
      "theme is international trade operating systems, knowledge workflows, and document-heavy business support",
      "purpose is to evolve from a generic LLM wiki control plane",
      "support daily workflows of international trade teams"
    ]
  },
  {
    id: "q03_in_scope_workflows",
    category: "overview",
    question: "What workflows are explicitly in scope for the current international-trade direction?",
    referenceAnswer:
      "The in-scope workflows are customer and inquiry handling, product and quotation support, contract and trade-term review, order execution and shipment coordination, trade document consistency checks, payment/settlement and risk review, market/country/compliance knowledge, and internal SOP capture and reuse.",
    keyPoints: [
      "customer and inquiry handling",
      "product and quotation support",
      "contract and trade-term review",
      "order execution and shipment coordination",
      "trade document consistency checks",
      "payment settlement and risk review",
      "market country and compliance knowledge",
      "internal SOP capture and reuse"
    ]
  },
  {
    id: "q04_out_of_scope",
    category: "overview",
    question: "What is explicitly out of scope in the first product phase?",
    referenceAnswer:
      "The first phase is explicitly not meant to build a general-purpose chatbot detached from the wiki, replace ERP/CRM/customs systems, or make fully automated sensitive trade decisions without human review.",
    keyPoints: [
      "not a general-purpose chatbot detached from the wiki",
      "not replacing ERP CRM or customs systems in the first product phase",
      "not fully automated decision-making without human review on sensitive trade matters"
    ]
  },
  {
    id: "q05_current_hypotheses",
    category: "overview",
    question: "What are the current hypotheses about where early product value will come from and how users should see the system?",
    referenceAnswer:
      "The overview says a durable wiki layer is more useful than answer-only chat because trade policies, counterparties, and document rules are revisited repeatedly. It also says the highest early value should come from inquiry handling, quotation support, document checks, and risk surfacing, and that business users should see customer, order, document, and risk workflows rather than agent, queue, and lint concepts.",
    keyPoints: [
      "durable wiki layer more useful than answer-only chat",
      "trade policies counterparties and document rules are revisited repeatedly",
      "highest early value comes from inquiry handling quotation support document checks and risk surfacing",
      "business users should see customer order document and risk workflows rather than agent queue and lint concepts"
    ]
  },
  {
    id: "q06_material_types",
    category: "overview",
    question: "What kinds of materials does the wiki say it prefers to ingest?",
    referenceAnswer:
      "The preferred materials are customer emails and inquiry threads; contracts, pro forma invoices, invoices, packing lists, and bills of lading; market and policy reports; internal playbooks and SOPs; and country, tariff, certification, and compliance notes.",
    keyPoints: [
      "customer emails and inquiry threads",
      "contracts PIs invoices packing lists and bills of lading",
      "market and policy reports",
      "internal playbooks and SOPs",
      "country tariff certification and compliance notes"
    ]
  },
  {
    id: "q07_envisioned_deliverables",
    category: "overview",
    question: "What deliverables does the overview envision for the international-trade workspace?",
    referenceAnswer:
      "The envisioned deliverables are a business-facing international trade workspace, reusable customer/product/order/regulation pages, risk reviews and document-check outputs saved as syntheses, and a navigable knowledge network across trade entities, documents, and operational concepts.",
    keyPoints: [
      "business-facing international trade workspace",
      "reusable customer product order and regulation pages",
      "risk reviews and document-check outputs saved as syntheses",
      "navigable knowledge network across trade entities documents and operational concepts"
    ]
  },
  {
    id: "q08_unresolved_mvp_and_data_model",
    category: "open_questions",
    question: "What are the main unresolved MVP and data-model questions in the wiki right now?",
    referenceAnswer:
      "The critical MVP question is whether the first narrow MVP should be inquiry-and-quotation support or document consistency checking. The main data-model question is when to introduce a structured data layer for customers, orders, documents, and tasks instead of relying only on Markdown pages. Related tracking questions ask which trade document types should get dedicated page classes first and which minimum concept pages should be created before raw trade materials are ingested.",
    keyPoints: [
      "MVP choice is inquiry and quotation support versus document consistency checking",
      "when to introduce a structured data layer for customers orders documents and tasks",
      "which trade document types should get dedicated page classes first",
      "which minimum concept pages should be created before raw trade materials are ingested"
    ]
  },
  {
    id: "q09_provisional_strategy",
    category: "strategy",
    question: "Why does the wiki say the current international-trade strategy is still provisional?",
    referenceAnswer:
      "The strategy is provisional because the repository still lacks raw trade materials and has zero source summaries, so the current model is strategic rather than evidence-backed from ingested operational sources. It therefore has not yet been validated against real source files or actual usage.",
    keyPoints: [
      "still lacks raw trade materials",
      "zero source summaries",
      "strategy is strategic rather than evidence-backed from ingested operational sources",
      "not yet validated against real source files or actual usage"
    ]
  },
  {
    id: "q10_lint_key_findings",
    category: "lint",
    question: "What are the highest-priority findings from the full wiki lint report?",
    referenceAnswer:
      "The highest-priority lint findings are that several pages are future-dated relative to the lint pass date, the transformer synthesis is stale and off-theme relative to the international-trade scope, and repeated trade ideas like document consistency checking, inquiry/quotation support, and risk surfacing remain unpromoted into dedicated concept pages. The report also notes that strategy pages should stay provisional until real trade materials are ingested.",
    keyPoints: [
      "future-dated metadata creates temporal inconsistency",
      "transformer synthesis is stale or off-theme",
      "document consistency checking inquiry and quotation support and risk surfacing remain unpromoted",
      "strategy pages should stay provisional until real trade materials are ingested"
    ]
  },
  {
    id: "q11_concept_promotion_candidates",
    category: "lint",
    question: "Which concept pages does the lint report most clearly suggest should be created first?",
    referenceAnswer:
      "The lint report most clearly points to trade document consistency checking, inquiry and quotation support, and risk surfacing as the first concept pages to create, because those ideas are repeated across overview, open questions, and strategy pages without dedicated concept definitions.",
    keyPoints: [
      "trade document consistency checking",
      "inquiry and quotation support",
      "risk surfacing",
      "these are repeated across overview open questions and strategy pages without dedicated concept pages"
    ]
  },
  {
    id: "q12_transformer_page_status",
    category: "lint",
    question: "What is the current status of the transformer synthesis according to the lint report and open questions?",
    referenceAnswer:
      "The transformer synthesis is currently treated as off-theme relative to the explicitly international-trade scope and unsupported by any ingested raw source. The open questions page asks whether such off-theme FAQ content should remain in the wiki, and the lint report recommends deciding whether to retain, supersede, or relocate it and then updating it so its evidence matches the current wiki state.",
    keyPoints: [
      "transformer synthesis is off-theme relative to the international trade scope",
      "unsupported by any ingested raw source",
      "open questions asks whether such off-theme FAQ content should remain",
      "lint recommends deciding whether to retain supersede or relocate it and update its evidence"
    ]
  }
];

export function benchmarkQuestionById(id) {
  return wikiBenchmarkQuestions.find((item) => item.id === id) ?? null;
}
