import { registerPhase } from '../core/phases';
import { crashedPhase } from './crashed';
import { drivePhase } from './drive';
import { fingerPhase } from './finger';
import { pulloverPhase } from './pullover';
import { oneLegPhase } from './oneLeg';
import { questionPhase } from './question';
import './menu';
import { PLACEHOLDER_PHASES, placeholderPhase } from './placeholder';
import './results';

registerPhase('drive', drivePhase);
registerPhase('crashed', crashedPhase);
registerPhase('pullover', pulloverPhase);
registerPhase('question', questionPhase);
registerPhase('test-one-leg', oneLegPhase);
registerPhase('test-finger', fingerPhase);
for (const phase of PLACEHOLDER_PHASES) registerPhase(phase, placeholderPhase(phase));
