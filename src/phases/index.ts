import { registerPhase } from '../core/phases';
import { crashedPhase } from './crashed';
import { drivePhase } from './drive';
import './menu';
import { PLACEHOLDER_PHASES, placeholderPhase } from './placeholder';
import './results';

registerPhase('drive', drivePhase);
registerPhase('crashed', crashedPhase);
for (const phase of PLACEHOLDER_PHASES) registerPhase(phase, placeholderPhase(phase));
