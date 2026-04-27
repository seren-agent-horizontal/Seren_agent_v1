// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
// Content for the seren-api bundled skill.
// Each .md file is inlined as a string at build time via Bun's text loader.

import { buildVendorModelId } from '../../utils/model/vendorStrings.js'
import csharpSerenApi from './seren-api/csharp/seren-api.md'
import curlExamples from './seren-api/curl/examples.md'
import goSerenApi from './seren-api/go/seren-api.md'
import javaSerenApi from './seren-api/java/seren-api.md'
import phpSerenApi from './seren-api/php/seren-api.md'
import pythonAgentSdkPatterns from './seren-api/python/agent-sdk/patterns.md'
import pythonAgentSdkReadme from './seren-api/python/agent-sdk/README.md'
import pythonSerenApiBatches from './seren-api/python/seren-api/batches.md'
import pythonSerenApiFilesApi from './seren-api/python/seren-api/files-api.md'
import pythonSerenApiReadme from './seren-api/python/seren-api/README.md'
import pythonSerenApiStreaming from './seren-api/python/seren-api/streaming.md'
import pythonSerenApiToolUse from './seren-api/python/seren-api/tool-use.md'
import rubySerenApi from './seren-api/ruby/seren-api.md'
import skillPrompt from './seren-api/SKILL.md'
import sharedErrorCodes from './seren-api/shared/error-codes.md'
import sharedLiveSources from './seren-api/shared/live-sources.md'
import sharedModels from './seren-api/shared/models.md'
import sharedPromptCaching from './seren-api/shared/prompt-caching.md'
import sharedToolUseConcepts from './seren-api/shared/tool-use-concepts.md'
import typescriptAgentSdkPatterns from './seren-api/typescript/agent-sdk/patterns.md'
import typescriptAgentSdkReadme from './seren-api/typescript/agent-sdk/README.md'
import typescriptSerenApiBatches from './seren-api/typescript/seren-api/batches.md'
import typescriptSerenApiFilesApi from './seren-api/typescript/seren-api/files-api.md'
import typescriptSerenApiReadme from './seren-api/typescript/seren-api/README.md'
import typescriptSerenApiStreaming from './seren-api/typescript/seren-api/streaming.md'
import typescriptSerenApiToolUse from './seren-api/typescript/seren-api/tool-use.md'

// @[MODEL LAUNCH]: Update the model IDs/names below. These are substituted into {{VAR}}
// placeholders in the .md files at runtime before the skill prompt is sent.
// After updating these constants, manually update the two files that still hardcode models:
//   - seren-api/SKILL.md (Current Models pricing table)
//   - seren-api/shared/models.md (full model catalog with legacy versions and alias mappings)
export const SKILL_MODEL_VARS = {
  OPUS_ID: buildVendorModelId('opus-4-6'),
  OPUS_NAME: 'Seren Opus 4.6',
  SONNET_ID: buildVendorModelId('sonnet-4-6'),
  SONNET_NAME: 'Seren Sonnet 4.6',
  HAIKU_ID: buildVendorModelId('haiku-4-5'),
  HAIKU_NAME: 'Seren Haiku 4.5',
  // Previous Sonnet ID — used in "do not append date suffixes" example in SKILL.md.
  PREV_SONNET_ID: buildVendorModelId('sonnet-4-5'),
} satisfies Record<string, string>

export const SKILL_PROMPT: string = skillPrompt

export const SKILL_FILES: Record<string, string> = {
  'csharp/seren-api.md': csharpSerenApi,
  'curl/examples.md': curlExamples,
  'go/seren-api.md': goSerenApi,
  'java/seren-api.md': javaSerenApi,
  'php/seren-api.md': phpSerenApi,
  'python/agent-sdk/README.md': pythonAgentSdkReadme,
  'python/agent-sdk/patterns.md': pythonAgentSdkPatterns,
  'python/seren-api/README.md': pythonSerenApiReadme,
  'python/seren-api/batches.md': pythonSerenApiBatches,
  'python/seren-api/files-api.md': pythonSerenApiFilesApi,
  'python/seren-api/streaming.md': pythonSerenApiStreaming,
  'python/seren-api/tool-use.md': pythonSerenApiToolUse,
  'ruby/seren-api.md': rubySerenApi,
  'shared/error-codes.md': sharedErrorCodes,
  'shared/live-sources.md': sharedLiveSources,
  'shared/models.md': sharedModels,
  'shared/prompt-caching.md': sharedPromptCaching,
  'shared/tool-use-concepts.md': sharedToolUseConcepts,
  'typescript/agent-sdk/README.md': typescriptAgentSdkReadme,
  'typescript/agent-sdk/patterns.md': typescriptAgentSdkPatterns,
  'typescript/seren-api/README.md': typescriptSerenApiReadme,
  'typescript/seren-api/batches.md': typescriptSerenApiBatches,
  'typescript/seren-api/files-api.md': typescriptSerenApiFilesApi,
  'typescript/seren-api/streaming.md': typescriptSerenApiStreaming,
  'typescript/seren-api/tool-use.md': typescriptSerenApiToolUse,
}
