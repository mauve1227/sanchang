/* 营养分组与配餐的单元测试 */
global.window = {};
require('../data/ingredients.js');
require('../data/recipes.js');
require('../data/nutrition.js');
const M = {};
global.window.INGREDIENTS.forEach(x => { M[x.id] = x; });
global.window.ING_MAP = M;
require('../js/nutrition.js');

const N = global.window.NUTRI_ENGINE;
const R = global.window.RECIPES;
const get = id => R.find(r => r.id === id);

let pass = 0, fail = 0;
const ok = (c, msg, got) => {
  if (c) { pass++; console.log('  ✓ ' + msg); }
  else { fail++; console.log('  ✗ ' + msg + '  → ' + got); }
};

console.log('\n[1] 食材分组');
ok(N.groupOf('rice') === 'staple', '米饭是主食', N.groupOf('rice'));
ok(N.groupOf('potato') === 'staple', '土豆算主食（淀粉类蔬菜）', N.groupOf('potato'));
ok(N.groupOf('tofu') === 'protein', '豆腐算蛋白', N.groupOf('tofu'));
ok(N.groupOf('spinach') === 'veg', '菠菜是蔬菜', N.groupOf('spinach'));
ok(N.groupOf('scallion') === null, '小葱不参与分组', N.groupOf('scallion'));
ok(N.groupOf('salt') === null, '盐不参与分组', N.groupOf('salt'));

console.log('\n[2] 单道菜的覆盖');
ok(N.of(get('tomato-egg')).has.join() === 'protein,veg', '番茄炒蛋 = 蛋白 + 蔬菜', N.of(get('tomato-egg')).has.join());
ok(N.of(get('fried-rice')).has.includes('staple'), '蛋炒饭含主食', N.of(get('fried-rice')).has.join());
ok(N.of(get('hot-sour-potato')).has.join() === 'staple', '酸辣土豆丝只有主食（没有蛋白和菜）', N.of(get('hot-sour-potato')).has.join());
ok(N.of(get('tomato-noodle')).n === 3, '番茄鸡蛋面三样齐', N.of(get('tomato-noodle')).has.join());

console.log('\n[3] 配一顿');
{
  const c = N.combo([get('tomato-egg'), get('garlic-broccoli'), get('tomato-noodle')]);
  ok(c && c.dishes.length >= 1, '能配出结果', c && c.dishes.length);
  ok(c.has.has('staple') && c.has.has('protein') && c.has.has('veg'), '三样都齐', Array.from(c.has).join());
  ok(c.dishes.some(d => d.id === 'tomato-noodle'), '一道就齐的菜被优先选中', c.dishes.map(d => d.n).join('+'));
}
{
  // 只有蛋白和菜，没有主食 → 应该报告缺主食
  const c = N.combo([get('tomato-egg'), get('garlic-broccoli'), get('boiled-shrimp')]);
  ok(c.lacking.includes('staple'), '缺主食能识别出来', c.lacking.join());
  ok(c.note.indexOf('主食') >= 0, '缺什么写进说明', c.note);
}
{
  const c = N.combo([]);
  ok(c === null, '空候选返回 null', c);
}

console.log('\n[4] 淀粉类蔬菜提醒');
ok(N.starchyIn(get('hot-sour-potato')).join() === '土豆', '土豆菜会提示淀粉', N.starchyIn(get('hot-sour-potato')).join());
ok(N.starchyIn(get('garlic-broccoli')).length === 0, '纯绿叶菜不提示', N.starchyIn(get('garlic-broccoli')).length);

console.log('\n' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
