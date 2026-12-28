(() => {
  const node = id => document.getElementById(id);
  const position = (id, value) => node(id).setAttribute('transform', value);
  const move = (id,x,y,angle=0) => position(id, `translate(${x} ${y}) rotate(${angle})`);
  const clamp = t => Math.max(0, Math.min(1,t));
  const degrees = 180/Math.PI;
  // Illustrative contact geometry in viewBox units. Match the profile drawn in #floor.
  const height = x => 17*clamp(Math.min((x-305)/60,(520-x)/60))
                    - 6*clamp(1-Math.abs(x-626)/12);
  const scenes = {
    sill(t) {
      const travel = 590*t-170;
      const axle = 280+travel;
      const rise = height(axle), front = height(axle+89);
      // The chassis pivots near the drive axle, with some travel in the sprung mount.
      const lift = rise + (front-rise)*.4;
      const pitch = Math.atan((lift-front)/89);
      const lensX = 280+99*Math.sin(pitch), lensY = 262-lift-99*Math.cos(pitch);
      move('floor',-travel,0);
      move('k-body',280,262-lift,pitch*degrees);
      move('wheel',280,227-rise,travel*degrees/35);
      move('caster',369,249-front,travel*degrees/13);
      position('spring',`translate(0 -81) scale(1 ${(15+lift-rise)/15}) translate(0 81)`);
      move('scan',lensX,lensY,pitch*degrees);
      for(const [id,x] of [['spot-left',28],['spot-right',572]]){
        node(id).setAttribute('cy',lensY+(x-lensX)*Math.tan(pitch));
      }
    },
    grip(t) {
      move('grip',75+t*340,88,t*340*degrees/45);
      move('slip',-t*164,145);
    },
    glass(t) {
      const x=156+t*180, y=249-(x-37)*190/423;
      move('glass',x-256,0);
      node('reflection').setAttribute('d',`M${x} ${y}L37 ${2*y-249}`);
    },
    contact(t) {
      const push = clamp((t-.43)/.28);
      const travel = 18*push*(2-push);
      move('bot',151+172*clamp(t/.43)+travel,170);
      move('bumper',-travel,0);
      position('pins',`translate(69 0) scale(${(44-travel)/45} 1)`);
      node('hit').setAttribute('opacity',clamp((push-.38)*5));
      node('contact-light').setAttribute('opacity',clamp((push-.38)*5));
    }
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const refreshers = Array.from(document.querySelectorAll('article[data-scene]'),article => {
    const draw = scenes[article.dataset.scene];
    const figure = article.querySelector('figure');
    const button = figure.querySelector('button');
    const poster = {sill:170/590,grip:.68,glass:.5,contact:.8}[article.dataset.scene];
    let animation;
    button.hidden = reduced.matches;
    button.onclick = () => {
      cancelAnimationFrame(animation);
      const start = performance.now();
      const tick = time => {
        const t = clamp((time-start)/3400);
        draw(t);
        animation = t<1 ? requestAnimationFrame(tick) : null;
      };
      animation = requestAnimationFrame(tick);
    };
    reduced.addEventListener('change',()=>{
      button.hidden = reduced.matches;
      cancelAnimationFrame(animation);
      animation = null;
      draw(poster);
    });
    draw(poster);
    return () => {
      if(reduced.matches || animation) return;
      const box = figure.getBoundingClientRect();
      if(box.bottom<0 || box.top>innerHeight) return;
      draw(clamp((innerHeight*.9-box.top-box.height*.5)/(innerHeight*.8)));
    };
  });
  let queued = false;
  function refresh(){
    if(queued) return;
    queued=true;
    requestAnimationFrame(()=>{queued=false; refreshers.forEach(update=>update())});
  }
  addEventListener('scroll',refresh,{passive:true});
  addEventListener('resize',refresh);
  refresh();
})();
