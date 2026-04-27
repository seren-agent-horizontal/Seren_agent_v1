// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import React from 'react'
import { Box, Text } from 'src/ink.js'

const DOT_ART = [
  '............................................................................',
  '',
  '                    .                         .......                        ',
  '               .         .                 ...     ...                      ',
  '         ......                             ..       ..                     ',
  '      .........                              ..       ..                    ',
  '    .............                             ..       ..                   ',
  '            .....                               .........                   ',
  '                  .                  .....                                       ',
  '                                ............                                   ',
  '                              .................                                ',
  '                                                                     .        ',
  '       .......                                                  .             ',
  '   .........  .................                                                ',
  '                                                                    .         ',
  '',
  '                 .      .                     .                                 ',
  '                      .                                                   .     ',
  '        ............         ............         ............                 ',
]

const MERMAID = [
  '                              .',
  '                           .     .',
  '                         .         .',
  '                     .................',
  '                    .......███.......',
  '                   ......███████......',
  '                  .....██████████.....',
  '                 ......█████████......',
  '                   .....███████.....',
  '                     ....█████....',
  '                       ...███...',
  '                         .███.',
  '                         .███.',
  '                    ..   .███.   ..',
  '                   ....  .███.  ....',
  '                  ...... .███. ......',
  '                        ..███..',
  '                      ....███....',
  '                    ......███......',
  '                  ........███........',
  '                     .....███.....',
  '                        ..███..',
  '                         .███.',
  '                         .███.',
  '                         .███.',
  '                     .....█.....',
  '                  ......... .........',
  '               ..........       ..........',
]

export function WelcomeV2(): React.ReactNode {
  return (
    <Box flexDirection="column">
      <Text>
        <Text color="seren">Welcome to Seren</Text>
        <Text dimColor> v{MACRO.VERSION}</Text>
      </Text>
      {DOT_ART.map((line, index) => (
        <Text key={`dots-${index}`} dimColor>
          {line}
        </Text>
      ))}
      {MERMAID.map((line, index) => (
        <Text key={`mermaid-${index}`}>
          {line}
        </Text>
      ))}
      <Text dimColor>
        API-driven agent shell · use <Text color="seren">seren model-connect</Text> to attach Codex, GPT-5.4, or any compatible model.
      </Text>
    </Box>
  )
}
