/* 安全判定
   做三件事：
     1. 这道菜有没有「不熟就出事」的食材
     2. 这道菜里的东西，跟常用药有没有冲突
     3. 有没有过敏原、有没有踩到某个人的忌口
   相克谣言不参与打分，只在展开时提一句——它的作用是解释，不是警告。 */

(function (root) {
  'use strict';

  const S = root.SAFETY || {};
  const MAP = root.ING_MAP || {};
  const RECIPES = root.RECIPES || [];

  /* 卡片上的短标签。长句子塞进小徽章会挤成一坨，这里单独给短语。 */
  const BADGE = {
    '豆角 / 四季豆': '必须炒透',
    '豆浆': '必须真煮沸',
    '木耳 / 银耳（泡发）': '泡发别超 4 小时',
    '土豆（发芽 / 青皮）': '挑没发芽的',
    '酸菜 / 腌菜': '腌满 20 天',
    '米饭（剩饭）': '剩饭别放室温',
    '鸡蛋': '蛋黄熟透更稳',
    '禽肉 / 猪肉': '中心要熟透',
    '水产': '别做生腌'
  };

  /* 西柚这类不在食材库里的，给个名字兜底 */
  const EXTRA_NAME = { grapefruit: '西柚 / 柚子' };

  function ingName(id) {
    return (MAP[id] || {}).name || EXTRA_NAME[id] || id;
  }

  function idsOf(r) {
    return new Set(r.ing.map(it => it[0]));
  }

  /* 一道菜的完整安全检查 */
  function check(r) {
    const ids = idsOf(r);
    const has = id => ids.has(id);

    const cook = (S.mustCook || []).filter(e => e.ids.some(has));
    const allergens = (S.allergens || []).filter(a => a.ids.some(has));
    const myths = (S.myths || []).filter(m => m.pair && m.pair.length === 2 && m.pair.every(has));

    // 药和食物的冲突：菜里含那种食物才算
    const drugs = (S.drugFood || []).filter(d => d.foods.some(has));

    return { cook, allergens, myths, drugs };
  }

  /* 按人群筛：返回命中的人以及命中的食材 */
  function groupHits(r, groupIds) {
    if (!groupIds || !groupIds.length) return [];
    const ids = idsOf(r);
    const out = [];
    for (const gid of groupIds) {
      const g = (S.groups || []).find(x => x.id === gid);
      if (!g) continue;
      const hit = g.avoid.filter(id => ids.has(id));
      if (hit.length) out.push({ group: g, ids: hit });
    }
    return out;
  }

  /* 卡片上的小徽章
     红色 = 不熟会出事 / 你勾的忌口 / 你勾的过敏原
     过敏原默认不报——生抽算大豆制品，一道菜一道菜地标「含大豆」，
     看十遍就麻木了，真出事的那次反而看不见。所以只报用户自己勾的。 */
  function badges(r, groupIds, allergenIds) {
    const c = check(r);
    const red = [];

    for (const e of c.cook) {
      if (e.level === 'high') red.push({ kind: 'cook', text: BADGE[e.name] || e.name, entry: e });
    }
    for (const g of groupHits(r, groupIds)) {
      red.push({ kind: 'group', text: g.group.name + '避开', entry: g.group, names: g.ids.map(ingName) });
    }
    if (allergenIds && allergenIds.length) {
      for (const a of c.allergens) {
        if (!allergenIds.includes(a.id)) continue;
        const names = a.ids.filter(id => r.ing.some(it => it[0] === id)).map(ingName);
        red.push({ kind: 'allergen', text: '含' + a.name, entry: a, names });
      }
    }
    return { red, gray: [] };
  }

  /* 整个菜谱库按人群扫一遍，给安全页用 */
  function scan(groupId) {
    const g = (S.groups || []).find(x => x.id === groupId);
    if (!g) return [];
    return RECIPES
      .map(r => ({ r, hit: g.avoid.filter(id => r.ing.some(it => it[0] === id)) }))
      .filter(x => x.hit.length)
      .sort((a, b) => b.hit.length - a.hit.length);
  }

  /* 某个过敏原扫一遍全库 */
  function scanAllergen(aid) {
    const a = (S.allergens || []).find(x => x.id === aid);
    if (!a) return [];
    return RECIPES
      .map(r => ({ r, hit: a.ids.filter(id => r.ing.some(it => it[0] === id)) }))
      .filter(x => x.hit.length)
      .sort((x, y) => y.hit.length - x.hit.length);
  }

  root.SAFETY_ENGINE = { check, groupHits, badges, scan, scanAllergen, ingName, BADGE };
})(window);
