const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');

// Dopasuj skład po zmianie szerokości kolumny lub wczytaniu fontów.
const title = document.querySelector('h1');
const lines = [...document.querySelectorAll('.headline span')];
function fit(group) {
  const size = Math.min(...group.map(el =>
    parseFloat(getComputedStyle(el).fontSize) * el.parentElement.clientWidth / el.getBoundingClientRect().width
  ));
  group.forEach(el => el.style.fontSize = Math.floor(size * 9.94) / 10 + 'px');
}
function typeset() {
  fit([title]);
  fit(lines);
}
typeset();
document.fonts.ready.then(typeset);
const observer = new ResizeObserver(typeset);
observer.observe(document.querySelector('main'));

const drawings = {
  'avatar.png': '<circle cx="100" cy="57" r="32"/><path d="M37 145Q39 92 100 92T163 145Z"/><text x="100" y="131">MG</text>',
  'hvac-ai-hero.png': '<path d="M0 42H80V0M0 90H55V150M16 42V90M32 42V90M48 42V90M65 66H113L157 30M112 66L157 112M112 66H176"/><circle cx="157" cy="30" r="9"/><circle cx="157" cy="112" r="9"/><circle cx="176" cy="66" r="9"/>',
  'sport-sketch.png': '<path d="M20 75H180M35 42h18v66H35ZM147 42h18v66h-18ZM54 32h17v86H54ZM129 32h17v86h-17Z"/>',
  'web-speed.png': '<path d="M30 110a70 70 0 0 1 140 0ZM100 98l47-43M45 75l10 5M100 40V55"/><circle cx="100" cy="98" r="7"/>'
};
for (const img of document.images) {
  function fallback() {
    const drawing = drawings[img.getAttribute('src').split('/').pop()];
    if (!drawing) return;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><rect width="200" height="150" fill="#e7dfce"/><g stroke="#1e5f74" stroke-width="3" text-anchor="middle" fill="none">' + drawing + '</g></svg>'
    );
  }
  img.addEventListener('error', fallback, {once:true});
  if (img.complete && !img.naturalWidth) fallback();
}

// Palec może wejść na zdjęcie również podczas przewijania.
const portrait = document.querySelector('.portrait');
let fadeTimer;
function trackPortrait(event) {
  const finger = event.touches[0];
  if (!finger || event.touches.length > 1) return clearPortrait();
  const over = portrait.contains(document.elementFromPoint(finger.clientX, finger.clientY));
  clearTimeout(fadeTimer);
  portrait.classList.toggle('touched', over);
}
function clearPortrait() {
  clearTimeout(fadeTimer);
  portrait.classList.remove('touched');
}
for (const type of ['touchstart','touchmove']) {
  document.addEventListener(type, trackPortrait, {passive:true});
}
document.addEventListener('touchend', () => {
  // Krótkie stuknięcie też powinno pokazać pełny kolor.
  if (portrait.classList.contains('touched')) fadeTimer = setTimeout(clearPortrait, 800);
}, {passive:true});
document.addEventListener('touchcancel', clearPortrait, {passive:true});
window.addEventListener('blur', clearPortrait);

for (const card of document.querySelectorAll('.lift')) {
  const layers = [...card.querySelectorAll('.art,.clip,.badge,.sketch')];
  let x=0, y=0, tx=0, ty=0, height=0, target=0, frame=0, last=0;
  function animate(now) {
    const k = reduced.matches ? 1 : 1 - Math.exp(-Math.min(now-last,32)/85);
    last=now;
    x+=(tx-x)*k;
    y+=(ty-y)*k;
    height+=(target-height)*k;
    if (!target && height<.002) {
      card.style.transform='';
      layers.forEach(el=>el.style.transform='');
      frame=0;
      return;
    }
    card.style.transform = 'perspective(1200px) translateZ('+height*22+'px) rotateX('+(-y*4)+'deg) rotateY('+x*5+'deg)';
    for (const layer of layers) {
      const z=layer.matches('.art') ? 6 : 32;
      layer.style.transform='translate3d('+x*z*.19+'px,'+y*z*.19+'px,'+height*z+'px)';
    }
    frame = Math.abs(x-tx)+Math.abs(y-ty)+Math.abs(height-target)>.001 ? requestAnimationFrame(animate) : 0;
  }
  function stop() {
    target=tx=ty=0;
    card.classList.remove('active');
    if (!frame && height) frame=requestAnimationFrame(animate);
  }
  card.addEventListener('pointermove', e=>{
    if (!pointer.matches || reduced.matches || e.pointerType==='touch') return;
    const rect=card.getBoundingClientRect();
    tx=(e.clientX-rect.left)/rect.width*2-1;
    ty=(e.clientY-rect.top)/rect.height*2-1;
    target=1;
    card.classList.add('active');
    if (!frame) frame=requestAnimationFrame(animate);
  });
  card.addEventListener('pointerleave',stop);
  card.addEventListener('pointercancel',stop);
  reduced.addEventListener('change',stop);
}

const test = document.querySelector('#test');
const meter = document.querySelector('.meter');
const score = meter.querySelector('b');
let run;
test.onclick = () => {
  cancelAnimationFrame(run);
  const start = performance.now();
  function count(now) {
    const t = reduced.matches ? 1 : Math.min(1,(now-start)/1450);
    const value = Math.round(42+57*(1-(1-t)**2));
    score.textContent=value;
    meter.style.setProperty('--score',value+'%');
    if (t<1) run=requestAnimationFrame(count);
  }
  count(start);
};

// Ten sam rysunek pozostaje widoczny także bez WebGL lub dostępu do CDN.
const seal = document.querySelector('#seal');
const face = seal.querySelector('svg');
let spin = () => face.animate([{transform:'rotate(12deg)'},{transform:'rotate(372deg)'}],{duration:900,easing:'ease-in-out'});
seal.onclick=()=> {
  if (!reduced.matches) spin();
};
async function createSeal() {
  const T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(512,512,false);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(32,1,.1,15);
  camera.position.z=4.25;
  const source = new XMLSerializer().serializeToString(face);
  const texture=await new T.TextureLoader().loadAsync('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source));
  texture.colorSpace=T.SRGBColorSpace;
  const metal=new T.MeshStandardMaterial({color:0xb34223,roughness:.36,metalness:.54});
  const print=new T.MeshStandardMaterial({map:texture,roughness:.52,metalness:.18});
  const coin=new T.Group();
  const rim=new T.Mesh(new T.CylinderGeometry(.995,.995,.115,96),metal);
  rim.rotation.x=Math.PI/2;
  coin.add(rim);
  for (const side of [-1,1]) {
    const disc=new T.Mesh(new T.CircleGeometry(.99,96),print);
    disc.position.z=side*.059;
    if(side<0) disc.rotation.y=Math.PI;
    const ring=new T.Mesh(new T.TorusGeometry(.98,.018,10,96),metal);
    ring.position.z=side*.055;
    coin.add(disc,ring);
  }
  const light=new T.DirectionalLight(0xfff4e3,2.1);
  light.position.set(-3,4,5);
  scene.add(coin,new T.AmbientLight(0xffffff,1.95),light);
  let tx=0,ty=0,turn=0,goal=0,last=0,raf=0,visible=true;
  function draw(now) {
    raf=0;
    const k=1-Math.exp(-Math.min(50,now-last)/225);
    last=now;
    const t=now/1000;
    turn+=(goal-turn)*k;
    if(reduced.matches) coin.rotation.set(0,0,-.2);
    else {
      coin.rotation.x+=(ty+.13*Math.cos(t)-coin.rotation.x)*k;
      coin.rotation.y=turn+tx+.29*Math.sin(t*.86);
      coin.rotation.z=-.2+.07*Math.sin(t*.7);
    }
    renderer.render(scene,camera);
    if(visible && !reduced.matches) raf=requestAnimationFrame(draw);
  }
  function resume(){
    cancelAnimationFrame(raf);
    if(visible) raf=requestAnimationFrame(draw);
  }
  spin=()=>{goal+=Math.PI*2};
  seal.onpointermove=e=>{
    if(e.pointerType==='touch') return;
    const rect=seal.getBoundingClientRect();
    tx=(e.clientX-rect.left)/rect.width-.5;
    ty=(e.clientY-rect.top)/rect.height-.5;
  };
  seal.onpointerleave=()=>{tx=ty=0};
  reduced.addEventListener('change',resume);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(seal);
  draw(0);
  seal.append(renderer.domElement);
  face.style.visibility='hidden';
}
createSeal().catch(()=>{face.style.visibility='visible'});
