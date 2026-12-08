import { registerPhase } from '../core/phases';
import './menu';
import { PLACEHOLDER_PHASES, placeholderPhase } from './placeholder';
import './results';

for (const phase of PLACEHOLDER_PHASES) registerPhase(phase, placeholderPhase(phase));
