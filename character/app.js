(() => {
  'use strict';
  const ASSET_V = '?v=20261211';

  const data = JSON.parse(document.getElementById('action-data').textContent);
  const actions = data.actions;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const HERO = {
    silver: {
      img: 'assets/portraits/silver-01-chin-smile.jpg?v=20261211',
      label: '<b>白銀相</b> · SILVER',
      note: '預設派遣體 / 光',
      alt: '萬能代理白銀相，托頷問候的半身像',
    },
    amber: {
      img: 'assets/body/amber-face-comm.jpg',
      label: '<b>琥珀相</b> · AMBER',
      note: '交涉派遣體 / 土',
      alt: '萬能代理琥珀相，指腹輕觸耳翼通訊的特寫',
    },
  };

  /* ── 表單切換 ───────────────────────────── */
  const formButtons = $$('button[data-form]');
  function setForm(form) {
    if (!HERO[form]) return;
    document.documentElement.dataset.form = form;
    const hero = HERO[form];
    $('#hero-img').src = hero.img;
    $('#hero-img').alt = hero.alt;
    $('#hero-form-label').innerHTML = hero.label;
    $('.figcaption span:last-child').textContent = hero.note;
    formButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === form)));
    $$('.form-panel').forEach((p) => p.dataset.active = String(p.dataset.panel === form));
  }
  formButtons.forEach((b) => b.addEventListener('click', () => setForm(b.dataset.form)));

  /* ── 動作卡 ─────────────────────────────── */
  const grid = $('#action-grid');
  const filterBox = $('.filters');
  const cats = ['全部', ...new Set(actions.map((a) => a.cat))];
  let visible = [];
  let current = 0;

  function makeFilter(cat) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'filter';
    b.dataset.cat = cat;
    b.textContent = cat;
    b.setAttribute('aria-pressed', String(cat === '全部'));
    b.addEventListener('click', () => {
      filterBox.querySelectorAll('.filter').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      applyFilter(cat);
    });
    return b;
  }
  cats.forEach((c) => filterBox.appendChild(makeFilter(c)));

  function applyFilter(cat) {
    visible = cat === '全部' ? actions.slice() : actions.filter((a) => a.cat === cat);
    grid.innerHTML = '';
    visible.forEach((a, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'action-card';
      card.dataset.id = a.id;
      card.style.setProperty('--i', i);
      card.setAttribute('aria-label', `檢視動作 ${a.name}，${a.cat}，${a.cycle}`);

      const media = document.createElement('span');
      media.className = 'action-media';
      const img = document.createElement('img');
      img.src = a.source + ASSET_V;
      img.alt = `${a.name}：${a.notice}`;
      img.loading = 'lazy';
      img.decoding = 'async';
      if (a.fit === 'contain') img.className = 'fit-contain';
      media.appendChild(img);

      const flag = document.createElement('span');
      flag.className = 'form-flag';
      flag.textContent = a.form === 'both' ? '雙相' : a.form === 'amber' ? '琥珀相' : '白銀相';
      media.appendChild(flag);

      const body = document.createElement('span');
      body.className = 'action-body';
      const h3 = document.createElement('h3');
      h3.textContent = a.name;
      const meta = document.createElement('span');
      meta.className = 'meta';
      const cat = document.createElement('span');
      cat.textContent = a.cat;
      const id = document.createElement('code');
      id.textContent = a.id;
      meta.append(cat, id);
      body.append(h3, meta);

      card.append(media, body);
      card.addEventListener('click', () => openAt(i));
      grid.appendChild(card);
    });
  }
  applyFilter('全部');

  /* ── 動作對話框 ─────────────────────────── */
  const dlg = $('#action-dialog');
  const img = $('#dialog-img');

  function openAt(i) {
    current = (i + visible.length) % visible.length;
    const a = visible[current];
    img.src = a.source + ASSET_V;
    img.alt = `${a.name}，${a.notice}`;
    img.className = a.fit === 'contain' ? 'fit-contain' : '';
    $('#dialog-cat').textContent = `${a.cat} · ${a.en}`;
    $('#action-dialog-title').textContent = a.name;
    $('#dialog-en').textContent = a.id;
    $('#dialog-cycle').textContent = a.cycle;
    $('#dialog-trigger').textContent = a.trigger;
    $('#dialog-form').textContent = a.form === 'both' ? '白銀／琥珀通用' : a.form === 'amber' ? '琥珀相' : '白銀相';
    $('#dialog-source').textContent = a.source.split('/').pop();
    $('#dialog-notice').textContent = a.notice;
    if (!dlg.open) dlg.showModal();
    document.body.classList.add('dialog-open');
  }

  $('#dialog-close').addEventListener('click', () => dlg.close());
  $('#dialog-prev').addEventListener('click', () => openAt(current - 1));
  $('#dialog-next').addEventListener('click', () => openAt(current + 1));
  dlg.addEventListener('close', () => document.body.classList.remove('dialog-open'));
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); openAt(current + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); openAt(current - 1); }
  });

  /* ── 節奏表 ─────────────────────────────── */
  const tbody = $('#action-table');
  actions.forEach((a) => {
    const tr = document.createElement('tr');
    const cells = [a.id, a.name, a.cat, a.loop ? a.cycle : a.cycle.replace(' 單次', ''), a.trigger];
    cells.forEach((text, i) => {
      const td = document.createElement(i === 0 ? 'th' : 'td');
      if (i === 0) td.scope = 'row';
      if (i === 0) td.className = 'mono';
      td.textContent = text;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  /* ── 提示詞複製 ─────────────────────────── */
  const copyBtn = $('#copy-prompt');
  copyBtn.addEventListener('click', async () => {
    const text = $('#prompt-text').textContent;
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    copyBtn.textContent = '已複製 ✓';
    setTimeout(() => { copyBtn.textContent = '複製提示詞'; }, 1800);
  });

  /* ── 進場 ───────────────────────────────── */
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.reveal').forEach((el) => io.observe(el));
  } else {
    $$('.reveal').forEach((el) => el.classList.add('is-in'));
  }
})();