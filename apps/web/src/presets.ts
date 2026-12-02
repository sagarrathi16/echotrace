import { ACOUSTIC_BUG_HUNTS, HUNT1_RUN_B_SOURCE, TS_HEALTHY_SOURCE } from '@echotrace/core';
import type { IngestKind } from './ingest';
import type { RunLanguage } from './workers/protocol';

/** Profile kinds (`cpuprofile`, `chrometrace`, `stacklog`) are parsed on the main thread; the rest run in tracing Workers. */
export type ViewLanguage = RunLanguage | IngestKind;

export interface Preset {
  id: string;
  label: string;
  language: ViewLanguage;
  source: string;
  /** One plain sentence on what to listen for. */
  brief: string;
}

/** The V8 profile is pretty-printed for display. It is the same data, so parsing the displayed text gives the same trace. */
export function prettyProfile(json: string): string {
  return JSON.stringify(JSON.parse(json), null, 2);
}

/** The 3 Acoustic Bug Hunts come from @echotrace/core, so the app never carries its own copy. */
export const HUNT_PRESETS: Preset[] = ACOUSTIC_BUG_HUNTS.flatMap((h): Preset[] => {
  if (h.id === 'hunt1') {
    return [
      { id: 'hunt1-a', label: 'Hunt 1: JS N+1 cart lookup (Run A)', language: 'javascript', source: h.source, brief: h.brief },
      { id: 'hunt1-b', label: 'Hunt 1: patched Map lookup (Run B)', language: 'javascript', source: h.patchedSource ?? HUNT1_RUN_B_SOURCE, brief: 'The same cart priced through a Map index. It should sound quiet: no stutter.' },
    ];
  }
  const source = h.kind === 'profile' ? prettyProfile(h.source) : h.source;
  return [{ id: h.id, label: `Hunt ${h.number}: ${h.title}`, language: h.language, source, brief: h.brief }];
});

export const PRESETS: Preset[] = [
  ...HUNT_PRESETS,
  { id: 'ts', label: 'TypeScript: healthy sum', language: 'typescript', source: TS_HEALTHY_SOURCE, brief: 'Healthy typed code. Expect soft, shallow plucks and no hotspot.' },
  {
    id: 'deep-calls',
    label: 'Deep calls: a chain of 8 (the pitch climbs)',
    language: 'javascript',
    source: `// Each call is one level deeper than the one before, so each note sits one step higher.
function dive(level) {
  if (level === 0) return 0;
  return 1 + dive(level - 1);
}

dive(7);
`,
    brief: 'One call inside another, eight levels deep. Listen to the notes climb a staircase, then look for the matching rings on the radar.',
  },
  { id: 'stress-loop', label: 'Stress: while (true) (step guard)', language: 'javascript', source: 'while (true) {}\n', brief: 'An endless loop. The circuit breaker halts it at 5000 steps with a descending chime.' },
  {
    id: 'stress-regex',
    label: 'Stress: native regex (watchdog kills the Worker)',
    language: 'javascript',
    source: "/(a+)+$/.test('a'.repeat(40) + 'b');\n",
    brief: 'Native work the tracer cannot see. The 2500 ms watchdog kills the Worker and starts a clean one.',
  },
];
