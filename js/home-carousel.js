(() => {
  const frames=[
    {
        "src": "images/projects/full/01-reflection-mirror-blur.jpg",
        "label": "From Fatherhood",
        "alt": "A warm, blurred reflection of a father with his camera beside his child.",
        "href": "fatherhood.html",
        "small": "images/projects/thumbs/01-reflection-mirror-blur-thumb.jpg"
    },
    {
        "src": "images/projects/observation/full/observation-01-yellow-helmets.jpg",
        "label": "From Observation",
        "alt": "Two people in yellow helmets riding a motorcycle past pedestrians.",
        "pos": "var(--observation-position, 49% 44%)",
        "href": "observation.html",
        "small": "images/projects/observation/thumb/observation-01-yellow-helmets-thumb.jpg"
    },
    {
        "src": "images/projects/labor-creates/full/17-man-walking-past-delivery-truck.jpg",
        "label": "From Labor Creates",
        "alt": "A man walks with his head down in front of a delivery truck, with two people in red shirts behind him.",
        "pos": "50% 42%",
        "href": "labor-creates.html",
        "small": "images/projects/labor-creates/thumbs/17-man-walking-past-delivery-truck-thumb.jpg"
    },
    {
        "src": "images/portraits/large/portrait-1.jpg",
        "label": "From Portraits",
        "alt": "A portrait of a person in a patterned cap beside a red neon sign.",
        "pos": "55% 42%",
        "href": "portraits.html",
        "small": "images/portraits/thumb/portrait-thumb-1.jpg"
    },
    {
        "src": "images/events/oxy-2018/large/oxy-2018-01.jpg",
        "label": "From Events",
        "alt": "A smiling guest in conversation at Occidental College\u2019s reception.",
        "pos": "var(--events-position, 50% 43%)",
        "href": "occidental-college.html",
        "preload": true
    }
];
  const hero = document.querySelector('.cover');
  const cover = hero.querySelector('.cover-pictures');
  const story = hero.querySelector('#cover-story');
  const button = hero.querySelector('#motion-toggle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = matchMedia('(max-width: 680px) and (max-resolution: 2dppx)');
  const dwell = 5000, duration = 1600;

  // Reserve the same space for the face on Portraits throughout the loop.
  // Measure the rendered controls, including wrapping, larger text and insets.
  const portrait = matchMedia('(max-width: 760px) and (orientation: portrait)');
  const type = hero.querySelector('.cover-type');
  const title = type.querySelector('h1');
  const line = type.querySelector('.cover-line');
  const controls = type.querySelector('.cover-bottom');

  function fitTitle() {
    hero.classList.remove('is-compact');
    hero.style.removeProperty('--tight-label');
    hero.style.removeProperty('--tight-title');
    if (!portrait.matches) {
      hero.style.removeProperty('--controls-extra');
      hero.style.removeProperty('--inset-trim');
      return;
    }

    // Undo any previous accommodation before measuring the 2400 x 1601 crop.
    const box = cover.getBoundingClientRect();
    const trim = parseFloat(hero.style.getPropertyValue('--inset-trim')) || 0;
    const extra = parseFloat(hero.style.getPropertyValue('--controls-extra')) || 0;
    const height = box.height + trim;
    const scaledHeight = box.width * 1601 / 2400;
    const full = Math.max(height, scaledHeight);
    const lip = box.top + (height - full) * .42 + full * .70;
    const lineTop = () => line.getBoundingClientRect().top - extra;
    const shortage = Math.max(0, lip - lineTop());
    const compact = title.getBoundingClientRect().top - extra < lip + 10 || shortage > 29;
    hero.classList.toggle('is-compact', compact);
    const needed = compact ? Math.max(0, lip - lineTop()) : shortage;
    const reduceTitle = compact ? Math.min(4, needed) : Math.max(0, needed - 15);
    const reduceLabel = compact ? Math.min(2, Math.max(0, needed - 4)) : Math.min(15, needed);
    hero.style.setProperty('--tight-title', reduceTitle + 'px');
    hero.style.setProperty('--tight-label', reduceLabel + 'px');

    // Use available inset space first. Only enlarged controls may need to scroll.
    const overflow = Math.max(0, Math.ceil(lip - lineTop() - .1));
    const inset = parseFloat(getComputedStyle(type).paddingBottom);
    const available = Math.max(0, Math.floor((height - scaledHeight) * .70));
    const recovered = inset > 6 ? Math.min(overflow, inset, available) : 0;
    const newTrim = Math.ceil(recovered / .70);
    if (newTrim !== trim) hero.style.setProperty('--inset-trim', newTrim + 'px');
    if (overflow - recovered !== extra) hero.style.setProperty('--controls-extra', overflow - recovered + 'px');
  }

  const resize = new ResizeObserver(fitTitle);
  resize.observe(cover);
  resize.observe(controls);
  resize.observe(type, {box: 'border-box'});
  window.addEventListener('resize', fitTitle);
  portrait.addEventListener('change', fitTitle);
  document.fonts.ready.then(fitTitle);

  let current = cover.querySelector('.cover-first');
  let index = 0, credited = 0;
  let incoming, fade, prepared, press;
  let timer, animationFrame, deadline, remaining = dwell, generation = 0;
  let paused = false, ready = false;
  const nextIndex = () => (index + 1) % frames.length;
  const canPlay = () => ready && !paused && !press && !motion.matches && !document.hidden;

  function label() {
    button.hidden = motion.matches;
    button.textContent = paused || motion.matches ? 'Play slideshow' : 'Pause slideshow';
  }

  function prepare(n) {
    if (prepared?.index === n) return prepared;
    const frame = frames[n];
    const photo = new Image();
    photo.alt = frame.alt;
    if (n === 0) photo.className = 'cover-first';
    else photo.style.objectPosition = frame.pos;
    photo.setAttribute('aria-hidden', 'true');
    photo.src = smallScreen.matches && frame.small ? frame.small : frame.src;
    prepared = {index: n, photo, decoded: photo.decode().then(() => true, () => false)};
    return prepared;
  }

  function suspend() {
    generation++;
    if (timer) {
      remaining = Math.max(0, deadline - performance.now());
      clearTimeout(timer);
      timer = null;
    }
    cancelAnimationFrame(animationFrame);
    if (fade && fade.playState !== 'finished') fade.pause();
  }

  function settle() {
    if (credited !== index) {
      current.remove();
      current = incoming;
      index = credited;
    } else {
      incoming.remove();
    }
    fade.cancel();
    fade = incoming = null;
    remaining = dwell;
  }

  function followFade() {
    if (!canPlay() || !fade) return;
    // Use the animation clock so pausing also pauses the credit handoff.
    if (credited === index && fade.currentTime >= duration / 2) {
      credited = nextIndex();
      story.textContent = frames[credited].label;
      story.setAttribute('href', frames[credited].href);
      current.setAttribute('aria-hidden', 'true');
      incoming.removeAttribute('aria-hidden');
    }
    if (fade.playState === 'finished') {
      settle();
      resume();
    } else {
      animationFrame = requestAnimationFrame(followFade);
    }
  }

  async function advance() {
    timer = null;
    remaining = 0;
    const turn = ++generation;
    const job = prepare(nextIndex());
    const decoded = await job.decoded;
    if (turn !== generation || !canPlay()) return;
    prepared = null;
    if (!decoded || !job.photo.complete || !job.photo.naturalWidth) {
      remaining = dwell;
      resume();
      return;
    }
    incoming = job.photo;
    cover.append(incoming);
    fade = incoming.animate([{opacity: 0}, {opacity: 1}], {
      duration, easing: 'ease-in-out', fill: 'forwards'
    });
    followFade();
  }

  function resume() {
    if (!canPlay() || timer) return;
    if (fade) {
      if (fade.playState !== 'finished') fade.play();
      followFade();
      return;
    }
    // Only Events gets a head start, during the five-second Portraits hold.
    if (frames[nextIndex()].preload) prepare(nextIndex());
    deadline = performance.now() + remaining;
    timer = setTimeout(advance, remaining);
  }

  function setPaused(value) {
    paused = value;
    label();
    if (paused) suspend();
    else resume();
  }

  // Keep the native anchor and its name intact through click, even if touch
  // activation arrives after pointerup. Never navigate from pointerdown.
  function release() {
    if (!press) return;
    press = null;
    resume();
  }
  document.addEventListener('pointerdown', event => {
    if (press?.up) release();
    if (press || !story.contains(event.target)) return;
    press = {id: event.pointerId, up: false};
    suspend();
  }, {capture: true, passive: true});
  document.addEventListener('pointercancel', event => {
    if (press?.id === event.pointerId) release();
  }, true);
  document.addEventListener('pointerup', event => {
    if (press?.id !== event.pointerId) return;
    press.up = true;
    if (!story.contains(document.elementFromPoint(event.clientX, event.clientY))) release();
  }, true);
  for (const event of ['click', 'auxclick']) {
    story.addEventListener(event, () => {
      const held = press;
      if (held) setTimeout(() => { if (press === held) release(); }, 0);
    });
  }
  document.addEventListener('keydown', () => { if (press?.up) release(); }, true);
  story.addEventListener('contextmenu', () => {
    setPaused(true);
    release();
  });
  story.addEventListener('focus', () => { if (!paused) setPaused(true); });
  button.addEventListener('click', () => {
    release();
    setPaused(!paused);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
    else resume();
  });
  motion.addEventListener('change', () => {
    suspend();
    if (motion.matches && fade) settle();
    label();
    resume();
  });
  label();
  fitTitle();
  current.decode().catch(() => {}).then(() => {
    ready = true;
    resume();
  });
})();
