import { moveInstrumentation } from '../../scripts/scripts.js';

/* Scotiabank México cards (`mx-*` variants), one row per MX Card:
 *   [image (+alt)] [mobile image] [content: art picture + rich text] [style]
 * mx-hero: rotator slides; mx-tiles (+ mx-slider / mx-mosaic / mx-wide): photo tiles with a white
 * overlay; mx-keys (+ mx-keys-text): icon key points; mx-boxes / mx-notice: colour boxes;
 * mx-icons (+ mx-slider): white icon cards; mx-media: photo + coloured title; mx-feature: wide
 * photo + logo + copy card.
 * mx-tdc-picker: colored-header credit-card tiles; mx-rewards-calculator: ScotiaPesos form
 * (rates from authored item styles rate-*); mx-ribbon: hash / in-page product nav.
 * Styles: styles/mx.css (loaded on MX pages). */

const MOBILE = '(max-width: 768px)';

const SLIDERS = {
  'mx-hero': () => ({ items: 1, loop: true, dots: true }),
  'mx-tiles': (w) => (w < 576
    ? {
      items: 1, margin: 18, stagePadding: 40, center: true, loop: true,
    }
    : { items: 2, margin: 18 }),
  'mx-icons': (w) => (w < 600
    ? {
      items: 1, margin: 15, stagePadding: 20, padEnd: true,
    }
    : {
      items: 2, margin: 15, stagePadding: 40, padEnd: true,
    }),
};

const HDR_COLORS = {
  'hdr-teal': '#016d7c',
  'hdr-silver': '#a7a7ab',
  'hdr-gold': '#bf9958',
  'hdr-lavender': '#aea9d2',
  'hdr-pink': '#efa9cb',
  'hdr-sky': '#96d9f4',
};

const RATE_MAP = {
  'rate-005': 0.005,
  'rate-0075': 0.0075,
  'rate-010': 0.01,
  'rate-015': 0.015,
};

const cellPicture = (cell) => cell?.querySelector('picture');

function artDirected(desktop, mobile) {
  const img = desktop.querySelector('img');
  const picture = document.createElement('picture');
  const mImg = mobile?.querySelector('img');
  if (mImg) {
    const source = document.createElement('source');
    source.media = MOBILE;
    source.srcset = mImg.getAttribute('src');
    picture.append(source);
  }
  const out = document.createElement('img');
  out.src = img.getAttribute('src');
  out.alt = img.getAttribute('alt') || '';
  out.loading = 'eager';
  moveInstrumentation(img, out);
  picture.append(out);
  return picture;
}

function decorateText(text, block) {
  const first = text.firstElementChild;
  // eyebrow / descriptor: a plain first paragraph followed by the heading
  if (first?.tagName === 'P' && !first.querySelector('a, picture') && first.nextElementSibling?.matches('h1, h2, h3, h4')) {
    first.classList.add('mx-eyebrow');
  }
  if (block.classList.contains('mx-hero')) text.querySelector('h1 + p, h2 + p')?.classList.add('mx-intro');
  // promo slider tiles: prod's caption is an inline span on the overlay's line box
  if (block.classList.contains('mx-slider') && block.classList.contains('mx-tiles')) {
    text.querySelectorAll(':scope > p:not(.button-wrapper, .mx-eyebrow)').forEach((p) => {
      if (p.querySelector('picture')) return;
      const span = document.createElement('span');
      span.className = 'mx-caption';
      span.append(...p.childNodes);
      p.append(span);
    });
  }
  // a link on its own paragraph without bold / italic stays a text link (arrow in mx-icons)
  text.querySelectorAll('p > a:only-child:not(.button)').forEach((a) => {
    if (a.parentElement.textContent.trim() === a.textContent.trim()) a.parentElement.classList.add('mx-link');
  });
}

function parseFlags(styleCell) {
  const raw = styleCell?.querySelector('li')
    ? [...styleCell.querySelectorAll('li')].map((x) => x.textContent)
    : (styleCell?.textContent || '').split(/[\s,]+/);
  return raw.map((f) => f.trim().toLowerCase()).filter(Boolean);
}

function buildCard(row, index, block) {
  const li = document.createElement('li');
  li.className = `mx-card mx-n${index + 1}`;
  moveInstrumentation(row, li);
  const cells = [...row.children];
  const byProp = (prop) => cells.find((c) => c.querySelector(`[data-aue-prop="${prop}"], [data-richtext-prop="${prop}"]`));
  const imageCell = byProp('image') || cells[0];
  const mobileCell = byProp('imageMobile') || cells[1];
  const contentCell = byProp('content_text') || byProp('content_art') || cells[2];
  const styleCell = cells.find((c) => c.querySelector('[data-aue-prop="style"]') || c.dataset.aueProp === 'style') || cells[3];

  const flags = parseFlags(styleCell);
  flags.filter((f) => /^[a-z0-9.-]+$/.test(f)).forEach((f) => li.classList.add(`mx-${f}`));

  const rateFlag = flags.find((f) => RATE_MAP[f] != null);
  if (rateFlag) li.dataset.rate = String(RATE_MAP[rateFlag]);

  const hdrFlag = flags.find((f) => HDR_COLORS[f]);
  if (hdrFlag) li.dataset.hdr = HDR_COLORS[hdrFlag];

  const inner = document.createElement('div');
  inner.className = 'mx-card-inner';

  const desktop = cellPicture(imageCell);
  if (desktop) {
    const media = document.createElement('div');
    media.className = 'mx-card-media';
    media.append(artDirected(desktop, cellPicture(mobileCell)));
    const mob = cellPicture(mobileCell);
    if (mob) {
      mob.hidden = true;
      media.append(mob);
    }
    inner.append(media);
  }

  const body = document.createElement('div');
  body.className = 'mx-card-body';
  let text = document.createElement('div');
  if (contentCell) {
    const artP = [...contentCell.children].find((el) => el.matches('p') && el.querySelector('picture') && !el.textContent.trim());
    if (artP) {
      artP.className = 'mx-card-art';
      body.append(artP);
    }
    const only = contentCell.children.length === 1 ? contentCell.firstElementChild : null;
    if (only?.tagName === 'DIV') text = only;
    else while (contentCell.firstChild) text.append(contentCell.firstChild);
  }
  text.classList.add('mx-card-text');
  decorateText(text, block);
  body.prepend(text);
  if (block.classList.contains('mx-hero') && body.querySelector('.mx-card-art')) li.classList.add('mx-has-art');
  else {
    const art = body.querySelector('.mx-card-art');
    if (art) text.prepend(art);
  }
  inner.append(body);
  li.append(inner);
  return li;
}

/** Colored TDC product tiles — header band + body with tags/list/CTA */
function enhanceTdcPicker(block, ul) {
  ul.querySelectorAll('.mx-card').forEach((li) => {
    const media = li.querySelector('.mx-card-media');
    const text = li.querySelector('.mx-card-text');
    const header = document.createElement('div');
    header.className = 'mx-tdc-header';
    if (li.dataset.hdr) header.style.backgroundColor = li.dataset.hdr;
    if (media) header.append(media);
    // keep title inside header when it's the first heading
    const h = text?.querySelector(':scope > h2, :scope > h3, :scope > h4');
    if (h) {
      const titleWrap = document.createElement('p');
      titleWrap.className = 'mx-tdc-title';
      titleWrap.append(h);
      header.append(titleWrap);
    }
    const inner = li.querySelector('.mx-card-inner');
    inner?.prepend(header);
    // first link that looks like a tag (short, not button, before the list) → pill; move it into
    // the body so it can straddle the header/body boundary (prod .pc--tag). Only one per card.
    const body = li.querySelector('.mx-card-body');
    const tagP = [...(text?.querySelectorAll('p > a:not(.button)') || [])]
      .map((a) => a.parentElement)
      .find((p) => p && p.textContent.trim() === p.querySelector('a').textContent.trim()
        && p.textContent.trim().length < 40);
    if (tagP) {
      tagP.classList.add('mx-tdc-tag');
      body?.prepend(tagP);
    }
    text?.querySelectorAll('ul').forEach((u) => u.classList.add('mx-tdc-list'));
  });
}

/** Seguros tabs: ribbon links map 1:1 to .mx-tab-panel sections (AEM strips empty anchor ids). */
function activateSegurosTab(ul, hrefOrIndex) {
  const links = [...ul.querySelectorAll('.mx-ribbon-link')];
  const panels = [...document.querySelectorAll('main .section.mx-tab-panel')];
  if (!panels.length) return false;
  let idx = typeof hrefOrIndex === 'number'
    ? hrefOrIndex
    : links.findIndex((a) => a.getAttribute('href') === hrefOrIndex
      || a.getAttribute('href')?.endsWith(hrefOrIndex));
  if (idx < 0) idx = 0;
  panels.forEach((s, i) => s.classList.toggle('mx-tab-active', i === idx));
  links.forEach((a, i) => a.classList.toggle('is-active', i === idx));
  return true;
}

/** Resolve a ribbon hash to its in-page product section. AEM/EDS regenerates
 * heading ids from text (e.g. #tdc → id="tarjetas-de-cr-dito"), so prefer the
 * stable section anchor style (mx-l1-anchor-<slug>), then fall back to DOM order. */
function resolveAnchorTarget(href, index) {
  const hash = (href || '').replace(/^#/, '');
  const anchors = [...document.querySelectorAll('main .section[class*="mx-l1-anchor-"]')];
  if (hash) {
    const byId = document.getElementById(hash);
    if (byId) return byId.closest('.section') || byId;
    const byClass = anchors.find((s) => s.classList.contains(`mx-l1-anchor-${hash}`));
    if (byClass) return byClass;
  }
  return anchors[index] || null;
}

/** Ribbon hash nav — each card is one tab link */
function enhanceRibbon(block, ul) {
  ul.classList.add('mx-ribbon-list');
  const sec = block.closest('.section');
  const isTabs = sec?.classList.contains('mx-l1-seguros-tabs')
    || sec?.classList.contains('mx-l1-cuentas-tabs')
    || sec?.classList.contains('mx-l1-tabbed');
  const entries = [];
  const setActive = (btn) => ul.querySelectorAll('.mx-ribbon-link')
    .forEach((x) => x.classList.toggle('is-active', x === btn));
  ul.querySelectorAll('.mx-card').forEach((li, index) => {
    const a = li.querySelector('a[href]');
    const rawLabel = (a ? a.innerHTML : (li.querySelector('.mx-card-text')?.innerHTML || '')).trim();
    // Keep authored <br> (prod tab labels wrap to 2 lines); strip any other markup.
    const label = rawLabel.replace(/<(?!\/?br\s*\/?>)[^>]*>/gi, '').replace(/\s+/g, ' ').trim();
    const href = a?.getAttribute('href') || '#';
    const btn = document.createElement('a');
    btn.className = 'mx-ribbon-link';
    btn.href = href;
    btn.innerHTML = label;
    if (li.classList.contains('mx-active')) btn.classList.add('is-active');
    btn.addEventListener('click', (e) => {
      if (isTabs) {
        e.preventDefault();
        activateSegurosTab(ul, index);
        if (href.startsWith('#')) window.history.replaceState(null, '', href);
        return;
      }
      // In-page hash nav: the authored hash rarely equals the EDS heading id, so
      // resolve + scroll to the section ourselves and keep the hash in the URL.
      if (href.startsWith('#')) {
        const target = resolveAnchorTarget(href, index);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          window.history.replaceState(null, '', href);
        }
      }
      setActive(btn);
    });
    li.replaceChildren(btn);
    entries.push({ btn, index, href });
  });
  // sync active from hash (+ show matching tab panel)
  const sync = () => {
    const { hash } = window.location;
    if (isTabs) {
      if (hash) activateSegurosTab(ul, hash);
      else activateSegurosTab(ul, 0);
      return;
    }
    if (!hash) return;
    const match = entries.find((en) => en.href === hash || en.href.endsWith(hash));
    if (match) {
      setActive(match.btn);
      resolveAnchorTarget(match.href, match.index)?.scrollIntoView({ block: 'start' });
    }
  };
  window.addEventListener('hashchange', sync);
  sync();
  // Scrollspy — highlight the ribbon link whose section is at the top of the view
  if (!isTabs) {
    const spies = entries
      .map((en) => ({ en, target: resolveAnchorTarget(en.href, en.index) }))
      .filter((s) => s.target);
    if (spies.length) {
      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          const line = window.scrollY + window.innerHeight * 0.25;
          let current = spies[0];
          spies.forEach((s) => {
            if (s.target.getBoundingClientRect().top + window.scrollY <= line) current = s;
          });
          setActive(current.en.btn);
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  }
}

/** ScotiaRewards calculator — rates authored on items; UI built once from content */
function enhanceRewardsCalculator(block, ul) {
  const options = [...ul.querySelectorAll('.mx-card')].map((li) => {
    const label = (li.querySelector('h3, h4, p, .mx-card-text')?.textContent || '').trim().split('\n')[0].trim();
    const rate = parseFloat(li.dataset.rate || '0.005');
    return { label, rate };
  }).filter((o) => o.label);

  const form = document.createElement('div');
  form.className = 'mx-rewards-form';
  // Prod places the "Calcula cuántos ScotiaPesos…" copy inside the white calculator card.
  // It is authored as the last plain paragraph before this block (UE-editable); relocate it.
  const prevWrap = block.closest('.cards-wrapper')?.previousElementSibling
    || block.parentElement?.previousElementSibling;
  const introP = prevWrap && prevWrap.matches('.default-content-wrapper, div')
    ? [...prevWrap.querySelectorAll(':scope > p')].reverse()
      .find((p) => !p.querySelector('a') && p.textContent.trim().length > 20)
    : null;
  form.innerHTML = `
    <div class="mx-rewards-fields">
      <div class="mx-rewards-field">
        <label for="mx-rewards-monto">Monto de compra anual</label>
        <div class="mx-rewards-monto-row"><span class="mx-rewards-currency">$</span>
          <input id="mx-rewards-monto" class="mx-rewards-input" type="text" inputmode="decimal" maxlength="8" placeholder="00.0" autocomplete="off">
        </div>
      </div>
      <div class="mx-rewards-field">
        <label for="mx-rewards-tasa">Elige tu tarjeta</label>
        <select id="mx-rewards-tasa" class="mx-rewards-select"></select>
      </div>
    </div>
    <p class="mx-rewards-actions"><button type="button" class="mx-rewards-calc button secondary">Calcular ScotiaPesos</button></p>
    <div class="mx-rewards-result">
      <label for="mx-rewards-puntos">ScotiaPesos acumulados:</label>
      <input id="mx-rewards-puntos" class="mx-rewards-output" type="text" readonly value="" placeholder="0">
    </div>`;

  const select = form.querySelector('#mx-rewards-tasa');
  options.forEach((o) => {
    const opt = document.createElement('option');
    opt.value = String(o.rate);
    opt.textContent = o.label;
    select.append(opt);
  });

  const monto = form.querySelector('#mx-rewards-monto');
  monto.addEventListener('input', () => {
    monto.value = monto.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
  });

  form.querySelector('.mx-rewards-calc').addEventListener('click', () => {
    const m = parseFloat(monto.value);
    const t = parseFloat(select.value);
    if (Number.isNaN(m)) {
      // eslint-disable-next-line no-alert
      alert('Por favor ingresa un valor numérico.');
      return;
    }
    const puntos = m * t;
    form.querySelector('#mx-rewards-puntos').value = String(Math.floor(puntos * 10) / 10);
  });

  // keep authored cards for UE editing (hidden visually, still in DOM for instrumentation)
  ul.hidden = true;
  ul.setAttribute('aria-hidden', 'true');
  if (introP) {
    introP.classList.add('mx-rewards-intro');
    form.prepend(introP);
  }
  block.append(form);
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'mx-list';
  [...block.children].forEach((row, index) => {
    ul.append(buildCard(row, index, block));
  });
  block.replaceChildren(ul);

  if (block.classList.contains('mx-tdc-picker')) enhanceTdcPicker(block, ul);
  if (block.classList.contains('mx-ribbon')) enhanceRibbon(block, ul);
  if (block.classList.contains('mx-rewards-calculator')) enhanceRewardsCalculator(block, ul);
  /* eslint-disable no-use-before-define -- hoisted fns defined below */
  if (block.classList.contains('mx-marquee')) enhanceMarquee(block, ul);
  if (block.classList.contains('mx-products') || block.classList.contains('mx-media')) {
    enhanceProducts(block, ul);
  }

  // Equalize card heights per visual row for L1 product / TDC / keys / boxes (±0 within row)
  // Skip mx-media (seguros) and TDC secondary bands (nth-child density) — don't force equal heights
  const skipEqualize = block.classList.contains('mx-media')
    || block.closest('.section')?.classList.contains('mx-l1-seguros')
    || block.closest('.section')?.classList.contains('mx-l1-bands')
    || block.closest('.section')?.classList.contains('mx-l1-cuentas-bands')
    || block.closest('.section')?.classList.contains('mx-l1-cuentas-account');
  if (!skipEqualize && (block.classList.contains('mx-tdc-picker')
    || block.classList.contains('mx-keys')
    || block.classList.contains('mx-boxes')
    || block.classList.contains('mx-feature')
    || block.classList.contains('mx-products')
    || (block.closest('.section')?.classList.contains('mx-l1-products')
      && !block.classList.contains('mx-media'))
    || block.classList.contains('mx-tiles'))) {
    equalizeCardRows(ul);
    window.addEventListener('resize', () => equalizeCardRows(ul), { passive: true });
  }
  /* eslint-enable no-use-before-define */

  const slider = Object.keys(SLIDERS).find((k) => block.classList.contains(k)
    && (k === 'mx-hero' || block.classList.contains('mx-slider')));
  if (slider) {
    import('../../scripts/mx-carousel.js').then((m) => m.default(block, ul, SLIDERS[slider]));
  }
}

/** L1 product cards — whole-card click + ensure arrow CTA is present */
function enhanceProducts(block, ul) {
  ul.querySelectorAll('.mx-card').forEach((li) => {
    // Prefer dedicated CTA; fall back to last empty / aria link in the card
    let cta = li.querySelector('.mx-card-cta a[href], p.mx-link a[href]');
    if (!cta) {
      const links = [...li.querySelectorAll('a[href]')];
      cta = links.reverse().find((a) => !a.classList.contains('button') && !(a.textContent || '').trim())
        || links[0];
    }
    const href = cta?.getAttribute('href');
    if (!href || href === '#') return;
    if (cta) {
      cta.classList.remove('button', 'primary', 'secondary');
      if (!cta.getAttribute('aria-label')) cta.setAttribute('aria-label', 'Conoce más');
      cta.parentElement?.classList.add('mx-card-cta');
    }
    li.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      window.location.href = href;
    });
    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        window.location.href = href;
      }
    });
    li.tabIndex = 0;
    li.setAttribute('role', 'link');
  });
}

/** Infinite illustration marquee (ScotiaRewards strip) — duplicates track for CSS -50% loop */
function enhanceMarquee(block, ul) {
  const track = document.createElement('div');
  track.className = 'mx-marquee-track';
  const imgs = [...ul.querySelectorAll('.mx-card-media img, .mx-card img')];
  const sources = imgs.map((img) => img.getAttribute('src')).filter(Boolean);
  if (!sources.length) return;
  const build = () => {
    sources.forEach((src) => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.className = 'mx-marquee-image';
      img.setAttribute('aria-hidden', 'true');
      track.append(img);
    });
  };
  build();
  build(); // duplicate for seamless -50% translate loop
  ul.hidden = true;
  ul.setAttribute('aria-hidden', 'true');
  const wrap = document.createElement('div');
  wrap.className = 'mx-marquee-carousel';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.append(track);
  block.append(wrap);
}

function equalizeCardRows(ul) {
  const cards = [...ul.querySelectorAll(':scope > .mx-card')];
  if (cards.length < 2) return;

  const apply = () => {
    cards.forEach((c) => { c.style.minHeight = ''; });
    // Group by visual row with ±3px tolerance (zoom / subpixel)
    const items = cards.map((c) => ({ c, top: c.getBoundingClientRect().top }));
    items.sort((a, b) => a.top - b.top);
    const rows = [];
    items.forEach((item) => {
      const row = rows.find((r) => Math.abs(r.top - item.top) <= 3);
      if (row) row.cards.push(item.c);
      else rows.push({ top: item.top, cards: [item.c] });
    });
    rows.forEach((row) => {
      if (row.cards.length < 2) return;
      const max = Math.max(...row.cards.map((c) => c.getBoundingClientRect().height));
      // Honour CSS min-height (e.g. tablet keys 113px) when larger than content
      const cssMin = Math.max(
        ...row.cards.map((c) => parseFloat(getComputedStyle(c).minHeight) || 0),
      );
      const target = Math.ceil(Math.max(max, cssMin));
      row.cards.forEach((c) => {
        const mh = getComputedStyle(c).maxHeight;
        if (mh && mh !== 'none' && parseFloat(mh) > 0) return;
        c.style.minHeight = `${target}px`;
      });
    });
  };

  requestAnimationFrame(apply);
  // Re-run after images settle (lazy / late decode changes heights)
  const imgs = [...ul.querySelectorAll('img')];
  let pending = imgs.filter((img) => !img.complete).length;
  if (pending) {
    imgs.forEach((img) => {
      if (img.complete) return;
      const done = () => { pending -= 1; if (pending <= 0) requestAnimationFrame(apply); };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }
  setTimeout(() => requestAnimationFrame(apply), 400);
}
