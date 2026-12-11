(() => {
  const root = document.querySelector('.featured-games');
  const first = root.querySelector('.featured');
  const track = document.createElement('div');
  track.className = 'featured-track';
  const slides = [first];

  // Reuse the catalog artwork, links and descriptions.
  for (const slug of ['guildmaster_dungeons', 'oath-and-ember', 'deep-core']) {
    const card = document.querySelector('#games a[href="/games/' + slug + '/"]');
    if (!card) continue;
    const slide = first.cloneNode(true);
    const title = card.querySelector('h3').firstChild.textContent.trim();
    const image = card.querySelector('img').cloneNode();
    image.loading = 'eager';
    slide.querySelector('img').replaceWith(image);
    slide.querySelector('h2').textContent = title;
    slide.querySelector('p').textContent = card.querySelector('p').textContent;
    slide.querySelector('.featured-detail').textContent = card.querySelector('.category').textContent + ' · Plays in your browser';
    slide.querySelector('.button').firstChild.textContent = 'Play ' + title + ' ';
    slide.querySelector('.featured-art').setAttribute('aria-label', 'Play ' + title);
    slide.querySelectorAll('a').forEach(link => link.href = card.href);
    slides.push(slide);
  }
  if (slides.length < 2) return;
  track.append(...slides);
  const controls = document.createElement('div');
  controls.className = 'featured-controls';
  function control(label, icon, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.innerHTML = icon;
    button.onclick = action;
    controls.append(button);
    return button;
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let current = 0, timer, hovering = false;
  function schedule() {
    clearTimeout(timer);
    if (!paused && !hovering && !document.hidden && !track.contains(document.activeElement)) {
      timer = setTimeout(() => show(current + 1), 6000);
    }
  }
  function show(index) {
    current = (index + slides.length) % slides.length;
    track.style.transform = 'translateX(-' + current * 100 + '%)';
    slides.forEach((slide, i) => {
      slide.inert = i !== current;
      dots[i].setAttribute('aria-current', String(i === current));
    });
    schedule();
  }
  const arrow = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M13 4l-6 6 6 6"/></svg>';
  control('Previous game', arrow, () => show(current - 1));
  const dots = slides.map((slide, i) => control('Show ' + slide.querySelector('h2').textContent, '', () => show(i)));
  control('Next game', arrow, () => show(current + 1)).className = 'next-game';
  const toggle = control('Pause slideshow', '', () => setPaused(!paused));
  function setPaused(value) {
    paused = value;
    toggle.setAttribute('aria-label', paused ? 'Start slideshow' : 'Pause slideshow');
    toggle.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="' +
      (paused ? 'M3 1L15 8 3 15Z' : 'M3 2h3v12H3zM10 2h3v12h-3z') + '"/></svg>';
    schedule();
  }
  root.append(track, controls);
  root.addEventListener('pointerenter', e => { hovering = e.pointerType === 'mouse'; schedule(); });
  root.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  root.addEventListener('focusin', schedule);
  root.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => { if (motion.matches) setPaused(true); });
  setPaused(paused);
  show(0);
})();
