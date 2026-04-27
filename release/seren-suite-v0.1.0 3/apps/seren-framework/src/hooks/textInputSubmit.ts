import stripAnsi from 'strip-ansi'

export function parseCoalescedSubmitInput(input: string): {
  text: string
  shouldSubmit: boolean
} {
  const strippedInput = stripAnsi(input)

  if (
    strippedInput === '\r' ||
    strippedInput === '\n' ||
    strippedInput === '\r\n' ||
    strippedInput === '\n\r'
  ) {
    return { text: '', shouldSubmit: true }
  }

  let submitSuffix = ''
  if (
    strippedInput.endsWith('\r\n') ||
    strippedInput.endsWith('\n\r')
  ) {
    submitSuffix = strippedInput.slice(-2)
  } else if (
    strippedInput.endsWith('\r') ||
    strippedInput.endsWith('\n')
  ) {
    submitSuffix = strippedInput.slice(-1)
  }

  if (!submitSuffix) {
    return {
      text: strippedInput.replace(/\r/g, '\n'),
      shouldSubmit: false,
    }
  }

  const body = strippedInput.slice(0, -submitSuffix.length)

  // Backslash+Enter is an explicit newline path, not submit.
  if (body.endsWith('\\')) {
    return {
      text: strippedInput.replace(/\r/g, '\n'),
      shouldSubmit: false,
    }
  }

  // Newlines inside the body mean multi-line text/paste, not a coalesced submit.
  if (body.includes('\r') || body.includes('\n')) {
    return {
      text: strippedInput.replace(/\r/g, '\n'),
      shouldSubmit: false,
    }
  }

  return {
    text: body,
    shouldSubmit: true,
  }
}
