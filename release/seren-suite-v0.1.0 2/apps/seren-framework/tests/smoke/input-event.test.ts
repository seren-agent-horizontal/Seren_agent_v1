import { describe, expect, it } from 'vitest'
import { InputEvent } from '../../src/ink/events/input-event.js'
import { parseCoalescedSubmitInput } from '../../src/hooks/textInputSubmit.js'
import { parseMultipleKeypresses, INITIAL_STATE, type ParsedKey } from '../../src/ink/parse-keypress.js'

function parseSingleKey(input: string): ParsedKey {
  const [events] = parseMultipleKeypresses(INITIAL_STATE, input)
  const key = events[0]

  if (!key || key.kind !== 'key') {
    throw new Error(`Expected a key event for ${JSON.stringify(input)}`)
  }

  return key
}

describe('InputEvent return key normalization', () => {
  it('treats carriage return as return', () => {
    const event = new InputEvent(parseSingleKey('\r'))

    expect(event.key.return).toBe(true)
  })

  it('treats line feed as return', () => {
    const event = new InputEvent(parseSingleKey('\n'))

    expect(event.key.return).toBe(true)
  })

  it('treats CRLF as return', () => {
    const event = new InputEvent(parseSingleKey('\r\n'))

    expect(event.key.return).toBe(true)
  })

  it('treats kitty enter sequences as return', () => {
    const event = new InputEvent(parseSingleKey('\x1b[13u'))

    expect(event.key.return).toBe(true)
  })

  it('treats modified kitty enter sequences as return', () => {
    const event = new InputEvent(parseSingleKey('\x1b[13;5u'))

    expect(event.key.return).toBe(true)
    expect(event.key.ctrl).toBe(true)
  })
})

describe('parseCoalescedSubmitInput', () => {
  it('detects text plus carriage return as submit', () => {
    expect(parseCoalescedSubmitInput('hello\r')).toEqual({
      text: 'hello',
      shouldSubmit: true,
    })
  })

  it('detects text plus CRLF as submit', () => {
    expect(parseCoalescedSubmitInput('hello\r\n')).toEqual({
      text: 'hello',
      shouldSubmit: true,
    })
  })

  it('detects text plus LF as submit', () => {
    expect(parseCoalescedSubmitInput('hello\n')).toEqual({
      text: 'hello',
      shouldSubmit: true,
    })
  })

  it('keeps multiline paste as text instead of submit', () => {
    expect(parseCoalescedSubmitInput('hello\r\nworld')).toEqual({
      text: 'hello\n\nworld',
      shouldSubmit: false,
    })
  })

  it('keeps backslash enter as newline instead of submit', () => {
    expect(parseCoalescedSubmitInput('\\\r\n')).toEqual({
      text: '\\\n\n',
      shouldSubmit: false,
    })
  })
})
