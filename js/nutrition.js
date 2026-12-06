/* 营养判定 + 配一顿
   两个功能：
     1. 一道菜里有没有主食、蛋白、蔬菜
     2. 从「现在就能做」的菜里，凑出覆盖三样、且总耗时最短的一套

   配餐不做推荐算法那一套。规则简单到能一句话说清：
   先看有没有哪一道菜自己就齐了；没有就两两试；再不行三个。
   在同样齐的组合里，选总时间短的，其次选道数少的。 */

(function (root) {
  'use strict';

  const N = root.NUTRI || {};
  const MAP = root.ING_MAP || {};
  const RECIPES = root.RECIPES || [];

  const STARCHY = new Set(N.starchy || []);
  const PROTEIN_X = new Set(N.proteinExtra || []);
  const AROMA = new Set(N.aroma || []);
  const DRY_VEG = new Set(N.dryVeg || []);

  const toMap = (list, g) => list.forEach(id => { GROUP[id] = g; });
  const GROUP = Object.create(null);

  for (const x of (root.INGREDIENTS || [])) {
    if (x.cat === '主食') GROUP[x.id] = 'staple';
    else if (x.cat === '肉蛋水产' || x.cat === '豆制品') GROUP[x.id] = 'protein';
    else if (x.cat === '蔬菜') GROUP[x.id] = STARCHY.has(x.id) ? 'staple' : 'veg';
  }
  // 修正表要放在类别判定之后，否则会被盖掉
  toMap(N.starchy || [], 'staple');
  toMap(N.proteinExtra || [], 'protein');
  toMap(N.dryVeg || [], 'veg');
  toMap(N.aroma || [], null);

  function groupOf(id) {
    return GROUP[id] || null;
  }

  /* 一道菜的三个格子各占几个食材
     只数必需的：一根葱花不算「有蔬菜」 */
  function of(r) {
    const cnt = { staple: 0, protein: 0, veg: 0 };
    for (const it of r.ing) {
      if (!it[3]) continue;           // 可选食材不计
      const g = groupOf(it[0]);
      if (g) cnt[g] += 1;
    }
    const has = ['staple', 'protein', 'veg'].filter(g => cnt[g] > 0);
    return { cnt, has, n: has.length };
  }

  /* 淀粉类蔬菜混进主菜的情况要单独说一句：
     「土豆炖牛肉配米饭」= 两份主食，这不是错，但得知道 */
  function starchyIn(r) {
    return r.ing
      .filter(it => it[3] && STARCHY.has(it[0]))
      .map(it => (MAP[it[0]] || {}).name || it[0]);
  }

  /* 从候选菜里配一顿
     返回 { dishes, has, lacking, minutes, note } */
  function combo(recipes) {
    const pool = recipes.slice(0, 40);   // 只在前 40 道里挑，够用且够快
    if (!pool.length) return null;

    const info = pool.map(r => ({ r, g: of(r) }));
    const need = N.need || ['staple', 'protein', 'veg'];
    const covers = list => need.every(g => list.includes(g));

    const best = { score: Infinity, pick: null, has: new Set() };

    const consider = pick => {
      const has = new Set();
      let minutes = 0;
      for (const x of pick) {
        x.g.has.forEach(g => has.add(g));
        minutes += x.r.t;
      }
      const miss = need.filter(g => !has.has(g)).length;

      /* 同一种主料重复的扣分：番茄炒蛋配蛋炒饭三样是齐了，
         但两盘都是鸡蛋，这不叫搭配，叫凑数。 */
      const mains = [];
      for (const x of pick) {
        for (const it of x.r.ing) {
          if (it[3] && groupOf(it[0]) === 'protein') mains.push(it[0]);
        }
      }
      const dup = mains.length - new Set(mains).size;

      // 先比缺几样，再比主料重复，然后比总耗时，最后比道数
      const score = miss * 1000 + dup * 40 + minutes + pick.length * 3;
      if (score < best.score) {
        best.score = score;
        best.pick = pick;
        best.has = has;
      }
    };

    for (let i = 0; i < info.length; i++) {
      consider([info[i]]);
      if (covers(info[i].g.has)) break;   // 一道菜就齐了，不用再找
      for (let j = i + 1; j < info.length; j++) {
        consider([info[i], info[j]]);
        for (let k = j + 1; k < info.length; k++) {
          // 三个菜还不够三样，说明这批料本身就缺，再找也没用
          consider([info[i], info[j], info[k]]);
        }
      }
    }

    if (!best.pick) return null;

    const lacking = need.filter(g => !best.has.has(g));
    const minutes = best.pick.reduce((s, x) => s + x.r.t, 0);
    return {
      dishes: best.pick.map(x => x.r),
      has: best.has,
      lacking,
      minutes,
      note: lacking.length
        ? lacking.map(g => (N.groups.find(x => x.id === g) || {}).name + '还差一样').join('，')
        : ''
    };
  }

  root.NUTRI_ENGINE = { of, combo, groupOf, starchyIn };
})(window);
