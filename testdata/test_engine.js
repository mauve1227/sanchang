/* 引擎冒烟测试：不测「代码跑不跑」，测「判断对不对」 */
global.window = {};
require('../data/ingredients.js');
require('../data/recipes.js');
require('../data/subs.js');
require('../js/engine.js');

const W = global.window;
const { ENGINE, INGREDIENTS, RECIPES, ING_MAP } = W;

let pass = 0, fail = 0;
function ok(cond, msg, extra) {
  if (cond) { pass++; console.log('  ✓ ' + msg); }
  else { fail++; console.log('  ✗ ' + msg + (extra ? '  → ' + extra : '')); }
}

function names(list) { return list.map(x => x.r.n); }

/* ---------- 1. 空输入 ---------- */
console.log('\n[1] 空输入');
{
  const m = ENGINE.match([]);
  ok(m.ready.length === 0, '什么都不选时，可做的菜为 0', m.ready.length);
  // 只剩「煮豆浆」这种单一食材的菜，什么都不选时它确实「差一样」
  ok(m.one.length <= 1, '差一样的菜不超过 1 道（单项菜）', m.one.length);
}

/* ---------- 2. 番茄炒蛋 ---------- */
console.log('\n[2] 番茄炒蛋的料');
{
  const have = ['egg', 'tomato', 'oil', 'salt', 'scallion', 'sugar'];
  const m = ENGINE.match(have);
  const ns = names(m.ready);
  ok(ns.includes('番茄炒蛋'), '番茄炒蛋判为「现在能做」', ns.slice(0, 8).join('/'));
  ok(ns.includes('西红柿鸡蛋汤'), '西红柿鸡蛋汤判为「现在能做」');
  ok(!ns.includes('红烧肉'), '红烧肉没被误判为能做');
  const t = m.ready.find(x => x.r.n === '番茄炒蛋');
  ok(t && t.kind === 'ready', '番茄炒蛋不靠替代，kind=ready', t && t.kind);
}

/* ---------- 3. 替代：鸡胸顶鸡腿 ---------- */
console.log('\n[3] 替代推理');
{
  const have = ['chickenbreast', 'mushroom', 'pepper', 'potato', 'lightsoy', 'darksoy', 'sugar', 'ginger', 'oil'];
  const m = ENGINE.match(have);
  const h = m.ready.find(x => x.r.n === '黄焖鸡');
  ok(!!h, '有鸡胸没鸡腿时，黄焖鸡仍判为能做');
  if (h) {
    ok(h.kind === 'sub', '黄焖鸡被标为「靠替代」，不是纯齐', h.kind);
    ok(h.subs.some(s => s.need === 'chickenleg'), '缺的那一样正是鸡腿', h.subs.map(s => s.need).join(','));
    const e = ENGINE.explain(h.subs[0].sub, h.subs[0].amt, h.subs[0].unit);
    console.log('     替代说明：' + e.text);
  }
}

/* ---------- 4. 两跳替代 ---------- */
console.log('\n[4] 两跳替代（生抽 → 盐）');
{
  const r = ENGINE.findSubstitute('lightsoy', new Set(['salt']));
  ok(!!r, '只有盐时，生抽能被替代');
  if (r) {
    ok(r.path.length === 1 && r.path[0].to === 'salt', '走的是直接替代 生抽→盐');
    ok(Math.abs(r.ratio - 0.15) < 1e-6, '比例 0.15（10 毫升生抽≈1.5 克盐）', r.ratio);
  }
  const r2 = ENGINE.findSubstitute('butter', new Set(['oil']));
  ok(r2 && Math.abs(r2.ratio - 0.8) < 1e-6, '黄油→油 比例 0.8', r2 && r2.ratio);
  const r3 = ENGINE.findSubstitute('douban', new Set(['oil', 'salt']));
  ok(!r3 || r3.cost >= 2, '豆瓣用油盐替代代价很高，不会被当成好方案', r3 && r3.cost);
}

/* ---------- 5. 差一样 ---------- */
console.log('\n[5] 差一样');
{
  const have = ['tomato', 'egg', 'oil', 'salt', 'scallion', 'sugar'];
  const m = ENGINE.match(have);
  const n = m.one.find(x => x.r.n === '番茄鸡蛋面');
  ok(!!n, '番茄鸡蛋面进入「差一样」');
  if (n) {
    ok(n.miss.length === 1 && n.miss[0].id === 'noodle', '缺的正是面条', n.miss.map(x => x.id).join(','));
  }
  ok(m.shopping.length > 0, '给出了购物建议');
  if (m.shopping.length) {
    console.log('     最该买的：' + m.shopping.map(s => `${s.name}（解锁 ${s.n} 道）`).join('、'));
  }
}

/* ---------- 6. 时间筛选 ---------- */
console.log('\n[6] 时间筛选');
{
  const all = ENGINE.match(['egg', 'tomato', 'oil', 'salt', 'noodle', 'scallion', 'sugar']);
  const fast = ENGINE.match(['egg', 'tomato', 'oil', 'salt', 'noodle', 'scallion', 'sugar'], { maxTime: 15 });
  ok(fast.ready.length <= all.ready.length, '限时 15 分钟后，可做的菜不多于不限时', `${fast.ready.length} vs ${all.ready.length}`);
  ok(fast.ready.every(x => x.r.t <= 15), '筛出来的都在 15 分钟内');
}

/* ---------- 7. 全选 ---------- */
console.log('\n[7] 全选所有食材');
{
  const allIds = INGREDIENTS.map(x => x.id);
  const m = ENGINE.match(allIds);
  ok(m.ready.length === RECIPES.length, `食材全有时，${RECIPES.length} 道菜全部可做`, m.ready.length);
  ok(m.one.length === 0 && m.two.length === 0, '没有「差一样」的残留');
}

/* ---------- 8. 搜索 ---------- */
console.log('\n[8] 搜索');
{
  ok(ENGINE.search('番茄').length >= 2, '搜「番茄」能命中', ENGINE.search('番茄').length);
  ok(ENGINE.search('西红柿').length >= 2, '搜别名「西红柿」也能命中', ENGINE.search('西红柿').length);
  ok(ENGINE.search('快手').length > 5, '搜标签「快手」能命中', ENGINE.search('快手').length);
  ok(ENGINE.search('').length === RECIPES.length, '空搜索返回全部');
}

/* ---------- 9. 排序合理性 ---------- */
console.log('\n[9] 排序');
{
  const have = ['egg', 'tomato', 'oil', 'salt', 'scallion', 'sugar', 'noodle'];
  const m = ENGINE.match(have);
  const first = m.ready[0];
  ok(first.r.t <= 20, '排在第一的是快手菜，不是耗时 90 分钟的', first.r.n + ' ' + first.r.t + '分');
  const pure = m.ready.filter(x => x.kind === 'ready');
  const sub = m.ready.filter(x => x.kind === 'sub');
  if (pure.length && sub.length) {
    const firstSub = m.ready.indexOf(sub[0]);
    const lastPure = m.ready.indexOf(pure[pure.length - 1]);
    ok(firstSub > lastPure, '纯齐的菜排在靠替代的前面');
  }
}

console.log(`\n${pass} 通过，${fail} 失败`);
process.exit(fail ? 1 : 0);
