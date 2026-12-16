(() => {
  const frames=[
    {
        "src": "images/projects/full/01-reflection-mirror-blur.jpg",
        "label": "From Fatherhood",
        "alt": "A warm, blurred reflection of a father with his camera beside his child.",
        "pos": "50% 47%",
        "href": "fatherhood.html",
        "small": "images/projects/thumbs/01-reflection-mirror-blur-thumb.jpg"
    },
    {
        "src": "images/projects/observation/full/observation-01-yellow-helmets.jpg",
        "label": "From Observation",
        "alt": "Two people in yellow helmets riding a motorcycle past pedestrians.",
        "pos": "49% 44%",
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
        "pos": "50% 43%",
        "href": "occidental-college.html",
        "small": "images/events/oxy-2018/thumb/oxy-2018-01.jpg"
    }
];
  const cover=document.querySelector('.cover-pictures');
  const story=document.querySelector('#cover-story');
  const button=document.querySelector('#motion-toggle');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const dwell=5000, duration=1600;
  let current=cover.querySelector('.cover-first'), index=0, timer, fade=null, incoming=null, epoch=0;
  let paused=motion.matches;
  function label(){ button.textContent=paused?'Play slideshow':'Pause slideshow'; }
  function schedule(){
    clearTimeout(timer);
    if (!paused && !document.hidden && !motion.matches) timer=setTimeout(advance,dwell);
  }
  function freeze(){
    epoch++;
    clearTimeout(timer);
    if(fade) fade.cancel();
    if(incoming) incoming.remove();
    fade=incoming=null;
  }
  async function advance(){
    const turn=++epoch;
    const next=(index+1)%frames.length, frame=frames[next];
    const photo=new Image();
    photo.alt=frame.alt;
    photo.style.objectPosition=frame.pos;
    photo.setAttribute('aria-hidden','true');
    photo.src=matchMedia('(max-width: 680px) and (max-resolution: 2dppx)').matches && frame.small ? frame.small : frame.src;
    try{ await photo.decode(); }catch{ if(turn===epoch) schedule(); return; }
    if(turn!==epoch || paused || document.hidden || motion.matches) return;
    incoming=photo;
    cover.append(photo);
    fade=photo.animate([{opacity:0},{opacity:1}],{duration,easing:'ease-in-out',fill:'forwards'});
    try{ await fade.finished; }catch{return;}
    if(turn!==epoch) return;
    current.remove();
    current=photo;
    current.removeAttribute('aria-hidden');
    fade.cancel();
    fade=incoming=null;
    index=next;
    story.textContent=frame.label;
    story.href=frame.href;
    schedule();
  }
  button.addEventListener('click',()=>{
    paused=!paused;
    if(paused) freeze(); else schedule();
    label();
  });
  story.addEventListener('focus',()=>{ if(!paused){paused=true;freeze();label();} });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) freeze(); else schedule(); });
  motion.addEventListener('change',()=>{freeze();paused=motion.matches;button.hidden=motion.matches;label();schedule();});
  button.hidden=motion.matches;
  label();
  current.decode().catch(()=>{}).then(schedule);
})();
