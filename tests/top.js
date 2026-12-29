// Is the top level hard but fair? Plays days at a set level with no, half or all upgrades.
const src = require('fs').readFileSync(__dirname + '/sim.js', 'utf8');
const lib = src.slice(0, src.indexOf('const players ='));
const run = new Function('require', lib + `
return (level, share, tap, wrong, days) => {
  let served = 0, missed = 0, total = 0, secs = 0;
  for (let d = 0; d < days; d++) {
    const save = Career.fresh();
    save.stars = CONFIG.levels[level - 1]; save.day = 101 + d; save.coins = 100000;
    Object.keys(CONFIG.kitchen).forEach(k => { const def = CONFIG.kitchen[k]; const open = def.prices.filter((_, i) => !def.at || def.at[i] <= level).length;
      const n = Math.round(open * share); if (n) save.up[k] = n; });
    for (const k of Career.sells(CONFIG, save)) { save.stock[k] = 300; save.seen['got_' + k] = true; }
    save.seen.shop = true;
    const shop = Career.shop(CONFIG, save);
    play(shop, tap, wrong);
    served += shop.stats.served; missed += shop.stats.missed; total += shop.plan.length; secs += shop.t;
  }
  return [(served / days).toFixed(1), (missed / days).toFixed(1), Math.round(100 * missed / total), Math.round(secs / days)];
};`)(require);
for (const level of (process.argv[2] ? process.argv.slice(2).map(Number) : [8, 16, 22, 30]))
  for (const [who, tap, wrong] of [['fast', 0.55, 0.02], ['quick', 0.75, 0.04], ['average', 1.1, 0.08]])
    console.log(`level ${level} ${who.padEnd(8)}` + [['no upgrades', 0], ['half', 0.5], ['all upgrades', 1]].map(([n, s]) => {
      const [served, missed, pct, secs] = run(level, s, tap, wrong, 60); return ` | ${n}: miss ${missed} (${pct}%) ${secs}s`; }).join(''));
