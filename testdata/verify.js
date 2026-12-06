/* 数据一致性检查 + 匹配算法冒烟测试 */
const fs = require('fs');
const path = require('path');

const D = path.join(__dirname, '..', 'data');
const code = ['ingredients.js', 'recipes.js', 'subs.js']
  .map(f => fs.readFileSync(path.join(D, f), 'utf8'))
  .join('\n');

const sandbox = { window: {} };
const fn = new Function('window', code + '\nreturn window;');
const W = fn(sandbox.window);

const ING = W.INGREDIENTS, RECIPES = W.RECIPES, SUBS = W.SUBS;
const ids = new Set(ING.map(x => x.id));

let errs = 0;
const bad = (m) => { console.log('  ✗ ' + m); errs++; };

console.log(`食材 ${ING.length} 种，菜谱 ${RECIPES.length} 道，替代规则 ${SUBS.length} 条`);

/* 1. id 唯一 */
const seen = new Set();
for (const x of ING) {
  if (seen.has(x.id)) bad('食材 id 重复：' + x.id);
  seen.add(x.id);
}

/* 2. 菜谱引用 */
const usedIng = new Set();
for (const r of RECIPES) {
  if (!r.n || !r.id) bad('菜谱缺字段：' + JSON.stringify(r).slice(0, 40));
  for (const it of r.ing) {
    if (!ids.has(it[0])) bad(`${r.n} 引用了不存在的食材：${it[0]}`);
    else usedIng.add(it[0]);
    if (it.length !== 4) bad(`${r.n} 的食材元组长度不是 4：${JSON.stringify(it)}`);
  }
  if (!r.step || !r.step.length) bad(r.n + ' 没有步骤');
  if (!r.t || !r.d) bad(r.n + ' 缺时间或难度');
}

/* 3. 替代规则 */
for (const s of SUBS) {
  if (!ids.has(s.from)) bad('替代规则 from 不存在：' + s.from);
  if (!ids.has(s.to)) bad('替代规则 to 不存在：' + s.to);
  if (!(s.ratio > 0)) bad('替代比例异常：' + s.from + '→' + s.to);
  if (s.cost === undefined) bad('缺 cost：' + s.from + '→' + s.to);
  if (!s.limit) bad('缺 limit（什么时候不能用）：' + s.from + '→' + s.to);
}

/* 4. 覆盖情况 */
const unused = ING.filter(x => !usedIng.has(x.id));
console.log(`\n未被任何菜谱用到的食材：${unused.length ? unused.map(x => x.name).join('、') : '无'}`);

/* 5. 菜谱规模分布 */
const sizes = RECIPES.map(r => r.ing.filter(i => i[3]).length);
console.log(`必需食材数：最少 ${Math.min(...sizes)}，最多 ${Math.max(...sizes)}，平均 ${(sizes.reduce((a, b) => a + b, 0) / sizes.length).toFixed(1)}`);
const times = RECIPES.map(r => r.t).sort((a, b) => a - b);
console.log(`耗时：最快 ${times[0]} 分钟，最慢 ${times[times.length - 1]} 分钟，中位 ${times[Math.floor(times.length / 2)]} 分钟`);
const quick = RECIPES.filter(r => r.t <= 15).length;
console.log(`15 分钟内能做：${quick} 道`);

/* 6. 替代图连通性 */
const edges = SUBS.length;
const nodes = new Set([...SUBS.map(s => s.from), ...SUBS.map(s => s.to)]).size;
console.log(`替代图：${nodes} 个节点，${edges} 条边`);

console.log(errs ? `\n共 ${errs} 个问题` : '\n数据一致，无问题');
process.exit(errs ? 1 : 0);
