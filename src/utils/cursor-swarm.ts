export function startCursorSwarm(host: HTMLElement) {
  const canvas = host.querySelector('canvas');
  const context = canvas?.getContext('2d');
  if (!canvas || !context) return;
  const motion = matchMedia('(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)');
  const pointer = document.createElement('span');
  pointer.className = 'portfolio-pointer';
  pointer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(pointer);
  const symbols = { default: '•', link: '↗', project: '↗', drag: '↔' };
  let frame = 0;
  let played = false;
  let visible = false;

  const stop = () => {
    cancelAnimationFrame(frame);
    context.clearRect(0, 0, canvas.width, canvas.height);
  };

  const assemble = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    const width = host.clientWidth;
    const height = host.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const started = performance.now();
    const draw = (now: number) => {
      const progress = Math.min((now - started) / 1200, 1);
      context.clearRect(0, 0, width, height);
      if (!motion.matches || !visible || document.hidden) return;
      for (let i = 0; i < 5; i++) {
        const approach = Math.min(progress / .55, 1);
        const exit = Math.max((progress - .65) / .35, 0);
        const angle = i * Math.PI * 2 / 5;
        const distance = (1 - approach) ** 2 * Math.min(width * .34, 220) + exit * 75;
        const x = width / 2 + (i - 2) * 23 + Math.cos(angle) * distance;
        const y = height * .71 + Math.sin(angle) * distance;
        context.globalAlpha = Math.sin(Math.PI * progress) * .78;
        context.fillStyle = i % 2 === 0 ? '#dbe2ff' : '#fff';
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + 13, y + 8);
        context.lineTo(x + 7, y + 9);
        context.lineTo(x + 4, y + 15);
        context.closePath();
        context.fill();
      }
      if (progress < 1) frame = requestAnimationFrame(draw);
      else stop();
    };
    frame = requestAnimationFrame(draw);
  };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) stop();
    if (visible && motion.matches && !played) {
      played = true;
      assemble();
    }
  }, { threshold: .45 }).observe(host);
  motion.addEventListener('change', () => {
    pointer.hidden = true;
    if (!motion.matches) stop();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); pointer.hidden = true; } });
  pointer.hidden = true;
  document.addEventListener('pointermove', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!motion.matches || event.pointerType !== 'mouse' || !target || target.closest('input, textarea, select, [contenteditable]')) {
      pointer.hidden = true;
      return;
    }
    const mode = target.closest<HTMLElement>('[data-cursor]')?.dataset.cursor;
    const state = mode === 'project' || mode === 'drag' ? mode : target.closest('a, button, summary') ? 'link' : 'default';
    pointer.hidden = false;
    pointer.dataset.state = state;
    pointer.textContent = symbols[state];
    pointer.style.translate = `${event.clientX + 13}px ${event.clientY + 13}px`;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.hidden = true; });
}
