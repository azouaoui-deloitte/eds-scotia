/**
 * Cuentas MX — small scoped interactions that aren't expressible via blocks:
 *  - "Cuentas que ya no se comercializan": prod renders this as a collapsible card
 *    (icon + bold label) that is CLOSED by default. The authored heading becomes the
 *    toggle; the authored icon image (paragraph right before the heading) is flagged for CSS.
 *  - Productos cards: blank authored paragraphs (&nbsp;) become `.mx-spacer` lines.
 * Scoped to the cuentas page sections only (no impact on other pages).
 */
export default function init(main) {
  // authored blank lines (prod bare &nbsp; between card items) get a margin-less spacer style
  main.querySelectorAll('.section.mx-l1-cuentas-features .mx-card-text > p').forEach((p) => {
    if (!p.children.length && p.textContent.replace(/\u00a0/g, '').trim() === '' && /\u00a0/.test(p.textContent)) {
      p.classList.add('mx-spacer');
    }
  });

  const sec = main.querySelector('.section.mx-l1-cuentas-legacy');
  if (!sec) return;
  const heading = sec.querySelector('h2');
  if (!heading || heading.dataset.mxToggle) return;
  heading.dataset.mxToggle = '1';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mx-legacy-toggle';
  while (heading.firstChild) btn.append(heading.firstChild);
  heading.append(btn);

  // the icon stays in place (keeps its UE instrumentation); CSS overlays it on the header
  const icoP = heading.previousElementSibling;
  if (icoP?.matches('p') && icoP.querySelector('img') && !icoP.textContent.trim()) {
    icoP.classList.add('mx-legacy-ico');
    sec.classList.add('mx-has-ico');
  }

  const setState = (open) => {
    sec.classList.toggle('mx-collapsed', !open);
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', () => setState(sec.classList.contains('mx-collapsed')));
  setState(false);
}
