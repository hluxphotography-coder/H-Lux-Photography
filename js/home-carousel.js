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
        "src": "images/still-life/dr-martens/large/dr-martens-03.jpg",
        "label": "From Still Life",
        "alt": "Yellow welt stitching runs diagonally between black leather and the ridged sole of a boot.",
        "pos": "50% 48%",
        "href": "dr-martens.html",
        "layer": "cover-still-life",
        "preload": "fade"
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

  let current = cover.querySelector('.cover-first');
  let index = 0, credited = 0;
  let incoming, fade, prepared, press;
  let timer, animationFrame, deadline, remaining = dwell, generation = 0;
  let paused = false, ready = false;
  const nextIndex = () => (index + 1) % frames.length;
  // Use the motion state applied by label() so a fade and its credit stop together.
  const canPlay = () => ready && !paused && !press && !button.hidden && !document.hidden;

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
    // Fade the Still Life contrast layer and its image as a single slide.
    const slide = frame.layer ? document.createElement('div') : photo;
    if (frame.layer) {
      slide.className = frame.layer;
      slide.append(photo);
    }
    slide.setAttribute('aria-hidden', 'true');
    photo.src = smallScreen.matches && frame.small ? frame.small : frame.src;
    prepared = {index: n, photo, slide, decoded: photo.decode().then(() => true, () => false)};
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
    incoming = job.slide;
    cover.append(incoming);
    fade = incoming.animate([{opacity: 0}, {opacity: 1}], {
      duration, easing: 'ease-in-out', fill: 'forwards'
    });
    // Give the full-size macro the extra 1.6 seconds of Observation's fade.
    const following = (job.index + 1) % frames.length;
    if (frames[following].preload === 'fade') prepare(following);
    followFade();
  }

  function resume() {
    if (!canPlay() || timer) return;
    if (fade) {
      if (fade.playState !== 'finished') fade.play();
      followFade();
      return;
    }
    // Reuse a pending download or start preparing Events during Portraits.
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
  current.decode().catch(() => {}).then(() => {
    ready = true;
    resume();
  });
})();
