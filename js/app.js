/* 冰箱里有什么 · 交互层 */

(function () {
  'use strict';

  const { INGREDIENTS, ING_MAP, ENGINE } = window;
  const SE = window.SAFETY_ENGINE;
  const NE = window.NUTRI_ENGINE;
  const NUTRI = window.NUTRI || { groups: [] };
  const SAFETY = window.SAFETY || { mustCook: [], drugFood: [], groups: [], allergens: [], myths: [] };

  // 油盐糖生抽醋淀粉料酒，厨房标配，默认勾上，用户只需挑主料
  const BASE = ['oil', 'salt', 'sugar', 'lightsoy', 'vinegar', 'starch', 'wine'];

  const state = {
    have: new Set(BASE),
    maxTime: 0,
    people: 2,          // 几个人吃，决定用量缩放
    tab: 'fridge',
    open: null,
    groups: new Set(),    // 勾了哪些忌口
    allergens: new Set()  // 勾了哪些过敏原
  };

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  const CAT_ORDER = ['蔬菜', '肉蛋水产', '豆制品', '主食', '调料', '干货'];

  const SAMPLE = BASE.concat(['egg', 'tomato', 'potato', 'pork', 'scallion', 'garlic', 'ginger', 'rice']);

  /* ---------------- 食材选择区 ---------------- */

  function buildChips() {
    const box = $('#cats');
    const groups = {};
    for (const x of INGREDIENTS) {
      if (!groups[x.cat]) groups[x.cat] = [];
      groups[x.cat].push(x);
    }

    box.innerHTML = CAT_ORDER.filter(c => groups[c]).map(cat => `
      <div class="cat">
        <h4>${cat}</h4>
        <div class="chips">
          ${groups[cat].map(x => `
            <button class="chip${state.have.has(x.id) ? ' on' : ''}" data-id="${x.id}">${x.name}</button>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  function syncChips() {
    $$('.chip').forEach(el => {
      el.classList.toggle('on', state.have.has(el.dataset.id));
    });
    $('#cnt').textContent = state.have.size;
  }

  /* ---------------- 渲染 ---------------- */

  /* 这道菜按当前人数要乘多少 */
  function kOf(r) {
    const base = r.sv || 2;
    return state.people / base;
  }

  function qty(amt, unit, k) {
    return ENGINE.fmtQty(ENGINE.scaleAmt(amt, unit, k), unit);
  }

  function ingText(rec) {
    const k = kOf(rec.r);
    return rec.r.ing.map(it => {
      const x = ING_MAP[it[0]] || { name: it[0] };
      const t = `${x.name} ${qty(it[1], it[2], k)}`;
      // 可选的用括号圈出来，一眼能看出哪些没有也不影响
      return it[3] ? t : `<span class="opt">（${t}）</span>`;
    }).join(' · ');
  }

  function diffLabel(d) {
    return d === 1 ? '新手' : d === 2 ? '中等' : '要耐心';
  }

  function subFlags(rec) {
    if (!rec.subs.length) return '';
    const k = kOf(rec.r);
    return rec.subs.map(s => {
      const from = (ING_MAP[s.need] || {}).name || s.need;
      const to = (ING_MAP[s.sub.finalId] || {}).name || s.sub.finalId;
      const amt = ENGINE.scaleAmt(s.amt, s.unit, k) * s.sub.ratio;
      return `<div class="flag sub">没有${from}？用${to}顶，${ENGINE.fmtQty(amt, s.unit)}</div>`;
    }).join('');
  }

  function missFlags(rec) {
    if (!rec.miss.length) return '';
    const k = kOf(rec.r);
    const one = m => {
      const x = ING_MAP[m.id] || { name: m.id };
      return `${x.name} ${qty(m.amt, m.unit, k)}`;
    };
    if (rec.miss.length > 3) {
      return `<div class="flag miss">还差 ${rec.miss.length} 样：${rec.miss.slice(0, 2).map(one).join('、')} 等</div>`;
    }
    return `<div class="flag miss">还差：${rec.miss.map(one).join('、')}</div>`;
  }

  function subDetail(rec) {
    if (!rec.subs.length) return '';
    return rec.subs.map(s => {
      const k = kOf(rec.r);
      const need = ENGINE.scaleAmt(s.amt, s.unit, k);
      const rules = s.sub.path.map(p => {
        const a = (ING_MAP[p.from] || {}).name || p.from;
        const b = (ING_MAP[p.to] || {}).name || p.to;
        return `<div><b>${a} → ${b}</b>　${qty(s.amt, s.unit, k)} 换成 ${ENGINE.fmtQty(need * p.ratio, s.unit)}（×${p.ratio}）　${p.why}<span class="lim">注意：${p.limit}</span></div>`;
      }).join('');
      return `<div class="subdetail">${rules}</div>`;
    }).join('');
  }

  function safeBadges(rec) {
    const b = SE.badges(rec.r, Array.from(state.groups), Array.from(state.allergens));
    if (!b.red.length && !b.gray.length) return '';
    const one = x => `<span class="sb ${x.kind}"${x.names ? ` title="含${x.names.join('、')}"` : ''}>${x.text}</span>`;
    return `<div class="sbadges">${b.red.map(one).join('')}${b.gray.map(one).join('')}</div>`;
  }

  /* 换算说明只在真的换算过时才出现 */
  function scaleLine(rec) {
    const k = kOf(rec.r);
    if (Math.abs(k - 1) < 0.01) return '';
    const times = Math.round(k * 100) / 100;
    return `<div class="pz-line">原方是 ${rec.r.sv} 人份，现按 ${state.people} 人份换算（×${times}）</div>`;
  }

  /* 人数调大之后，火候跟用量不是一回事 */
  function panNote(rec) {
    const k = kOf(rec.r);
    const t = ENGINE.panNote(rec.r, k);
    if (!t) return '';
    return `<div class="pan-note"><b>分量提醒：</b>${t}</div>`;
  }

  /* 展开后才显示的安全细节：为什么、怎么做、踩了哪条谣言 */
  function safeDetail(rec) {
    const c = SE.check(rec.r);
    if (!c.cook.length && !c.myths.length) return '';

    let html = '';
    if (c.cook.length) {
      html += `<div class="safe-box"><h5>安全提示</h5>` + c.cook.map(e => `
        <div class="safe-row lv-${e.level}">
          <b>${e.name}</b>
          <span class="sw">${e.why}</span>
          <span class="sh"><em>怎么做：</em>${e.how}</span>
        </div>`).join('') + `</div>`;
    }
    if (c.myths.length) {
      html += c.myths.map(m => `
        <div class="myth-note">
          <b>有人说「${m.claim}」——${m.verdict === 'half' ? '只对一半' : '这是假的'}。</b>
          ${m.why}
        </div>`).join('');
    }
    return html;
  }

  function dishHTML(rec) {
    const r = rec.r;
    const open = state.open === r.id;
    return `
      <article class="dish${open ? ' open' : ''}" data-id="${r.id}">
        <div class="dish-h">
          <h3>${r.n}</h3>
          <span class="diff">${diffLabel(r.d)}</span>
          <span class="meta">${r.t} 分钟</span>
        </div>
        <div class="ings">${ingText(rec)}</div>
        ${safeBadges(rec)}
        ${subFlags(rec)}
        ${missFlags(rec)}
        <div class="dish-foot">
          ${nutriTags(rec)}
          ${r.tag.map(t => `<span class="tag">${t}</span>`).join('')}
          <span class="more">${open ? '收起' : '看做法'}</span>
        </div>
        <div class="body"><div><div class="body-in">
          ${scaleLine(rec)}
          <h5>做法</h5>
          <ol class="steps">${r.step.map(s => `<li>${s}</li>`).join('')}</ol>
          <div class="tip"><b>关键：</b>${r.tip}</div>
          ${panNote(rec)}
          ${subDetail(rec)}
          ${safeDetail(rec)}
        </div></div></div>
      </article>
    `;
  }

  /* 这道菜占主食/蛋白/蔬菜里的哪几样 */
  function nutriTags(rec) {
    const o = NE.of(rec.r);
    if (!o.n) return '';
    return NUTRI.groups
      .filter(g => o.has.includes(g.id))
      .map(g => `<span class="ng ng-${g.id}">${g.name}</span>`)
      .join('');
  }

  /* 一顿怎么配：这三样齐了没有，齐了是哪几道 */
  function renderMeal(m) {
    const box = $('#meal');
    if (!m || !m.dishes || !m.dishes.length) { box.hidden = true; return; }

    const gname = id => (NUTRI.groups.find(g => g.id === id) || {}).name || id;
    const chips = NUTRI.groups.map(g => {
      const ok = m.has.has(g.id);
      return `<span class="mk ${ok ? 'ok' : 'no'}">${g.name}${ok ? ' ✓' : ' 缺'}</span>`;
    }).join('');

    const names = m.dishes.map(d => `<b class="jump" data-jump="${d.id}">${d.n}</b>`).join('<i>＋</i>');

    box.innerHTML = `
      <div class="meal-h">
        <span class="meal-t">这一顿这么配</span>
        ${chips}
        <span class="meal-m">${m.dishes.length} 道 · 共 ${m.minutes} 分钟</span>
      </div>
      <div class="meal-b">${names}
        ${m.lacking.length ? `<span class="meal-no">${m.note}${m.lacking.includes('staple') ? '，主食另配米饭或馒头' : ''}</span>` : ''}
      </div>`;
    box.hidden = false;
  }

  function groupHTML(title, dot, list, limit) {
    if (!list.length) return '';
    const shown = limit ? list.slice(0, limit) : list;
    const rest = list.length - shown.length;
    return `
      <section>
        <div class="group-h">
          <span class="dot ${dot}"></span>
          <h2>${title}</h2>
          <span class="num">${list.length} 道</span>
          <span class="bar"></span>
        </div>
        ${shown.map(dishHTML).join('')}
        ${rest > 0 ? `<div class="empty">还有 ${rest} 道，再选几样食材或放宽时间就能看到</div>` : ''}
      </section>
    `;
  }

  /* 打开某张卡并滚过去。配餐条里的菜名点了就走这条 */
  function openCard(id) {
    state.open = id;
    $$('.dish').forEach(c => {
      const on = c.dataset.id === id;
      c.classList.toggle('open', on);
      const more = c.querySelector('.more');
      if (more) more.textContent = on ? '收起' : '看做法';
    });
    const el = document.querySelector(`.dish[data-id="${id}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function render() {
    const m = ENGINE.match(Array.from(state.have), { maxTime: state.maxTime || 999 });
    const out = $('#out');
    const sum = $('#summary');

    if (!state.have.size) {
      sum.innerHTML = `<em>选几样你手上有的东西，${window.RECIPES.length} 道菜在等你。</em>`;
      renderMeal(null);
      out.innerHTML = `<div class="empty">左边点几样食材试试。不知道点什么，按右上角<b>「看示例」</b>。</div>`;
      return;
    }

    const nReady = m.ready.length;
    const nOne = m.one.length;
    const nTwo = m.two.length;

    sum.innerHTML = (nReady
      ? `现在就能做 <b>${nReady}</b> 道<span class="sep">·</span>另有 ${nOne} 道差一样、${nTwo} 道差两样`
      : `这 ${state.have.size} 样东西还凑不出一道完整的菜<span class="sep">·</span>差一样的有 ${nOne} 道`)
      + `<span class="sep">·</span><span class="pz">用量按 ${state.people} 人份算</span>`;

    let html = '';

    if (m.shopping.length && nReady < 6) {
      const s0 = m.shopping[0];
      html += `<div class="shop">再买 <span class="buy">${s0.name}</span> 就能多做 <b>${s0.n}</b> 道。</div>`;
    }

    renderMeal(m.ready.length >= 2 ? NE.combo(m.ready.map(x => x.r)) : null);

    html += groupHTML('现在就能做', 'g', m.ready, 0);
    html += groupHTML('差一样', 'a', m.one, 12);
    html += groupHTML('差两样', 'n', m.two, 6);

    out.innerHTML = html || `<div class="empty">换个组合试试。</div>`;
  }

  /* ---------------- 全部菜谱 ---------------- */

  function renderAll(q) {
    const list = ENGINE.search(q);
    const box = $('#alllist');
    $('#qhint').textContent = q ? `${list.length} 道` : `${list.length} 道`;

    if (!list.length) {
      box.innerHTML = `<div class="empty">没找到「${q}」。试试「番茄」「快手」「下饭」。</div>`;
      return;
    }

    // 浏览模式下，把「你有几样」也算出来，这样列表不是死的
    const have = state.have;
    box.innerHTML = `<section>${list.map(r => {
      const rec = { r, subs: [], miss: [], missOpt: [] };
      for (const it of r.ing) {
        if (have.has(it[0])) continue;
        const s = ENGINE.findSubstitute(it[0], have);
        if (s) rec.subs.push({ need: it[0], amt: it[1], unit: it[2], sub: s });
        else if (it[3]) rec.miss.push({ id: it[0], amt: it[1], unit: it[2] });
      }
      return dishHTML(rec);
    }).join('')}</section>`;
  }

  /* ---------------- 安全页 ---------------- */

  function renderSafety() {
    const lv = l => l === 'high' ? '高' : l === 'mid' ? '中' : '低';

    $('#nCook').textContent = SAFETY.mustCook.length + ' 类';
    $('#cookList').innerHTML = SAFETY.mustCook.map(e => `
      <div class="scard lv-${e.level}">
        <div class="scard-h">
          <b>${e.name}</b>
          <span class="lv">${lv(e.level)}</span>
        </div>
        <p class="sw">${e.why}</p>
        <p class="sh"><em>怎么做：</em>${e.how}</p>
      </div>
    `).join('');

    $('#nDrug').textContent = SAFETY.drugFood.length + ' 条';
    $('#drugList').innerHTML = SAFETY.drugFood.map(d => `
      <div class="drow lv-${d.level}">
        <div class="dpair">
          <span class="dname">${d.drug}</span>
          <span class="dplus">＋</span>
          <span class="dfood">${d.name}</span>
        </div>
        <p class="sw">${d.why}</p>
        <p class="sh"><em>怎么做：</em>${d.how}</p>
      </div>
    `).join('');

    $('#groupBtns').innerHTML = SAFETY.groups.map(g => `
      <button class="gb${state.groups.has(g.id) ? ' on' : ''}" data-g="${g.id}">${g.name}</button>
    `).join('');
    renderGroupNote();

    $('#algBtns').innerHTML = SAFETY.allergens.map(a => `
      <button class="gb alg${state.allergens.has(a.id) ? ' on' : ''}" data-a="${a.id}">${a.name}</button>
    `).join('');

    $('#nMyth').textContent = SAFETY.myths.length + ' 条';
    $('#mythList').innerHTML = SAFETY.myths.map(m => `
      <div class="mrow v-${m.verdict}">
        <div class="mclaim">
          <span class="vt">${m.verdict === 'half' ? '半真' : '假的'}</span>
          <b>${m.claim}</b>
        </div>
        <p class="sw">${m.why}</p>
        <p class="sh">${m.detail}</p>
      </div>
    `).join('');
  }

  /* 勾了忌口之后，说明这一勾到底排掉了什么 */
  function renderGroupNote() {
    const box = $('#groupNote');
    if (!state.groups.size) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = Array.from(state.groups).map(gid => {
      const g = SAFETY.groups.find(x => x.id === gid);
      if (!g) return '';
      const hit = SE.scan(gid);
      const names = hit.slice(0, 6).map(x => x.r.n).join('、');
      return `<div class="gn">
        <b>${g.name}</b>
        <span class="gc">${hit.length} 道菜里有要避开的食材</span>
        <p class="sw">${g.why}</p>
        <p class="sh">${hit.length ? '比如：' + names + (hit.length > 6 ? ' 等' : '') : '这批菜里没有踩线的。'}</p>
        <p class="sh note">${g.note}</p>
      </div>`;
    }).join('');
  }

  /* ---------------- 事件 ---------------- */

  function bind() {
    document.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (chip) {
        const id = chip.dataset.id;
        if (state.have.has(id)) state.have.delete(id);
        else state.have.add(id);
        chip.classList.toggle('on');
        $('#cnt').textContent = state.have.size;
        render();
        return;
      }

      const jump = e.target.closest('.jump');
      if (jump) {
        openCard(jump.dataset.jump);
        return;
      }

      const dish = e.target.closest('.dish-h, .dish-foot');
      if (dish) {
        const card = dish.closest('.dish');
        const id = card.dataset.id;
        state.open = state.open === id ? null : id;
        // 全文档范围更新，否则跨区块时上一张卡不会收起
        $$('.dish').forEach(c => {
          const on = c.dataset.id === state.open;
          c.classList.toggle('open', on);
          const more = c.querySelector('.more');
          if (more) more.textContent = on ? '收起' : '看做法';
        });
        return;
      }

      const step = e.target.closest('.pstep');
      if (step) {
        const next = state.people + (Number(step.dataset.d) || 0);
        state.people = Math.max(1, Math.min(8, next));
        $('#pnum').textContent = state.people;
        render();
        if (state.tab === 'all') renderAll($('#q').value);
        return;
      }

      const tb = e.target.closest('.tb');
      if (tb) {
        $$('.tb').forEach(b => b.classList.toggle('on', b === tb));
        state.maxTime = Number(tb.dataset.t) || 0;
        state.open = null;
        render();
        return;
      }

      const tab = e.target.closest('.tab');
      if (tab) {
        $$('.tab').forEach(b => b.classList.toggle('on', b === tab));
        state.tab = tab.dataset.tab;
        $('#view-fridge').hidden = state.tab !== 'fridge';
        $('#view-all').hidden = state.tab !== 'all';
        $('#view-safety').hidden = state.tab !== 'safety';
        window.scrollTo(0, 0);
        if (state.tab === 'all') renderAll($('#q').value);
        return;
      }

      const ab = e.target.closest('.gb.alg');
      if (ab) {
        const id = ab.dataset.a;
        if (state.allergens.has(id)) state.allergens.delete(id);
        else state.allergens.add(id);
        ab.classList.toggle('on');
        render();
        if (state.tab === 'all') renderAll($('#q').value);
        return;
      }

      const gb = e.target.closest('.gb');
      if (gb) {
        const id = gb.dataset.g;
        if (state.groups.has(id)) state.groups.delete(id);
        else state.groups.add(id);
        gb.classList.toggle('on');
        renderGroupNote();
        // 忌口会改变卡片上的红标，冰箱页和全部页都要重画
        render();
        if (state.tab === 'all') renderAll($('#q').value);
        return;
      }

      if (e.target.id === 'clear') {
        state.have.clear();
        state.open = null;
        syncChips();
        render();
        return;
      }

      if (e.target.id === 'sample') {
        state.have = new Set(SAMPLE);
        state.open = null;
        syncChips();
        render();
        return;
      }
    });

    $('#q').addEventListener('input', e => renderAll(e.target.value));
  }

  function boot() {
    $('#ftTotal').textContent = window.RECIPES.length;
    buildChips();
    syncChips();   // 默认勾选的调料要体现在计数上
    bind();
    render();
    renderSafety();
  }

  boot();
})();
