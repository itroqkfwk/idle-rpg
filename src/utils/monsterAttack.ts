export const MONSTER_ATTACK_INTERVAL = 1200;
export const MONSTER_ATTACK_DURATION = 560;
export const MONSTER_CONTACT_MS = 280;

// Split the old post-defense hit across two attacks, carrying half points
// so odd damage (including the old 1 HP minimum) stays balanced.
export function splitMonsterDamage(atk: number, def: number, carry: number) {
  const fullHit = Math.floor(Math.max(1, atk - def * 0.35));
  const units = fullHit + carry;
  return { damage: Math.floor(units / 2), carry: units % 2 };
}
