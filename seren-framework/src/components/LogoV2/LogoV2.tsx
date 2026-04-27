// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import * as React from 'react';
import { Box, Text } from '../../ink.js';
import { useTerminalSize } from '../../hooks/useTerminalSize.js';
import { useMainLoopModel } from '../../hooks/useMainLoopModel.js';
import { OffscreenFreeze } from '../OffscreenFreeze.js';
import { getGlobalConfig } from '../../utils/config.js';
import { useAppState } from '../../state/AppState.js';
import { truncatePath } from '../../utils/logoV2Utils.js';
import { getConfiguredModelProfiles } from '../../utils/model/customProfiles.js';
import { getModelConnectionDisplayLabel } from '../../utils/status.js';

const FULL_ART = [
  '                           . . . . . . . . . . .                           ',
  '                   . . . . . . . . . . . . . . . . .                      ',
  '                . . . . . . . . . . . . . . . . . . .                    ',
  '                          . . . . .   . . . . .                           ',
  '                       . . . .           . . . .                          ',
  '                     . . .     . .   . .     . . .                        ',
  '                    . .      . . .   . . .      . .                       ',
  '                   . .      . . . . . . . .      . .                      ',
  '                   . .       . . . . . . .       . .         .            ',
  '                  . .            . . .            . .      . .            ',
  '                  . .             . .             . .    . . .            ',
  '                   . .            . .            . .   . . .             ',
  '                    . .         . . . .         . .   . . .              ',
  '                     . .      . .  .  . .      . .   . . .               ',
  '                      . .   . .    .    . .   . .   . . .                ',
  '                       . . . .     .     . . . .  . . .                  ',
  '                         . .       .       . .   . . .                   ',
  '                          . .      .      . .    . . .                   ',
  '                           . .     .     . .      . . .                  ',
  '                            . .    .    . .         . . .                ',
  '                             . .   .   . .            . . .              ',
  '                              . .  .  . .               . . .            ',
  '                               . . . . .                  . . .          ',
  '                                . . . .                     . . .        ',
  '                                 . . .                        . . .      ',
  '                                  . .                           . . .    ',
];

const COMPACT_ART = [
  '          . . . . . . . .          ',
  '       . . . . . . . . . .         ',
  '        . .   . . .   . .          ',
  '         . . . . . . . .      .    ',
  '          . . . . . . .    . .     ',
  '           . .  . .  .   . . .     ',
  '            . . . . .  . . .       ',
  '             . . . . . . .         ',
  '              . . . . . .          ',
  '               . . . . .           ',
];

function lineColor(index: number): 'cyan' | 'blue' | 'magenta' {
  if (index < 8) return 'cyan';
  if (index < 18) return 'blue';
  return 'magenta';
}

export function LogoV2() {
  const { columns } = useTerminalSize();
  const model = useMainLoopModel();
  const agent = useAppState(state => state.agent);
  const config = getGlobalConfig();
  const hasConfiguredProfiles = getConfiguredModelProfiles().length > 0;

  const modelLabel = hasConfiguredProfiles
    ? getModelConnectionDisplayLabel(model)
    : 'No API model connected';
  const cwd = truncatePath(process.cwd(), Math.max(30, columns - 28));
  const displayName = config.oauthAccount?.displayName?.trim();
  const title = displayName ? `Welcome back, ${displayName}` : 'Welcome to Seren';
  const art = columns >= 84 ? FULL_ART : COMPACT_ART;
  const footer = agent ? `@${agent} · ${cwd}` : cwd;

  return (
    <OffscreenFreeze>
      <Box flexDirection="column" borderStyle="round" borderColor="seren" paddingX={2} paddingY={1}>
        <Box justifyContent="space-between" flexWrap="wrap">
          <Text bold color="cyan">
            Seren v0.0.0-leaked
          </Text>
          <Text dimColor>{modelLabel}</Text>
        </Box>

        <Box marginTop={1} justifyContent="space-between" flexWrap="wrap">
          <Box flexDirection="column" width={columns >= 84 ? 36 : undefined}>
            <Text bold color="white">
              {title}
            </Text>
            <Text color="cyanBright">Codex-style agent shell</Text>
            <Text dimColor>{footer}</Text>
            <Text dimColor>Use `/model-connect` to attach Codex, GPT-5.4, or any compatible API model.</Text>
            <Box marginTop={1} flexDirection="column">
              <Text color="blueBright">Tips</Text>
              <Text dimColor>Run `/init` to create a `SEREN.md` rule file for this workspace.</Text>
              <Text dimColor>Use `/mcp` to inspect or manage connected MCP servers.</Text>
              <Text dimColor>Ask directly for actions and Seren will route them through model-first execution.</Text>
            </Box>
          </Box>

          <Box flexDirection="column" marginTop={columns >= 84 ? 0 : 1}>
            {art.map((line, index) => (
              <Text key={`${index}-${line}`} color={lineColor(index)}>
                {line}
              </Text>
            ))}
          </Box>
        </Box>
      </Box>
    </OffscreenFreeze>
  );
}
