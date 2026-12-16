// Every wizard, in the order the Wizards dialog lists them. A later wizard adds one import and one entry here.
import { WIZARDS, type Wizard } from '../../lib/wizard';
import { DEMO } from './demo';
import { SETUP_KEY } from './key/setupKey';
import { SETUP_MANY } from './many/setupMany';
import { TOOLBARS } from './bars/toolbars';
import { TYPING_FEEL } from './feel/typingFeel';
import { BUILD_THEME } from './theme/buildTheme';
import { TOOLS } from './tools/tools';
import { SIZE_POSITION } from './size/sizePosition';

export const wizards = (): Wizard[] => [...WIZARDS, SETUP_KEY, SETUP_MANY, SIZE_POSITION, TYPING_FEEL, TOOLBARS, BUILD_THEME, TOOLS, ...(typeof location !== 'undefined' && /[?&]wizarddemo\b/.test(location.search) ? [DEMO] : [])];
