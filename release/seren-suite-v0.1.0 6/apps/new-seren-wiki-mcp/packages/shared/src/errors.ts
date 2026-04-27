export class StructuredWikiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StructuredWikiError";
  }
}

export class ConfigurationError extends StructuredWikiError {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}
