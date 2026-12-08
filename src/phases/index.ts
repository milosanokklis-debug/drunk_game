import { registerPhase } from '../core/phases';
import { drivePhase } from './drive';
import './menu';
import { PLACEHOLDER_PHASES, placeholderPhase } from './placeholder';
import './results';

registerPhase('drive', drivePhase);
for (const phase of PLACEHOLDER_PHASES) registerPhase(phase, placeholderPhase(phase));
