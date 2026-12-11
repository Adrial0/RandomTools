(() => {
  const root = document.querySelector('.featured-games');
  const games = ['bramblebound', 'guildmaster_dungeons', 'oath-and-ember', 'deep-core'];
  const slides = games.map(slug => document.querySelector('#games a[href="/games/' + slug + '/"]'))
    .filter(Boolean).map(card => card.cloneNode(true));
  if (slides.length < 2) return;
  for (const card of slides) {
    card.querySelector('img').loading = 'eager';
    card.querySelector('.card-action').remove();
  }
  root.innerHTML = `
    <div class="feature-heading">
      <h2>Featured games</h2>
      <button class="rotation"></button>
      <a href="#games">All games <span aria-hidden="true">→</span></a>
    </div>
    <div class="feature-window"><div class="featured-track"></div></div>
    <button class="previous-game" aria-label="Previous game"></button>
    <div class="feature-dots"></div>
    <button class="next-game" aria-label="Next game"></button>`;
  const track = root.querySelector('.featured-track');
  const toggle = root.querySelector('.rotation');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0, paused = motion.matches, hovering = false, timer, animation;
  const dots = slides.map((card, i) => {
    const dot = document.createElement('button');
    dot.setAttribute('aria-label', 'Show ' + card.querySelector('h3').firstChild.textContent.trim());
    dot.onclick = () => show(i);
    root.querySelector('.feature-dots').append(dot);
    return dot;
  });
  function schedule() {
    clearTimeout(timer);
    if (!paused && !hovering && !document.hidden && !track.contains(document.activeElement)) {
      timer = setTimeout(() => show(current + 1), 6000);
    }
  }
  function updateVisible() {
    const count = Number(getComputedStyle(track).getPropertyValue('--visible'));
    slides.forEach((card, i) => {
      card.inert = (i - current + slides.length) % slides.length >= count;
      dots[i].setAttribute('aria-current', String(i === current));
    });
  }
  function show(index) {
    const next = (index + slides.length) % slides.length;
    if (next === current) return;
    animation?.finish();
    const distance = (next - current + slides.length) % slides.length;
    const old = slides[current];
    current = next;
    track.replaceChildren(...slides.slice(current), ...slides.slice(0, current));
    updateVisible();
    if (!motion.matches) {
      const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
      const forward = distance === 1;
      if (forward) {
        // Keep the outgoing card visible until it clears the left edge.
        const outgoing = old.cloneNode(true);
        outgoing.inert = true;
        outgoing.classList.add('outgoing');
        track.append(outgoing);
      }
      const from = forward ? { transform: 'translateX(' + step + 'px)' } :
        distance === slides.length - 1 ? { transform: 'translateX(-' + step + 'px)' } : { opacity: .35 };
      animation = track.animate([from, { transform: 'none', opacity: 1 }], {duration: 460, easing: 'cubic-bezier(.22,.75,.24,1)'});
      const ghost = track.querySelector('.outgoing');
      animation.onfinish = () => ghost?.remove();
    }
    schedule();
  }
  function setPaused(value) {
    paused = value;
    toggle.setAttribute('aria-label', paused ? 'Start slideshow' : 'Pause slideshow');
    toggle.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="' +
      (paused ? 'M3 1L15 8 3 15Z' : 'M3 2h3v12H3zM10 2h3v12h-3z') + '"/></svg>';
    schedule();
  }
  track.append(...slides);
  new ResizeObserver(updateVisible).observe(track);
  updateVisible();
  root.querySelector('.previous-game').onclick = () => show(current - 1);
  root.querySelector('.next-game').onclick = () => show(current + 1);
  toggle.onclick = () => setPaused(!paused);
  root.addEventListener('pointerenter', e => { hovering = e.pointerType === 'mouse'; schedule(); });
  root.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  root.addEventListener('focusin', schedule);
  root.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => { if (motion.matches) setPaused(true); });
  setPaused(paused);
})();
