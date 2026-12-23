import { memo } from 'react';
import {
  Check, X, AlarmClock, Anvil, Backpack, BookOpen, CalendarDays, Castle, CircleUserRound,
  Crown, Flame, Gem, Hourglass, Landmark, Map, Moon, Orbit, PawPrint, Pickaxe,
  Puzzle, ShieldHalf, Skull, Snowflake, Sparkles, Star, Sword, Swords, Ticket,
  TreePine, TriangleAlert, Trophy, TrendingUp, WandSparkles, Zap,
} from 'lucide-react';
import { Treasure } from './Treasure';

const seals = {
  check: Check, close: X, alarm: AlarmClock, anvil: Anvil, bag: Backpack, book: BookOpen, calendar: CalendarDays,
  castle: Castle, hero: CircleUserRound, crown: Crown, fire: Flame, crystal: Gem,
  hourglass: Hourglass, ruins: Landmark, map: Map, moon: Moon, orbit: Orbit, paw: PawPrint,
  mine: Pickaxe, piece: Puzzle, shield: ShieldHalf, skull: Skull, ice: Snowflake,
  dust: Sparkles, star: Star, sword: Sword, battle: Swords, ticket: Ticket, tree: TreePine,
  warning: TriangleAlert, victory: Trophy, level: TrendingUp, magic: WandSparkles, bolt: Zap,
};

type Mark = keyof typeof seals | 'gold' | 'gem' | 'stone';

export const Insignia = memo(function Insignia({ name }: { name: Mark }) {
  if (name === 'gold' || name === 'gem' || name === 'stone') return <Treasure kind={name} />;
  const Shape = seals[name];
  return <Shape aria-hidden="true" className={'insignia mark-' + name} strokeWidth={1.8} />;
});

// Combat labels stay plain strings in the event queue. Only a known leading mark is rendered.
export function MarkedText({ text }: { text: string }) {
  const match = /^\{([a-z]+)\}\s*/.exec(text);
  if (!match) return <>{text}</>;
  const mark = match[1];
  if (!Object.prototype.hasOwnProperty.call(seals, mark) && !['gold','gem','stone'].includes(mark)) return <>{text}</>;
  return <><Insignia name={mark as Mark} /> {text.slice(match[0].length)}</>;
}
