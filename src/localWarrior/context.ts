import { createContext, type ComponentType } from 'react';
import type { HeroRigState } from '../data/heroAnimationClips';
export interface WarriorProps {
  classId: import('../types/game').CharacterClassId;
  state: HeroRigState;
  castingSkillId?: string | null;
  castStartedAt?: number;
  previewElapsed?: { current: number };
  replayToken?: number;
  castingSkillType?: import('../types/game').SkillEffectType | null;
  isAwakeningCasting?: boolean;
  duration?: number;
  contact?: number;
  hitStop?: boolean;
  eventId?: string;
}
export const WarriorTestContext = createContext<ComponentType<WarriorProps> | null>(null);
export const isLocalWarriorTest = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && ['lab', 'battle'].includes(new URLSearchParams(location.search).get('warrior') || '');
