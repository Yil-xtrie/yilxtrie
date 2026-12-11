const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle');
const nav = document.querySelector<HTMLElement>('#primary-nav');

function setMenu(open: boolean) {
  toggle?.setAttribute('aria-expanded', String(open));
  toggle?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  nav?.classList.toggle('open', open);
}

toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
nav?.addEventListener('click', event => { if ((event.target as Element).closest('a')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});
document.documentElement.classList.add('has-js');

const loadMore = document.querySelector<HTMLButtonElement>('[data-load-projects]');
const tiles = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-project-list] > a'));
if (loadMore && tiles.length > 4) {
  let shown = 4;
  tiles.slice(shown).forEach(tile => { tile.hidden = true; });
  loadMore.hidden = false;
  loadMore.addEventListener('click', () => {
    const firstNew = tiles[shown];
    tiles.slice(shown, shown + 4).forEach(tile => { tile.hidden = false; });
    shown += 4;
    loadMore.hidden = shown >= tiles.length;
    firstNew?.focus({ preventScroll: true });
  });
}

for (const carousel of document.querySelectorAll<HTMLElement>('[data-carousel]')) {
  const track = carousel.querySelector<HTMLElement>('.carousel-track');
  const previous = carousel.querySelector<HTMLButtonElement>('[data-direction="-1"]');
  const next = carousel.querySelector<HTMLButtonElement>('[data-direction="1"]');
  if (!track || !previous || !next) continue;
  const controls = () => {
    previous.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
  };
  const advance = (direction: number) => {
    const card = track.firstElementChild;
    if (!card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: reduced.matches ? 'instant' : 'smooth' });
  };
  previous.addEventListener('click', () => advance(-1));
  next.addEventListener('click', () => advance(1));
  track.addEventListener('scroll', controls, { passive: true });
  new ResizeObserver(controls).observe(track);
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    advance(event.key === 'ArrowRight' ? 1 : -1);
  });
  controls();
}

if (!reduced.matches) {
  void import('./reveal').then(({ startReveals }) => startReveals());
}
const swarm = document.querySelector<HTMLElement>('[data-cursor-swarm]');
if (swarm) void import('./cursor-swarm').then(({ startCursorSwarm }) => startCursorSwarm(swarm));
