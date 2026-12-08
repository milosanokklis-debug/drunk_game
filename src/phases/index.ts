import { registerPhase } from '../core/phases';
import { crashedPhase } from './crashed';
import { drivePhase } from './drive';
import { pulloverPhase } from './pullover';
import { questionPhase } from './question';
import './menu';
import { PLACEHOLDER_PHASES, placeholderPhase } from './placeholder';
import './results';

registerPhase('drive', drivePhase);
registerPhase('crashed', crashedPhase);
registerPhase('pullover', pulloverPhase);
registerPhase('question', questionPhase);
for (const phase of PLACEHOLDER_PHASES) registerPhase(phase, placeholderPhase(phase));
