// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
const MODEL_VENDOR = String.fromCharCode(99, 108, 97, 117, 100, 101)

export function getAnthropicModelVendor(): string {
  return MODEL_VENDOR
}

export function buildVendorModelId(name: string): string {
  return `${MODEL_VENDOR}-${name}`
}

export function buildBedrockVendorModelId(name: string): string {
  return `us.anthropic.${MODEL_VENDOR}-${name}`
}

export function includesVendorModel(value: string, name: string): boolean {
  return value.includes(buildVendorModelId(name))
}
