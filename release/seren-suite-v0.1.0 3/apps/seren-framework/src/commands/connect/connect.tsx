// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import { COMMON_HELP_ARGS, COMMON_INFO_ARGS } from '../../constants/xml.js'
import type { LocalJSXCommandCall } from '../../types/command.js'

export const call: LocalJSXCommandCall = async (onDone, context, args) => {
  const normalizedArgs = (args?.trim() ?? '').toLowerCase()
  const modelConnectModule = await import('../model-connect/model-connect.js')

  if (
    !normalizedArgs ||
    COMMON_HELP_ARGS.includes(normalizedArgs) ||
    COMMON_INFO_ARGS.includes(normalizedArgs)
  ) {
    return modelConnectModule.call(onDone, context, '')
  }

  if (
    normalizedArgs === 'embedding' ||
    normalizedArgs === 'embedding api' ||
    normalizedArgs === 'embedding-api' ||
    normalizedArgs === 'embeddings'
  ) {
    return modelConnectModule.call(onDone, context, 'embedding api')
  }

  if (
    normalizedArgs === 'model' ||
    normalizedArgs === 'model-api' ||
    normalizedArgs === 'llm'
  ) {
    return modelConnectModule.call(onDone, context, '')
  }

  return modelConnectModule.call(onDone, context, normalizedArgs)
}
