import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { readdirSync } from 'node:fs';

const vite = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.monster-test-cache',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});
try {
  const { jointTransform, strikeFor, poseAt } = await vite.ssrLoadModule('/src/utils/monsterStrikeMesh.ts');
  const { MONSTER_ATTACK_INTERVAL, MONSTER_CONTACT_MS, MONSTER_ATTACK_DURATION, splitMonsterDamage } =
    await vite.ssrLoadModule('/src/utils/monsterAttack.ts');
  assert.equal(2 * MONSTER_ATTACK_INTERVAL, 2400);
  for (let atk=1; atk<=500; atk++) for (let def=0; def<=500; def++) {
    const first = splitMonsterDamage(atk, def, 1);
    const second = splitMonsterDamage(atk, def, first.carry);
    assert.equal(first.damage + second.damage, Math.floor(Math.max(1, atk-def*.35)));
    assert.equal(second.carry, 1);
  }

  const files = readdirSync('public/assets').filter(f => /^(ch[1-5]_|monster_|ruins_boss).*\.png$/.test(f));
  const styles = new Set();
  for (const file of files) {
    const strike = strikeFor(file);
    styles.add(strike.style);
    assert(strike.parts.length > 0, file);
    assert.equal(poseAt(MONSTER_CONTACT_MS, strike.style), 1);
    assert.equal(poseAt(MONSTER_ATTACK_DURATION, strike.style), 0);
    for (const joint of strike.parts) {
      assert(joint.contour.endsWith('Z'), file);
      const [x,y] = joint.pivot;
      for (let ms=0; ms<=MONSTER_ATTACK_DURATION; ms+=8) {
        const [a,b,c,d,e,f] = jointTransform(joint, poseAt(ms, strike.style));
        // A positive triangle area alone used to allow bending and shear.
        assert(Math.abs(a*a+b*b-1)<1e-9 && Math.abs(c*c+d*d-1)<1e-9, file);
        assert(Math.abs(a*d-b*c-1)<1e-9 && Math.abs(a*c+b*d)<1e-9, file);
        assert(Math.hypot(a*x+c*y+e-x,b*x+d*y+f-y)<1e-9, file);
      }
    }
  }
  if (process.argv.includes('--browser')) {
    // A cutout must never include an eye or the wolf's muzzle.
    const protectedAreas = {
      monster_slime: [49, 75, 153, 122],
      ch4_wolf: [22, 106, 53, 142],
      ch4_boss: [90, 22, 115, 51],
    };
    const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
    const browser = await chromium.launch({channel:'chrome'});
    try {
      const page = await browser.newPage();
      for (const [name, bounds] of Object.entries(protectedAreas)) {
        const strike = strikeFor(name+'.png');
        const masks = strike.parts.map(part => ({
          path:part.contour,
          frames:Array.from({length:71}, (_,i)=>jointTransform(part, poseAt(i*8, strike.style))),
        }));
        const ok = await page.evaluate(({masks,bounds})=>{
          const canvas=document.createElement('canvas');canvas.width=canvas.height=200;const ctx=canvas.getContext('2d');
          const [x,y,right,bottom]=bounds;
          for(const mask of masks) {
            const path=new Path2D(mask.path);
            for(const matrix of mask.frames) {
              ctx.setTransform(...matrix);
              ctx.fill(path);
            }
          }
          const pixels=ctx.getImageData(x,y,right-x,bottom-y).data;
          return !pixels.some((value,i)=>i%4===3 && value>0);
        },{masks,bounds});
        assert(ok,name+' moving pixels overlap protected region');
      }
    } finally { await browser.close(); }
  }
  console.log(files.length,'sources verified');
  assert.equal(styles.size,10);
} finally {
  await vite.close();
}
