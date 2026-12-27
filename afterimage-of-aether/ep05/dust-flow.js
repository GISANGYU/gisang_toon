// 그려진 가루가 바람에 흐르고, 앞 그림이 모래처럼 풀리며 다음 그림이 된다. 점을 새로 그리지 않는다.
(() => {
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0,1);}'
  const FS = `precision highp float;varying vec2 v;uniform sampler2D A,B,M;uniform float t,p,ratio;uniform vec2 wind,dir;uniform vec2 span;
float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 q){return n(q)*.55+n(q*2.1+7.)*.3+n(q*4.3+3.)*.15;}
vec3 flow(sampler2D T,float m){ // 두 겹을 번갈아 밀어 끊김 없이 흐르게 한다
  float a=fract(t*.22),b=fract(a+.5);vec2 w=wind*m;
  vec3 x=texture2D(T,v-w*(a-.5)).rgb,y=texture2D(T,v-w*(b-.5)).rgb;return mix(x,y,abs(2.*a-1.));}
void main(){
  vec2 s=vec2(v.x*ratio,v.y),d=normalize(vec2(wind.x*ratio,wind.y));
  vec3 m=texture2D(M,v).rgb; // 앞 그림의 가루, 뒤 그림의 가루, 바뀌는 곳
  vec2 along=vec2(dot(s,d),dot(s,vec2(-d.y,d.x)));
  float streak=fb(vec2(along.x*3.-t*.32,along.y*16.));
  float f=(dot(v,dir)-span.x)/(span.y-span.x);
  float edge=f*.72+(fb(s*5.)-.5)*.34+(streak-.5)*.2;
  float k=smoothstep(edge,edge+.26,p*1.45-.22);
  float g=h(floor(v*vec2(620.*ratio,620.))+0.);
  float kk=clamp(k+(g-.5)*2.6*k*(1.-k)*m.z,0.,1.);kk=mix(smoothstep(.42,.58,k),kk,smoothstep(.1,.6,m.z)); // 안 바뀌는 곳은 짧게 넘겨 겹쳐 보이지 않게 한다
  vec2 push=wind*k*(.15+g*g*1.5+streak*.35)*m.z; // 알마다 다르게 날아가 모래처럼 흩어진다
  vec3 a=flow(A,m.x*(1.-k));a=mix(a,texture2D(A,v-push).rgb,smoothstep(0.,.5,k));
  vec3 b=flow(B,m.y);b*=1.+(streak-.5)*.34*m.y;
  gl_FragColor=vec4(mix(a,b,kk),1);}`
  // 계단: Y에 적힌 경계대로 나누어 한 칸이 다 풀린 뒤 다음 칸이 풀린다
  const SS = FS.slice(0, FS.indexOf('void main')).replace('uniform float t,p,ratio;', 'uniform sampler2D C;uniform float Y[14];uniform float N,up;uniform float t,p,ratio;') + `void main(){
  vec2 s=vec2(v.x*ratio,v.y);vec3 m=texture2D(M,v).rgb;
  float y=v.y+(n(vec2(v.x*40.,3.))-.5)*.004,j=0.,lo=0.,hi=1.;
  for(int i=0;i<13;i++){if(float(i)<N&&y>=Y[i]){j=float(i);lo=Y[i];hi=Y[i+1];}}
  float o=up>.5?N-1.-j:j,in1=clamp((y-lo)/(hi-lo),0.,1.);if(up>.5)in1=1.-in1;
  float q=clamp((p*(N+.7)-o)/1.7,0.,1.); // 이 칸이 얼마나 풀렸나. 앞 칸이 절반 넘게 풀리면 시작한다
  float g=h(floor(v*vec2(700.*ratio,700.))),f=in1*.35+n(s*9.)*.3+n(s*34.)*.2;
  float k1=smoothstep(f*.6,f*.6+.3,q*1.05),k2=smoothstep(f*.45+.42,f*.45+.8,q*1.22);
  k1=clamp(k1+(g-.5)*2.4*k1*(1.-k1),0.,1.);
  vec2 push=wind*k1*(.1+g*g*1.4)*m.z;
  vec3 a=mix(texture2D(A,v).rgb,texture2D(A,v-push).rgb,smoothstep(0.,.4,k1));
  vec3 b=max(flow(B,m.y),a*(.75-.45*q)); // 가루에 그 칸의 돌빛이 남는다
  gl_FragColor=vec4(mix(mix(a,b,k1),texture2D(C,v).rgb,k2),1);}`
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  const wait = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
  const clamp = x => Math.max(0, Math.min(1, x))
  const list = []
  async function start(el) {
    const D = JSON.parse(el.dataset.flow), get = k => Promise.all(el.dataset[k].split('|').map(wait)), pics = await get('pics'), masks = await get('masks')
    const c = document.createElement('canvas'), gl = c.getContext('webgl', { antialias: false, preserveDrawingBuffer: false })
    if (!gl) return
    const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o }
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, D.steps ? SS : FS)); gl.linkProgram(P); gl.useProgram(P)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0)
    const tex = i => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return x }
    const T = pics.map(tex), M = masks.map(tex), U = {}; for (const k of ['A', 'B', 'M', 't', 'p', 'ratio', 'wind', 'dir', 'span', 'C', 'N', 'up']) U[k] = gl.getUniformLocation(P, k)
    const ds = [0, D.dir[0], D.dir[1], D.dir[0] + D.dir[1]]
    gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1); gl.uniform1i(U.M, 2); gl.uniform2fv(U.wind, D.wind); gl.uniform2fv(U.dir, D.dir); gl.uniform2f(U.span, Math.min(...ds), Math.max(...ds)); gl.uniform1f(U.ratio, pics[0].width / pics[0].height)
    if (D.steps) { gl.uniform1i(U.C, 3); gl.uniform1f(U.N, D.steps.length - 1); gl.uniform1f(U.up, D.up ? 1 : 0); gl.uniform1fv(gl.getUniformLocation(P, 'Y'), new Float32Array(14).map((_, i) => D.steps[Math.min(i, D.steps.length - 1)])) }
    el.append(c); const late = [...el.parentElement.querySelectorAll('.after-flow')]; late.forEach(x => x.style.transition = 'opacity .7s')
    const me = el.flow = { el, c, D, p: 0, goal: 0 }
    me.draw = (now, dt) => {
      const box = el.getBoundingClientRect(), H = innerHeight, last = T.length - 1
      const top = box.top + box.height * D.area[0], tall = box.height * (D.area[1] - D.area[0]) // 사라지는 곳만 보고 정한다
      if (box.bottom < -50) { me.goal = 1; me.p = last; return } // 지나간 칸은 다 사라져 있다. 다시 올라오면 되돌아온다
      if (box.top > H + 50) { me.goal = me.p = 0; return }
      const seen = D.steps ? clamp((H * .88 - top - tall * .5) / (H * .6)) : clamp((H * .85 - top - tall * .5) / (H * .47))
      if (D.steps) me.goal = seen // 계단은 스크롤만큼만 사라진다
      else if (back) me.goal = Math.min(me.goal, seen) // 위로 올리면 그만큼 복구된다
      else if (scrollY > 30 && top + tall * .3 < H * .92) me.goal = Math.max(clamp(me.goal + dt / D.ms), seen) // 위쪽 3분의 1이 보이면 시작한다
      const step = (me.goal * last - me.p) * (1 - Math.exp(-dt / 160)), most = dt / (D.steps ? D.ms : D.ms * .45) * last
      me.p += Math.max(-most, Math.min(most, step)) // 아무리 빨리 내려도 한꺼번에 없어지지 않는다
      late.forEach(x => x.style.opacity = me.p > last * .8 ? 1 : 0)
      const w = Math.min(pics[0].width, Math.round(c.clientWidth * Math.min(devicePixelRatio, 2))), hh = Math.round(w * pics[0].height / pics[0].width)
      if (c.width !== w) { c.width = w; c.height = hh; gl.viewport(0, 0, w, hh) }
      const i = D.steps ? 0 : Math.min(last - 1, Math.floor(me.p)), q = D.steps ? [T[0], T[1], M[0], T[2]] : [T[i], T[i + 1], M[i]]
      q.forEach((x, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x) })
      gl.uniform1f(U.t, now / 1000 % 1000); gl.uniform1f(U.p, D.still ? 1 : D.steps ? me.p / last : me.p - i); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    list.push(me)
  }
  if (calm) return
  const load = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { load.unobserve(e.target); start(e.target).catch(x => console.error(x)) } }), { rootMargin: '1200px' })
  document.querySelectorAll('[data-flow]').forEach(e => load.observe(e))
  let back = false, mark = scrollY
  addEventListener('scroll', () => { if (Math.abs(scrollY - mark) > 6) { back = scrollY < mark; mark = scrollY } }, { passive: true })
  let before = 0; const tick = now => { const dt = Math.min(60, now - before); before = now; list.forEach(m => m.draw(now, dt)); requestAnimationFrame(tick) }; requestAnimationFrame(tick)
})()
