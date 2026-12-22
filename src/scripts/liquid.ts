// Liquid surfaces: pearl silk in the light theme, copper in the dark one. One shader, two uses:
//  - "flood": the opaque hero and contact grounds, stirred by the cursor.
//  - "drift": a faint transparent light behind the rest of the homepage that
//    wakes up while the visitor scrolls and settles again afterwards.
// Every surface renders below native resolution, stops when it is off-screen or
// the tab is hidden, and draws one still frame when motion is switched off.
const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAGMENT = `precision highp float;
uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uPull;uniform float uScroll;uniform float uDrift;uniform float uZoom;uniform float uPale;
float height(vec2 p,float t){
 for(int i=1;i<6;i++){
  float k=float(i);
  p.x+=.62/k*cos(k*1.7*p.y+t*.9+k*1.3);
  p.y+=.62/k*cos(k*1.4*p.x-t*.7+k*2.1);
 }
 return .5+.5*sin(p.x*1.15+p.y*.95);
}
void main(){
 vec2 uv=gl_FragCoord.xy/uRes;
 vec2 p=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y*1.6)*uZoom;
 vec2 m=(uMouse-.5)*uRes/min(uRes.x,uRes.y*1.6)*uZoom;
 vec2 d=p-m;float near=exp(-dot(d,d)*2.4)*uPull;
 p-=d*near*.42;p.y-=uScroll;
 float t=uTime*.16;float e=.012;
 float h=height(p,t);
 vec2 g=vec2(height(p+vec2(e,0.),t)-h,height(p+vec2(0.,e),t)-h)/e;
 vec3 n=normalize(vec3(-g,1.9));
 vec3 l=normalize(vec3(-.45,.75,.8));
 float lit=max(dot(n,l),0.);
 float sheen=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),18.);
 if(uDrift>0.){
  float glow=smoothstep(.45,1.,h)*.55+sheen*.5;
  float a=glow*uDrift*mix(1.,1.5,uPale);
  vec3 tint=mix(vec3(1.,.42,.16),mix(vec3(1.,.70,.52),vec3(.70,.80,1.),smoothstep(.2,.9,uv.x+.25*sin(p.y))),uPale);
  gl_FragColor=vec4(tint*a,a);
  return;
 }
 vec3 low=vec3(.870,.290,.050);vec3 mid=vec3(.957,.380,.100);vec3 high=vec3(1.,.560,.270);
 vec3 c=mix(low,mid,smoothstep(.0,.55,h));
 c=mix(c,high,smoothstep(.55,1.,h)*.75);
 c*=.86+.22*lit;c+=vec3(1.,.80,.62)*sheen*.2;
 c=max(c,vec3(.860,.285,.045));
 vec3 blush=mix(vec3(1.,.835,.745),vec3(.885,.905,.985),.42+.42*sin(p.x*.42-p.y*.3+1.2));
 vec3 pearl=mix(blush,vec3(1.,.965,.935),smoothstep(.12,.85,h));
 pearl=pearl*(.93+.085*lit)+sheen*.22;
 gl_FragColor=vec4(mix(c,min(pearl,1.),uPale),1.);
}`;

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const still = () => reduced.matches || document.documentElement.classList.contains('motion-off');

function start(canvas: HTMLCanvasElement) {
  const drift = canvas.dataset.liquid === 'drift';
  const gl = canvas.getContext('webgl', {alpha: drift, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'});
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = {res: uniform('uRes'), time: uniform('uTime'), mouse: uniform('uMouse'), pull: uniform('uPull'), scroll: uniform('uScroll'), drift: uniform('uDrift'), zoom: uniform('uZoom'), pale: uniform('uPale')};

  const area = canvas.parentElement!;
  const step = drift ? 1000 / 30 : 1000 / 48;
  let visible = false, frame = 0, last = 0, clock = Number(canvas.dataset.seed ?? 0);
  let x = .5, y = .6, toX = .5, toY = .6, pull = 0, toPull = 0;
  let flow = scrollY / innerHeight, energy = 0, lastScroll = scrollY;

  const draw = () => {
    gl.uniform1f(u.time, clock);
    gl.uniform2f(u.mouse, x, y);
    gl.uniform1f(u.pull, pull);
    gl.uniform1f(u.scroll, drift ? flow * .55 : flow * .3);
    gl.uniform1f(u.pale, document.documentElement.dataset.theme === 'dark' ? 0 : 1);
    gl.uniform1f(u.drift, drift ? .05 + energy * .13 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const resize = () => {
    const {width, height} = area.getBoundingClientRect();
    if (!width || !height) return;
    const scale = drift ? .3 : Math.min(devicePixelRatio, 1.5) * (width < 760 ? .6 : .5);
    canvas.width = Math.max(2, Math.round(width * scale));
    canvas.height = Math.max(2, Math.round(height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.zoom, width < 760 ? 2.1 : 3.4);
    draw();
  };
  const running = () => visible && !document.hidden && !still();
  const tick = (now: number) => {
    frame = 0;
    if (!running()) return;
    const elapsed = now - last;
    if (elapsed >= step) {
      last = now;
      const moved = Math.abs(scrollY - lastScroll);
      lastScroll = scrollY;
      energy += (Math.min(1, moved / 90) - energy) * (moved > 2 ? .22 : .04);
      flow += (scrollY / innerHeight - flow) * .14;
      clock += Math.min(.05, elapsed / 1000) * (1 + energy * 2.4);
      x += (toX - x) * .07; y += (toY - y) * .07; pull += (toPull - pull) * .06;
      draw();
      // The backdrop rests once the scroll has settled; scrolling wakes it.
      if (drift && energy < .004) return;
    }
    frame = requestAnimationFrame(tick);
  };
  const wake = () => { if (!frame && running()) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(area);
  new ResizeObserver(resize).observe(area);
  if (drift) addEventListener('scroll', wake, {passive: true});
  else {
    area.parentElement?.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const box = area.getBoundingClientRect();
      toX = (event.clientX - box.left) / box.width; toY = 1 - (event.clientY - box.top) / box.height; toPull = 1;
    }, {passive: true});
    area.parentElement?.addEventListener('pointerleave', () => { toPull = 0; });
  }
  new MutationObserver(draw).observe(document.documentElement, {attributeFilter: ['data-theme']});
  document.addEventListener('visibilitychange', wake);
  document.addEventListener('motionchange', wake);
  reduced.addEventListener('change', wake);
  canvas.addEventListener('webglcontextlost', () => { visible = false; canvas.classList.remove('is-live'); });
  resize();
  canvas.classList.add('is-live');
}

document.querySelectorAll<HTMLCanvasElement>('[data-liquid]').forEach(start);
