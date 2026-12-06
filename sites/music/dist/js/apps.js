import { GuitarApp } from '../apps/guitar/guitar.js';
import { KaraokeApp } from '../apps/karaoke/karaoke.js';
import { ToneApp } from '../apps/tone/tone.js';
import { VoiceApp } from '../apps/voice/voice.js';

/**
 * Registry of music apps mounted in the shared shell.
 *
 * To add a new app:
 * 1. Create `dist/apps/<id>/<id>.js` exporting `<MyApp active param onNavigate onTitleChange />`.
 * 2. Create `dist/apps/<id>/<id>.css` scoped to `#<id>Page` and import it in `dist/css/styles.css`.
 * 3. Add an entry to `APPS` below.
 */
export const APPS = [
  {
    id: 'voice',
    label: 'Voice',
    Component: VoiceApp,
    defaultTitle: 'Voice',
  },
  {
    id: 'karaoke',
    label: 'Karaoke',
    Component: KaraokeApp,
    defaultParam: 'japanese-denim',
    paramPattern: /^[a-z0-9-]+$/,
    defaultTitle: 'Karaoke',
  },
  {
    id: 'guitar',
    label: 'Guitar',
    Component: GuitarApp,
    defaultParam: '1.1',
    paramPattern: /^\d+\.\d+$/,
    defaultTitle: 'Guitar',
  },
  {
    id: 'tone',
    label: 'Tone',
    Component: ToneApp,
    defaultParam: 'lab',
    paramPattern: /^(lab|rigs|drill)(\/[a-z0-9-]+)?$/,
    defaultTitle: 'Tone',
  },
];

export const DEFAULT_APP = APPS[0];

export function buildAppHash(app, param) {
  return param ? `#${app.id}/${param}` : `#${app.id}`;
}
