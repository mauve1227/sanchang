/* 匹配引擎
   核心不是「搜菜谱」，是「你手上这些东西能凑出什么」。
   两件事：集合差（缺什么）+ 替代图搜索（缺的能不能顶）。 */

(function (root) {
  'use strict';

  const ING = root.INGREDIENTS || [];
  const RECIPES = root.RECIPES || [];
  const SUBS = root.SUBS || [];
  const MAP = root.ING_MAP || {};

  /* 替代索引：from -> [规则] */
  const SUB_IDX = Object.create(null);
  for (const s of SUBS) {
    if (!SUB_IDX[s.from]) SUB_IDX[s.from] = [];
    SUB_IDX[s.from].push(s);
  }

  /* 缺 need，但你手上有能顶它的东西吗？
     先找一跳，再找两跳（黄油→油 这种一跳就够；生抽→盐 要经过酱油）
     返回 null 表示顶不了。 */
  function findSubstitute(need, haveSet) {
    const direct = SUB_IDX[need];
    if (!direct) return null;

    // 一跳
    const hits = direct.filter(s => haveSet.has(s.to));
    if (hits.length) {
      hits.sort((a, b) => a.cost - b.cost);
      const r = hits[0];
      return { path: [r], cost: r.cost, ratio: r.ratio, finalId: r.to };
    }

    // 两跳：need → mid → 你有的
    let best = null;
    for (const s1 of direct) {
      const second = SUB_IDX[s1.to];
      if (!second) continue;
      for (const s2 of second) {
        if (!haveSet.has(s2.to)) continue;
        const cand = {
          path: [s1, s2],
          cost: s1.cost + s2.cost + 1,
          ratio: s1.ratio * s2.ratio,
          finalId: s2.to
        };
        if (!best || cand.cost < best.cost) best = cand;
      }
    }
    return best;
  }

  /* 缺这个料有多麻烦：调料类好办，主料类难办 */
  function trouble(id) {
    const x = MAP[id];
    if (!x) return 2;
    if (x.cat === '调料') return 0;
    if (x.cat === '干货') return 1;
    if (x.cat === '蔬菜') return 1.5;
    return 3;
  }

  /* 主函数：给一批食材 id，返回分档结果 */
  function match(haveIds, opts) {
    const o = opts || {};
    const maxTime = o.maxTime || 999;
    const have = new Set(haveIds);

    const ready = [];   // 现在就能做（含靠替代的）
    const one = [];     // 差一样
    const two = [];     // 差两样
    const missCount = Object.create(null);  // 缺料频次，用来给购物建议

    for (const r of RECIPES) {
      if (r.t > maxTime) continue;

      const miss = [];    // 缺且无法替代的必需食材
      const subs = [];    // 靠替代顶上的
      const missOpt = []; // 缺的可选食材

      for (const item of r.ing) {
        const id = item[0], amt = item[1], unit = item[2], req = item[3];
        if (have.has(id)) continue;
        const s = findSubstitute(id, have);
        if (s) { subs.push({ need: id, amt, unit, sub: s }); continue; }
        if (req) miss.push({ id, amt, unit });
        else missOpt.push({ id, amt, unit });
      }

      const rec = {
        r,
        subs,
        miss,
        missOpt,
        cost: subs.reduce((s, x) => s + x.sub.cost, 0),
        score: 0
      };

      if (miss.length === 0) {
        // 全齐。靠替代的排在纯齐后面
        rec.kind = subs.length ? 'sub' : 'ready';
        rec.score = subs.length * 2.5 + rec.cost + r.t / 200;
        ready.push(rec);
      } else if (miss.length === 1) {
        rec.kind = 'one';
        rec.score = r.t / 60 + trouble(miss[0].id) + rec.cost;
        one.push(rec);
        missCount[miss[0].id] = (missCount[miss[0].id] || 0) + 1;
      } else if (miss.length === 2) {
        rec.kind = 'two';
        rec.score = r.t / 60 + miss.reduce((s, m) => s + trouble(m.id), 0);
        two.push(rec);
      }
      // 缺 3 样以上不展示——那不是「快能做了」，那是另一道菜
    }

    const byScore = (a, b) => a.score - b.score;
    ready.sort(byScore);
    one.sort(byScore);
    two.sort(byScore);

    // 购物建议：差一样就能做的菜里，出现最多的那个料
    const shopping = Object.keys(missCount)
      .map(id => ({ id, name: (MAP[id] || {}).name || id, n: missCount[id] }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 4);

    return {
      ready, one, two,
      shopping,
      total: RECIPES.length,
      haveCount: have.size,
      coverage: RECIPES.length ? ready.length / RECIPES.length : 0
    };
  }

  /* 按名字 / 食材 / 标签搜菜谱 */
  function search(q) {
    const s = (q || '').trim().toLowerCase();
    if (!s) return RECIPES.slice();
    return RECIPES.filter(r => {
      if (r.n.toLowerCase().includes(s)) return true;
      if (r.tag.some(t => t.toLowerCase().includes(s))) return true;
      return r.ing.some(it => {
        const x = MAP[it[0]];
        return x && (x.name.includes(s) || x.alias.some(a => a.includes(s)));
      });
    });
  }

  /* ---------------- 按人数换算 ----------------
     库里的用量按每道菜自己的 sv（基准份量）写，用户改人数时按比例缩放。
     缩放不能简单乘：3 个蛋乘 1.5 是 4.5 个，得说成「4 个半」；
     盐 2 克乘 1.5 是 3 克，但 2 克乘 1.33 变成 2.66 克就没法称。
     所以按单位分档取整：克/毫升粗一点，个数类允许半个。 */
  const COUNT_UNIT = /^(个|根|瓣|片|张|块|把|颗|勺|汤匙|茶匙|条|只|枚|朵|盒|袋|片)$/;

  function scaleAmt(amt, unit, k) {
    if (!k || k === 1) return amt;
    const raw = amt * k;
    if (/克|毫升/.test(unit)) {
      if (raw >= 200) return Math.round(raw / 20) * 20;
      if (raw >= 50) return Math.round(raw / 10) * 10;
      if (raw >= 10) return Math.round(raw / 5) * 5;
      return Math.round(raw * 2) / 2;
    }
    // 个数类：允许半个，再多的小数没意义
    return Math.round(raw * 2) / 2;
  }

  /* 1000 克说成 1 千克更像个会做饭的人说的话 */
  function fmtQty(amt, unit) {
    if (amt >= 1000 && unit === '克') return trimNum(amt / 1000) + ' 千克';
    if (amt >= 1000 && unit === '毫升') return trimNum(amt / 1000) + ' 升';
    const v = fmtAmt(amt, unit);
    if (v === '半') return '半' + unit;
    return v + ' ' + unit;
  }

  function trimNum(x) {
    return String(Math.round(x * 100) / 100);
  }

  function fmtAmt(a, unit) {
    if (a === 0) return '0';
    if (a === 0.5) return '半';
    if (Number.isInteger(a)) return String(a);
    return String(Math.round(a * 10) / 10);
  }

  /* 人数变了，火候不是线性的。炒菜量翻倍还一次下锅，锅温骤降，
     出来的是「煮熟的菜」而不是「炒出来的菜」。这条比用量本身更值得提醒。 */
  function panNote(r, k) {
    if (k < 1.75) return '';
    const steps = (r.step || []).join('');
    const isStir = /炒|爆|煎|煸/.test(steps);
    const isSoup = /炖|煲|汤/.test(r.n) || (r.tag || []).some(t => t === '汤');
    if (isStir && !isSoup) {
      const times = Math.round(k * 100) / 100;
      if (k >= 3) {
        return '量到 ' + times + ' 倍，家用炒锅一次做不了这么多——不是分批能解决的，'
          + '得换大锅，或者改成分三次炒、每批单独调味。硬塞一锅只会出水。';
      }
      return '量翻到 ' + times + ' 倍，别一次全下锅——菜一多锅温骤降，'
        + '就变成「煮熟的」而不是「炒出来的」。分两批炒，炒好一批先盛出来。';
    }
    if (isSoup) {
      return '汤量也跟着翻了，注意别超过锅的七分满，沸腾时容易溢。';
    }
    return '';
  }

  /* 把一条替代链说成人话 */
  function explain(sub, amount, unit) {
    const parts = sub.path.map(p => {
      const a = (MAP[p.from] || {}).name || p.from;
      const b = (MAP[p.to] || {}).name || p.to;
      return `${a}→${b}`;
    });
    const amt = amount ? `，约 ${round(amount * sub.ratio)} ${unit}` : '';
    return {
      chain: parts.join('，'),
      ratio: sub.ratio,
      text: parts.join('，') + amt
    };
  }

  function round(x) {
    if (x >= 100) return Math.round(x);
    if (x >= 10) return Math.round(x * 2) / 2;
    return Math.round(x * 10) / 10;
  }

  root.ENGINE = { match, search, findSubstitute, explain, scaleAmt, fmtAmt, fmtQty, panNote, SUB_IDX };
})(window);
