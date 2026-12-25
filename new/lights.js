/* 720 lights, a few hundred small figures, and one thing to do in every picture.
   Raw WebGL2, no library. Cool light is work the product does, warm light is people.
   The counts are real: 94 lights grow to 340 (NT$10,000 each), 150 of 720 houses, 100 figures for 100% of customers. */
const Lights = (() => {
  'use strict';
  const N = 720, H = .56, TAU = Math.PI * 2, ST = 20;
  const canvas = document.getElementById('stage');
  const soft = /[?&]soft\b/.test(location.search); // tests only: also run without a graphics chip
  const gl = canvas && canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !soft });
  if (!gl) { document.documentElement.classList.add('flat'); return null }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ------------------------------------------------ shaders ------------------------------------------------ */
  const COMMON = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
// light temperature: 0 cool (the product), .5 neutral, 1 warm (people), 2 red (something broke)
vec3 tint(float k){vec3 c=vec3(.36,.64,1.),m=vec3(1.,.93,.84),w=vec3(1.,.52,.17),r=vec3(1.,.09,.05);
  return k<.5?mix(c,m,k*2.):k<=1.?mix(m,w,k*2.-1.):mix(w,r,k-1.);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;
  const SKY = `uniform vec3 uGlow;
vec3 sky(vec3 d){float h=abs(d.y);vec3 c=mix(vec3(.0074,.0112,.0190),vec3(.0022,.0031,.0051),smoothstep(0.,.36,h));
  vec2 g=vec2(dot(d,vec3(uGlow.z,0.,-uGlow.x)),d.y-.03);float f=step(0.,dot(d,vec3(uGlow.x,0.,uGlow.z)));
  return c+f*vec3(.0085,.0180,.0370)*uGlow.y*exp(-dot(g*vec2(1.7,3.4),g*vec2(1.7,3.4)));}
vec3 film(vec3 c){c=1.-exp(-c*1.18);c=pow(c,vec3(1./2.2));return c+(hash(gl_FragCoord.xy)-.5)/140.;}
`;
  const INST = `layout(location=2)in vec4 iP;layout(location=3)in vec4 iQ;layout(location=4)in vec4 iL;layout(location=5)in vec4 iS;layout(location=6)in vec4 iT;
`;
  const VS_BOX = COMMON + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;` + INST + `uniform mat4 uVP;uniform float uFlip;out vec3 vW,vN,vL,vM;flat out vec4 vI,vS,vT;
void main(){vL=aP;vM=aN;vI=iL;vS=iS;vT=iT;vec3 w=rot(iQ,aP*iS.xyz*iP.w)+iP.xyz,n=rot(iQ,normalize(aN/iS.xyz));w.y*=uFlip;n.y*=uFlip;vW=w;vN=n;gl_Position=uVP*vec4(w,1.);}`;
  // one material with five shapes: 0 light, 1 figure, 2 house, 3 card, 4 plain block
  const FS_BOX = COMMON + SKY + `in vec3 vW,vN,vL,vM;flat in vec4 vI,vS,vT;uniform vec3 uEye;uniform sampler2D uMap,uTex;uniform float uSpan,uFlip,uMode,uD;uniform int uKind;out vec4 o;
void main(){
  if(uFlip<0.&&vW.y>0.)discard;
  if(uKind==3){vec2 q=abs(vL.xy)*vS.xy-vS.xy*.5+vS.w;if(length(max(q,0.))>vS.w)discard;}
  vec3 N=normalize(vN),V=normalize(uEye-vW),c=tint(vI.y);float lit=vI.x,nv=max(dot(N,V),0.);
  vec3 base=uKind==0?vec3(.019,.023,.031)*(.7+.6*fract(vI.z*7.3)):uKind==1?vec3(.075,.085,.105):uKind==2?vec3(.050,.058,.075):uKind==3?vec3(.012,.014,.018):vec3(.026,.032,.044);
  vec3 A=normalize(vec3(-.42,.62,-.66)),B=normalize(vec3(.72,.55,.42));
  float a=max(dot(N,A),0.),b=max(dot(N,B),0.),sa=pow(max(dot(N,normalize(A+V)),0.),46.),sb=pow(max(dot(N,normalize(B+V)),0.),46.),fr=pow(1.-nv,5.);
  vec3 col=base*(vec3(.30,.37,.50)+a*vec3(1.1,1.5,2.1)+b*vec3(.8,.72,.62))+(uKind==1?.4:1.)*(sa*vec3(.20,.31,.48)+sb*vec3(.12,.10,.08)+fr*vec3(.03,.048,.078));
  vec3 irr=texture(uMap,(vW.xz+N.xz*.8)/uSpan*.5+.5).rgb;irr=irr/(1.+.55*max(irr.r,max(irr.g,irr.b)));
  col+=irr*(base*2.2+.006)*((1.-abs(N.y))*1.15+max(N.y,0.)*.16)*exp(-max(vW.y*uFlip,0.)*.09);
  vec3 E=vec3(0.),G=vec3(0.);
  if(uKind==0){
    float top=smoothstep(.55,.92,vM.y);vec2 q=abs(vL.xz)-.255;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.085;
    float win=smoothstep(.016,-.016,d)*top,core=smoothstep(.02,-.30,d),hh=clamp(vL.y/.56+.5,0.,1.);
    float g=vT.z>0.?texture(uTex,vT.xy+clamp(vL.xz/.68+.5,0.,1.)*vT.zw).r*win:0.;
    col=mix(col,vec3(.020,.024,.031)+sa*vec3(.5,.7,1.)*.8+fr*.06,win*(1.-min(lit*2.,1.)));
    E=c*lit*(top*(win*(1.25+2.9*core)+exp(-max(d,0.)*13.)*.26*(1.-win))+(1.-top)*(.045+.20*hh*hh+1.7*pow(hh,9.)));
    G=c*lit*(top*win*(.35+1.5*core)+(1.-top)*.55*pow(hh,6.));
    E=mix(E,vec3(.004,.010,.022),g*.94*min(lit*3.,1.))+vec3(.20,.25,.33)*g*(1.-min(lit*3.,1.));G*=1.-g;
  }else if(uKind==1){E=mix(c,c*c,.85)*lit*(.16+1.25*pow(nv,1.7))*mix(.5,1.15,smoothstep(-.1,1.,vL.y));G=E*.9;
  }else if(uKind==2){
    float fz=step(.6,abs(vM.z)),rf=smoothstep(.35,.7,vM.y);vec2 w1=abs(vec2(abs(vL.x)-.23,vL.y-.36))-vec2(.10,.10),dr=abs(vec2(vL.x,vL.y-.15))-vec2(.085,.15);
    float m=fz*max(step(max(w1.x,w1.y),0.),step(max(dr.x,dr.y),0.));vec3 cc=mix(c,c*c,.8);E=c*lit*m*3.4+cc*lit*(fz*(1.-m)*.16+rf*(.10+.95*max(dot(vM,normalize(vec3(-.75,.6,.25))),0.)));G=c*lit*m*1.8+cc*lit*rf*.4;
  }else if(uKind==3){
    if(vM.z>.5&&vT.z>0.){vec3 t=pow(texture(uTex,vT.xy+vec2(vL.x+.5,.5-vL.y)*vT.zw).rgb,vec3(2.2));E=t*lit*1.25*mix(vec3(1.),c*1.25,vI.w);G=E*.22;col*=.4;}
    else E=c*lit*.12;
  }else{float hh=clamp(vL.y/.56+.5,0.,1.);E=c*lit*(1.4*pow(hh,14.)+.03);G=E*.4;}
  float dist=length(uEye-vW);
  if(uMode>.5){o=vec4(G*smoothstep(uD*3.,uD*1.2,dist),1.);return;}
  col+=E;col=mix(col,sky(-V),smoothstep(uD*1.25,uD*3.1,dist));
  if(uFlip<0.){o=vec4(sqrt(min(col,vec3(4.))*.25),1.);return;}
  o=vec4(film(col),1.);}`;
  const VS_FLOOR = COMMON + `uniform mat4 uVP;out vec3 vW;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vW=vec3(p.x*170.,0.,p.y*170.);gl_Position=uVP*vec4(vW,1.);}`;
  const FS_FLOOR = COMMON + SKY + `in vec3 vW;uniform vec3 uEye;uniform sampler2D uMap,uRef;uniform float uSpan,uD;uniform vec2 uRes;out vec4 o;
void main(){
  vec3 V=normalize(uEye-vW);float dist=length(uEye-vW);vec2 uv=gl_FragCoord.xy/uRes;
  vec4 m=texture(uMap,vW.xz/uSpan*.5+.5);float n=hash(gl_FragCoord.xy);
  vec3 r=vec3(0.);float w=0.;
  for(int i=0;i<10;i++){float t=(float(i)+n)/10.,k=1.-t*.85;vec2 s=vec2((hash(gl_FragCoord.xy+float(i))-.5)*.016*t,-t*t*.075);vec3 z=texture(uRef,uv+s).rgb;r+=z*z*4.*k;w+=k;}
  r/=w;float fr=.10+.62*pow(1.-max(V.y,0.),3.);
  vec3 lm=m.rgb/(1.+.35*max(m.r,max(m.g,m.b)));vec3 col=vec3(.0030,.0040,.0062)+lm*vec3(.075,.078,.084)*(1.-m.a*.85)+r*fr*(1.-m.a*.3);
  col*=1.-m.a*.45;
  o=vec4(film(mix(col,sky(-V),smoothstep(uD*.95,uD*2.7,dist))),1.);}`;
  const VS_SKY = COMMON + `uniform vec4 uRay[3];out vec3 vD;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vD=uRay[0].xyz+uRay[1].xyz*(p.x+uRay[1].w)+uRay[2].xyz*(p.y+uRay[2].w);gl_Position=vec4(p,1.,1.);}`;
  const FS_SKY = COMMON + SKY + `in vec3 vD;out vec4 o;void main(){o=vec4(film(sky(normalize(vD))),1.);}`;
  const VS_MAP = COMMON + INST + `uniform float uSpan;out vec2 vC;out vec4 vK;
void main(){vC=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float z=iP.w*max(iS.x,iS.z),R=6.*min(z,2.4);vK=vec4(tint(iL.y)*iL.x*min(z,2.4)/(1.+.10*iP.y*iP.y),step(iP.y,1.2)*step(-.2,iP.y)*min(z,1.));gl_Position=vec4((iP.xz+vC*R)/uSpan,0.,1.);}`;
  const FS_MAP = COMMON + `in vec2 vC;in vec4 vK;out vec4 o;void main(){float d=length(vC);float e=max(1.-d,0.);o=vec4(vK.rgb*e*e/(1.+22.*d*d)*.55,vK.a*smoothstep(.20,.06,d)*.7);}`;
  // the glow: only what shines, drawn small, then blurred down and up again
  const VS_FULL = COMMON + `out vec2 vU;void main(){vU=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(vU*2.-1.,0.,1.);}`;
  const FS_DOWN = COMMON + `in vec2 vU;uniform sampler2D uT;uniform vec2 uPx;out vec4 o;void main(){o=(texture(uT,vU+uPx*vec2(-1.,-1.))+texture(uT,vU+uPx*vec2(1.,-1.))+texture(uT,vU+uPx*vec2(-1.,1.))+texture(uT,vU+uPx))*.25;}`;
  const FS_UP = COMMON + `in vec2 vU;uniform sampler2D uT;uniform vec2 uPx;uniform float uK,uEnd;out vec4 o;void main(){vec3 s=texture(uT,vU).rgb*4.;
  for(int i=0;i<4;i++){float a=float(i)*1.5707963;vec2 d=vec2(cos(a),sin(a));s+=texture(uT,vU+uPx*d).rgb*2.+texture(uT,vU+uPx*(d+d.yx*vec2(-1.,1.))).rgb;}
  s*=uK/16.;if(uEnd>.5){s=pow(1.-exp(-s),vec3(1./1.55));s+=(hash(gl_FragCoord.xy)-.5)/200.;}o=vec4(max(s,0.),1.);}`;

  const shader = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); return h };
  const program = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k) } return { p, u } };
  let box, floor, skyP, map, down, up;
  try { box = program(VS_BOX, FS_BOX); floor = program(VS_FLOOR, FS_FLOOR); skyP = program(VS_SKY, FS_SKY); map = program(VS_MAP, FS_MAP); down = program(VS_FULL, FS_DOWN); up = program(VS_FULL, FS_UP) }
  catch (e) { console.warn('lights:', e.message); document.documentElement.classList.add('flat'); return null }

  /* ------------------------------------------------ shapes ------------------------------------------------ */
  // a light: a block with soft edges
  const block = () => { const V = [], I = [], hx = .5, hy = H / 2, b = .055, S2 = [-1, 1], id = (sx, sy, sz, f) => (((sx > 0) << 2 | (sy > 0) << 1 | (sz > 0)) * 3 + f);
    for (const sx of S2) for (const sy of S2) for (const sz of S2) V.push([sx * hx, sy * (hy - b), sz * (hx - b), sx, 0, 0], [sx * (hx - b), sy * hy, sz * (hx - b), 0, sy, 0], [sx * (hx - b), sy * (hy - b), sz * hx, 0, 0, sz]);
    const tri = (p, q, r) => { const [A, B, C] = [V[p], V[q], V[r]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      n[0] * (A[0] + B[0] + C[0]) + n[1] * (A[1] + B[1] + C[1]) + n[2] * (A[2] + B[2] + C[2]) > 0 ? I.push(p, q, r) : I.push(p, r, q) };
    const quad = (a, c, d, e) => { tri(a, c, d); tri(c, e, d) };
    for (const s of S2) { quad(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, -1, 1, 0), id(s, 1, 1, 0)); quad(id(-1, s, -1, 1), id(1, s, -1, 1), id(-1, s, 1, 1), id(1, s, 1, 1)); quad(id(-1, -1, s, 2), id(1, -1, s, 2), id(-1, 1, s, 2), id(1, 1, s, 2));
      for (const t of S2) { quad(id(s, t, -1, 0), id(s, t, 1, 0), id(s, t, -1, 1), id(s, t, 1, 1)); quad(id(s, -1, t, 0), id(s, 1, t, 0), id(s, -1, t, 2), id(s, 1, t, 2)); quad(id(-1, s, t, 1), id(1, s, t, 1), id(-1, s, t, 2), id(1, s, t, 2));
        for (const r of S2) tri(id(s, t, r, 0), id(s, t, r, 1), id(s, t, r, 2)) } } return [V, I] };
  // a figure: a turned body and a round head, feet at 0
  const figure = () => { const V = [], I = [], n = 14, ring = (y, r, ny, nr) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU; V.push([Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * nr, ny, Math.sin(a) * nr]) } };
    const lathe = pts => { const at = V.length / (n + 1); pts.forEach(p => ring(...p)); for (let k = 0; k < pts.length - 1; k++) for (let i = 0; i < n; i++) { const a = (at + k) * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1) } };
    lathe([[0, .20, -.7, .7], [.03, .27, -.2, 1], [.20, .29, .05, 1], [.45, .245, .22, .97], [.64, .18, .45, .9], [.735, .10, .85, .5], [.75, 0, 1, 0]]);
    lathe([...Array(9)].map((_, k) => { const a = -Math.PI / 2 + k / 8 * Math.PI; return [.955 + Math.sin(a) * .20, Math.cos(a) * .20, Math.sin(a), Math.cos(a)] })); return [V, I] };
  // flat faces from corner lists, seen from outside
  const faces = list => { const V = [], I = []; list.forEach(f => { const [a, b, c] = f, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...m), at = V.length; f.forEach(p => V.push([...p, m[0] / L, m[1] / L, m[2] / L])); for (let i = 1; i < f.length - 1; i++) I.push(at, at + i, at + i + 1) }); return [V, I] };
  const house = () => { const w = .5, d = .42, h = .56, p = .98, e = .07, y = h - e * .8; return faces([[[-w, 0, d], [w, 0, d], [w, h, d], [0, p - .04, d], [-w, h, d]], [[w, 0, -d], [-w, 0, -d], [-w, h, -d], [0, p - .04, -d], [w, h, -d]], [[w, 0, d], [w, 0, -d], [w, h, -d], [w, h, d]], [[-w, 0, -d], [-w, 0, d], [-w, h, d], [-w, h, -d]],
    [[0, p, d + e], [w + e, y, d + e], [w + e, y, -d - e], [0, p, -d - e]], [[-w - e, y, d + e], [0, p, d + e], [0, p, -d - e], [-w - e, y, -d - e]]]) };
  const card = () => { const a = .5, q = (f) => f; return faces([[[-a, -a, a], [a, -a, a], [a, a, a], [-a, a, a]], [[a, -a, -a], [-a, -a, -a], [-a, a, -a], [a, a, -a]], [[a, -a, a], [a, -a, -a], [a, a, -a], [a, a, a]], [[-a, -a, -a], [-a, -a, a], [-a, a, a], [-a, a, -a]], [[-a, a, a], [a, a, a], [a, a, -a], [-a, a, -a]], [[-a, -a, -a], [a, -a, -a], [a, -a, a], [-a, -a, a]]]) };
  const buf = (t, d, u) => { const h = gl.createBuffer(); gl.bindBuffer(t, h); gl.bufferData(t, d, u); return h };
  const wire = () => [2, 3, 4, 5, 6].forEach((l, i) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, ST * 4, i * 16); gl.vertexAttribDivisor(l, 1) });
  const kind = ([V, I], max) => { const k = { data: new Float32Array(max * ST), max, n: 0, count: I.length, vao: gl.createVertexArray(), quad: gl.createVertexArray() };
    gl.bindVertexArray(k.vao); buf(gl.ARRAY_BUFFER, new Float32Array(V.flat()), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); k.ibo = buf(gl.ARRAY_BUFFER, k.data, gl.DYNAMIC_DRAW); wire(); gl.bindVertexArray(k.quad); gl.bindBuffer(gl.ARRAY_BUFFER, k.ibo); wire(); gl.bindVertexArray(null); return k };
  const LAMP = 0, MAN = 1, HOUSE = 2, CARD = 3, BOX = 4, K = [kind(block(), N), kind(figure(), 150), kind(house(), 260), kind(card(), 60), kind(block(), 30)], vaoNone = gl.createVertexArray();

  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const target = (w, h, f, depth) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    f && half ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let rb; if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, fb, rb, w, h } };
  const SPAN = 40, lightMap = target(256, 256, true); let mirror = null, glows = [];

  /* ------------------------------------------------ words inside the picture: one drawn sheet ------------------------------------------------ */
  const AW = 2048, sheet = document.createElement('canvas'), tex = {}, atlas = gl.createTexture(); sheet.width = sheet.height = AW;
  const letters = () => { const g = sheet.getContext('2d'), zh = document.documentElement.lang !== 'en', F = '"Liz Sans","Liz Sans TC",sans-serif', ink = '#0a1526'; g.fillStyle = '#000'; g.fillRect(0, 0, AW, AW); let x = 0, y = 0, row = 0;
    const cell = (name, w, h, draw) => { if (x + w > AW) { x = 0; y += row + 4; row = 0 } g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore(); tex[name] = [(x + 1) / AW, (y + 1) / AW, (w - 2) / AW, (h - 2) / AW]; x += w + 4; row = Math.max(row, h) };
    const text = (s, px, py, size, wgt = 700, color = ink, align = 'left') => { g.font = `${wgt} ${size}px ${F}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, px, py) };
    const wrap = (s, px, py, size, w, lh, wgt = 400) => { g.font = `${wgt} ${size}px ${F}`; const W = zh ? [...s] : s.split(/(?<= )/); let line = ''; for (const c of W) { if (g.measureText(line + c).width > w && !/[，。]/.test(c)) { text(line, px, py, size, wgt); py += lh; line = '' } line += c } text(line, px, py, size, wgt); return py + lh };
    for (const [k, s] of Object.entries(zh ? { E: '早', L: '晚', O: '休' } : { E: 'AM', L: 'PM', O: 'off' })) cell('g' + k, 128, 128, () => text(s, 64, zh ? 66 : 68, zh ? 96 : 62, 700, '#fff', 'center'));
    const paper = (w, h, c = '#e9f1fb') => { g.fillStyle = c; g.fillRect(0, 0, w, h) };
    (zh ? ['Excel 班表', 'LINE 請假', '紙本簽核', '勞基法', '加班單', '換班', '人工對帳', '照護紀錄', '主管簽核', '客製需求'] : ['Excel rosters', 'Leave by chat', 'Paper sign-off', 'Labor law', 'Overtime forms', 'Shift swaps', 'Manual checks', 'Care notes', 'Approvals', 'Custom asks'])
      .forEach((s, i) => cell('w' + i, 384, 132, (w, h) => { paper(w, h, '#f3dfc4'); text(s, w / 2, h / 2 + 2, zh ? 62 : 48, 700, '#2a1604', 'center') }));
    cell('log', 256, 330, (w, h) => { paper(w, h, '#cfdae8'); g.fillStyle = '#7d8fa6'; for (let i = 0; i < 9; i++) g.fillRect(26, 34 + i * 31, [200, 170, 204, 150, 196, 204, 120, 190, 90][i], 11) });
    cell('sa', 640, 790, (w, h) => { paper(w, h); text(zh ? '條列版' : 'Bullet points', 52, 84, 60); const L = zh ? ['上午體溫、血壓正常', '午餐吃了八分滿', '下午團康精神不錯', '右膝痠，明早再看'] : ['Morning vitals normal', 'Ate most of lunch', 'Lively in group time', 'Right knee sore, recheck']; L.forEach((s, i) => { g.fillStyle = '#2f78e8'; g.fillRect(54, 214 + i * 134, 26, 26); text(s, 104, 229 + i * 134, zh ? 52 : 44, 400) }) });
    cell('sb', 640, 790, (w, h) => { paper(w, h); text(zh ? '敘述版' : 'Paragraph', 52, 84, 60); wrap(zh ? '今天精神不錯，早上量測都正常，午餐吃了八分滿。下午一起做團康，活動後說右膝有點痠，已提醒明早再觀察。' : 'A good day. Morning vitals were normal and she ate most of her lunch. She joined the group in the afternoon, then said her right knee was sore. We will check it again tomorrow.', 52, 218, zh ? 52 : 44, 540, zh ? 84 : 66) });
    for (const [k, s, c, f] of [['pass', zh ? '測試通過' : 'Tests pass', '#dcebff', ink], ['ok', zh ? '人驗過' : 'Checked', '#ffd9a6', '#2a1604'], ['bad', zh ? '算錯了' : 'Wrong', '#ff8a74', '#2b0500']]) cell(k, 420, 168, (w, h) => { paper(w, h, c); text(s, w / 2, h / 2 + 3, zh ? 84 : 66, 700, f, 'center') });
    cell('week', 420, 330, (w, h) => { paper(w, h, '#0c1626'); for (let r = 0; r < 5; r++) for (let d = 0; d < 7; d++) { g.fillStyle = (d + r * 3) % 7 < 2 ? '#1c2a40' : (d * 5 + r) % 11 === 0 ? '#ffb45e' : (r + d) % 2 ? '#8fc0ff' : '#4c8ae0'; g.fillRect(18 + d * 56, 22 + r * 59, 46, 48) } });
    gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 6) };
  letters();

  /* ------------------------------------------------ state ------------------------------------------------ */
  const qAxis = (x, y, z, a) => { const L = Math.hypot(x, y, z) || 1, s = Math.sin(a / 2) / L; return [x * s, y * s, z * s, Math.cos(a / 2)] };
  const qMul = (a, c) => [a[3] * c[0] + a[0] * c[3] + a[1] * c[2] - a[2] * c[1], a[3] * c[1] - a[0] * c[2] + a[1] * c[3] + a[2] * c[0], a[3] * c[2] + a[0] * c[1] - a[1] * c[0] + a[2] * c[3], a[3] * c[3] - a[0] * c[0] - a[1] * c[1] - a[2] * c[2]];
  const qRand = r => { const u = r(), v = r() * TAU, w = r() * TAU, a = Math.sqrt(1 - u), c = Math.sqrt(u); return [a * Math.sin(v), a * Math.cos(v), c * Math.sin(w), c * Math.cos(w)] };
  const UP = [0, 0, 0, 1], FACE = qAxis(1, 0, 0, Math.PI / 2), yaw = a => qAxis(0, 1, 0, a), h1 = H + .035;
  const quads = () => ({ P: new Float32Array(N * 4), Q: new Float32Array(N * 4), L: new Float32Array(N * 4) }), cur = quads(), from = quads(), vis = quads();
  const arc = new Float32Array(N), spin = new Float32Array(N * 4), flip = new Float32Array(N), sorted = new Uint8Array(N), sortP = new Float32Array(N), sd = rng(99), seeds = Float32Array.from({ length: N }, () => sd());
  let to = null, name = '', clock = 0, moving = false, time = 0, MOVE = 1.15, hand = null, live = rng(Date.now() & 65535);
  const props = [], later = []; // props: figures, houses, cards; later: things that happen in a moment
  const after = (s, fn) => later.push([time + (calm ? s * .2 : s), fn]), emit = (ev, d) => { if (api.on) api.on(ev, d || {}) };

  // one arrangement of the 720 lights: position, scale, turn, light, temperature, drift, and when each one moves and switches on
  const plan = sc => { const o = { ...quads(), D: new Float32Array(N), E: new Float32Array(N), G: Array(N).fill(null), anchors: {} };
    const put = (i, x, y, z, { s = 1, q = UP, l = 0, t = .5, a = 0, d = 0, e = 0, g = null } = {}) => { o.P.set([x, y, z, s], i * 4); o.Q.set(q, i * 4); o.L.set([l, t, a, 0], i * 4); o.D[i] = d; o.E[i] = e; o.G[i] = g };
    const r = rng(sc.seed || 5), hide = i => { for (; i < N; i++) put(i, (r() - .5) * 26, -2 - r() * 3, (r() - .5) * 20, { d: r() * .5 }) };
    // lights without a part in the picture lie switched off around it, clear of the words
    const rest = (i0, r0, r1, yw, hw, show) => { const seen = []; for (let i = i0; i < N; i++) { let x, z, k = 0; do { const a = yw - Math.PI / 2 + (r() - .5) * 3.5, R = Math.sqrt(mix(r0 * r0, r1 * r1, r())); x = Math.cos(a) * R; z = Math.sin(a) * R } while ((x * Math.cos(yw) - z * Math.sin(yw) < -hw || seen.some(v => Math.hypot(v[0] - x, v[1] - z) < 1.7)) && ++k < 12);
      const on = i - i0 < show && k < 12; if (on) seen.push([x, z]); put(i, x, on ? H / 2 : -2 - r() * 3, z, { q: yaw(r() * TAU), d: r() * .5 }) } };
    // a quiet floor of lights that are off
    const ground = (i0, nx, nz, z0, p = 1.12) => { let i = i0; for (let k = 0; k < nx * nz && i < N; k++, i++) put(i, (k % nx - (nx - 1) / 2) * p, H / 2, z0 + Math.floor(k / nx) * p, { l: .012, t: .1, d: r() * .4 }); hide(i) };
    return Object.assign(o, sc.plan(put, r, { hide, rest, ground }, o.anchors)) };

  // change one light of the current picture; it glides there
  const lamp = (i, o) => { const j = i * 4; if (o.p) to.P.set(o.p, j); if (o.s != null) to.P[j + 3] = o.s; if (o.q) to.Q.set(o.q, j); if (o.l != null) to.L[j] = o.l; if (o.t != null) to.L[j + 1] = o.t; if (o.a != null) to.L[j + 2] = o.a; if ('g' in o) to.G[i] = o.g; if (o.at) { cur.P.set(o.at, j); cur.L[j] = 0 } };
  // change many at once, with a proper throw
  const shift = (fn, m = 1.05) => { from.P.set(vis.P); from.Q.set(vis.Q); from.L.set(vis.L); fn(); clock = 0; moving = true; MOVE = m; throwAll() };
  const throwAll = () => { for (let i = 0; i < N; i++) { const j = i * 4, L = Math.hypot(to.P[j] - from.P[j], to.P[j + 1] - from.P[j + 1], to.P[j + 2] - from.P[j + 2]); arc[i] = L > .6 ? Math.min(5, .8 + L * .16) * (.5 + seeds[i]) : 0; spin.set(qAxis(seeds[i] - .5, .3, seeds[(i * 7) % N] - .5, 1), j) } };

  const add = (kind, p, o = {}) => { const m = { kind, p: [...p], q: o.q || UP, s: 0, ts: o.s ?? 1, S: o.S || [1, 1, 1, 0], l: 0, tl: o.l || 0, t: o.t ?? .5, tt: o.t ?? .5, T: o.T || null, mode: o.mode || 0, from: time + (calm ? 0 : o.d || 0), y: 0, seed: live(), hot: 0, out: false, mv: null }; props.push(m); return m };
  const move = (m, b, { d = 0, t = .7, h = 0, q, then, fall } = {}) => { m.mv = { b, q, t0: time + (calm ? 0 : d), t1: calm ? .001 : t, h, then, fall } };
  const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = [0, 1, 2, 3].map(c => mix(a[c] * s, b[c], t)), m = Math.hypot(...q) || 1; return q.map(v => v / m) };

  /* ------------------------------------------------ the pictures: how the lights stand, and what a visitor can do ------------------------------------------------ */
  const TW = '82e65a7d23ac846ba65ad5ee63f86a85a9f7ac60b35665c06c16dd64258850fa6748f8727c552c9c290a773a2d6903a38f197e83392053564b5a7d495d49255688f07bc8597657af5546877e7c0f7115cd8364b3a3a6f16bff045f05cb8b27336a98ac67ae62762b189522929b963071b4ac4a1af26604406298ab714b4e8d5461508b867be8f984261363c7f4a7e555545c1e8a4423c0e15b5f97fd4b37c976589852ac68656af1a9606f54fb5c9944378421418106f8a482b49f12d289db1a54b7fe45c97e4848fb6b0cb067d64c9605305ab7f38f5ac274fb5a5d1c2e83f738710d5250e8aa85ea7b92913172bf039e07f69a3518a0a7945617bb7e72dfa3b3549804d76578e99cf4e14cea514c68a376eabf806c479019e791bae597da18ab94475e5be98e061aa5c4666efa73a135f591c3e25dcc7572276c5257687904c0848b6a6a9de89e153b630ccb6a7bfd44a8e18c63cc772a7c52aacd6a8eae74b46ca0259a737ba19513958d578a87d6809849abafa1bb670a576c1d0e7b09c544da2682429c55b98777e28c4c276194aa597e05838ca9c9b5c13d7ccb7ab86174a7d209704cc19616926f28016b662346c78f6c58655d2a104ec6a1a2515858c6ca9d45cf5d1968a730bfa290267db36c806b64a6361c4a2aa17fa8e899c6bfa5a669a4b06387b58087c1d69ff47160ca9a87e47d7a4655631c6d7d2a9d66bc29889aa09235fd60c9747fc46c6bb690871bea6d694198d597895b8f557b9c83b5ae6f1ac77b232a6eb7198c9b555108e84aec067a597b6817e39228f1b381f4448a81a170ab7669b560fae57c46ea7ed99b6fd84a88e1196ff8a69797617e028d68a7117ec9e188c17187e8b45e46d09da17470144284d80454d8a9a9551d5fd8e4ab44855388516509789f838a763d846a9a8944893086d3e9a3a4296abadf80d838599c005b653a85bb1e4888bda4e1b196648d4847318867bc828a657574f784078c554a427a4aa2ba01a97e44d747cb6555ba0771f3616719426e8df7598a5984c43fa47398a402ff8bd558ab036c740713662a00a584ffb5e38c8829c17885ac6c6d859e18519072459247749b02755d79ba9757b583c34f4cd83289587c5fb4a0586cf166a53a73adee80a96675ccb55b267f9350e48ee3467a924e4c3b57a1b74077dc684fa6567a8474a386b25d7b6a7f57495689309eb32796423b9a12cc9334e27b9a158432f9afd3378384fe6ce4b0a3020488c5f95ffcb37d73edaf22db6ef3aa584c4f78036e90c53a494945b2a1878884c95169208051819bb7b5885b56456afba3255d518b3669f97d4f9c18aa21bf4d0bbb78b9edacb17f9f86eb8476b68a397065f82c5fcbaeb42282b422c4720ea086e2696226b684388c8bd5c2a924175de4eabd116a9581756d19c7a861524ed9c27ff3238e17f6620c1d786b8d8f871c3fda1e66a8a38e4a8062862e74192e8036aa5245ff896a059cb3e696963f5a979ab4723441fa5a5ebd896899bfb0628f9246617bd8ae709bd783954674539f643bda95e80e6cf8ea4fe805943343740c19559d2c7902d26fe4ff8329af56b7717e661c9e64297273e4afd2458d46768976c765bb5e6edc79b144326a85736384e69df6b09515cba8e2dc94f1dc557a9a55d717b190c53f7a9099783b475b3140d9dc81cb2b93a43670890091c4829b23ae680b2444589d8e841eb671c5664aa28798ef4c79897462d643e8565e262c90b3067ae7c9a1a67a6dffafa4c2567a5ae785096a6ccb2f78f93675e3249901a7ba60eda882788f938e86dae58c42087c280a7ee7997426a76716bd8db86267eda059088f5e77b28134146f674e6cfa3d76dbd87a9cd04b96de9f923dae11fc81c24587e7616c9bbe6a7f5f91018f731aa256260a75941e61fb7c94a5727ad20b422968af00fe845208a963ba9a636161f9ff72ae426b935d4959916a3b7173e8e07b1738b0647b7f98894e8ca46349b6a7433680ba938d415689d3288598524c5c6545c9cf9ba67761a4506fb3148e59228177d876e843718f615ca84c684d435f375eaf84ba565bdbad413d5d18a0abc2406c552b70ea147a842b715da656eaf992e845b3c302795c1aa734b364cd10627dcb7f066c7a9a5c9830e5929a955e4a5e49c9d35399c38956405b05995a7bac4f686661383d5179846cde4f69891574e97274b9f9808bb27e6ace6219256357a65f557870d6ca52acb8ade3bab1c147a6559899413f5037b0770d29487823aa30fd4ca9006ad45367e7919bb0a179cb3f826a035b1ab59b85696664a1466aba51cbd684c19699a8a0a0563a5ac74c5829b54e895970561db0c38889c81a86d2b5a114ba89951eac12a08055d558c64977854857e5729566e2677bac7ad78387070092e7d69582e19af1fe85ba389118a270766260e705ba4131511a0e77d3f15bd70b71d9bb98c956a042864f47189703e641f9a0721d0695d8969da104938999810af39052af619b379cf7689f51c552994f9718ff75065762b5ca836ac444c7f07f7a2f8e04f97348216f1c269ad482838be268685d939940718b0657c8377cc1bf82e8ca8ad37f93972551bd0249aa216ab81e8d86d1628a4eb433dc8a6a5d8982317df9359051f4642d76a595d759595f7019756437439e50578051f16655fd5c8b0c6556f0730a5981f3aa679cd289792b77e6fe60087c6b4c5b78e3b67c5bd0579ca3673c779ca7157bc6a1a13510b360fe86b3927d9b1b8b22d94e5aae8da4b0833c19ae34024cb9fe5b9cbe606679a5e3e3abf4e7607d3e6aaa0e9955f65ae8e89015969d68ba8bb27e6845b577b8e6898bc66f1b7f590b50910a3a4e5b028eab135d7d028b0ad498871074a5edac031648abaf9459ec6c03fa6c25e570a7b2784614a1a3e199031c6bd7c97e9a627567f47368695276cf76d7657836ab6673f6662e0cb6e0eb6cb7847c15dd6566819146bbb5c341485a5e8d3a268dc0f95909f068b4f56a174b7c5c6f8c88c88d11bb72fc6974258c6da59d71154f61552fa37105';
  const DRAFT = ['EEOEOEE', 'LOLLLLO', 'OLLOEEL', 'EEEOELO', 'LLOLLOE'].map(r => [...r]); // nobody goes from an evening straight into a morning
  const FIX = { rule: [[3, 5, 'E']], taste: [[2, 1, 'E'], [2, 2, 'E']], human: [[1, 3, 'O'], [1, 1, 'L']] };
  const MET = { rule: n => n.filter(v => v[5] === 'E').length > 2, taste: n => n[2].filter(x => x === 'E').length > n[2].filter(x => x === 'L').length, human: n => n[1][3] === 'O' }; // the board decides whether a wish is met, however the visitor got there
  const LOOK = { E: { l: .95, t: .30 }, L: { l: .62, t: .0 }, O: { l: 0, t: .1 } }, MONTHS = [16.7, 25.7, 34.0, 37.7, 38.1, 38.9, 40.6];
  const FLOOR = { hover: 1, live: 1 };

  const SCENES = {
    /* loose work above, a clean grid below. Sweep the pieces home and people step on */
    order: { seed: 4890, plan(put, r) { const p = 1.1, home = new Float32Array(N * 4), loose = []; let i = 0;
        for (let z = 0; z < 24; z++) for (let x = 0; x < 30; x++, i++) { const X = (x - 14.5) * p, Z = (z - 11.5) * p, u = x / 29, far = 1 - z / 23, up = r() < .08 + .36 * smooth(.25, 1, u * .55 + far * .5) && u > .16, h = up ? 1.1 + 10 * Math.pow(r(), 1.25) * (.45 + .55 * far) : 0, k = Math.min(1, h / 6), wave = .5 + .5 * Math.sin(X * .33 + Z * .21) * Math.cos(Z * .27 - X * .08);
          if (up) loose.push(i); home.set([X, H / 2, Z, up ? .35 + .6 * Math.pow(wave, 1.4) : 0], i * 4);
          put(i, X + (r() - .5) * k * 7, H / 2 + h, Z + (r() - .5) * k * 7, { q: up ? qRand(r).map((v, j) => mix(UP[j], v, .15 + .85 * k)) : UP, l: up ? .10 + .5 * Math.pow(r(), 5) : .16 + .84 * Math.pow(wave, 1.7), t: up ? .9 : .06 + .5 * smooth(.3, 1, wave) * u, a: up ? .3 + k : 0, d: r() * .7, e: .5 + u * .7 }) }
        return { cam: { t: [1, 2.6, 1], yaw: .5, pitch: .36, hw: 13, hh: 8.6, fov: .62, glow: .07 }, ...FLOOR, home, loose } },
      play() { const left = new Set(to.loose), all = left.size, men = [], slot = i => [to.home[i * 4], H, to.home[i * 4 + 2]]; let fin = false, tick = 0;
        const spots = [[-8, 7.6, -4], [-1, 10.0, -7], [5, 7.4, -3], [-3.6, 5.2, 2], [2, 4.4, 5.6], [-9.6, 4.0, 1], [5.6, 10.8, -9], [7.4, 4.6, .5]], words = spots.map((p, k) => add(CARD, [p[0] + 1, p[1], p[2]], { S: [5, 1.72, .16, .2], T: 'w' + k, l: .72, q: qMul(yaw(.5 + (live() - .5) * .4), qAxis(live() * .3 - .1, 0, live() - .5, .3)), d: .5 + k * .1 }));
        const home = i => { if (!left.delete(i)) return; sorted[i] = 1; emit('order', { left: left.size, all }) };
        const people = () => { if (men.length) return; const seen = []; for (let k = 0; k < 34; k++) { let i, n = 0; do i = Math.floor(live() * N); while (seen.some(v => Math.hypot(slot(v)[0] - slot(i)[0], slot(v)[2] - slot(i)[2]) < 2.4) && ++n < 30); seen.push(i); const s = slot(i), a = Math.atan2(s[2], s[0]) + (live() - .5) * .8, m = add(MAN, [Math.cos(a) * 21, 0, Math.sin(a) * 17], { s: 1.6, l: .95, t: .92, d: k * .05 }); m.at = i; men.push(m); move(m, s, { d: .1 + k * .05, t: 1.3, h: 2.4, then: () => lamp(i, { l: .9, t: .8 }) }) } emit('people') };
        const finish = () => { if (fin) return; fin = true; hand.done = true; [...left].forEach((i, k) => after(k * .008, () => { left.delete(i); sorted[i] = 1 })); words.forEach((m, k) => { if (!m.out) after(k * .05, () => drop(m)) }); after(.2, () => emit('order', { left: 0, all })); after(.8, people) };
        const drop = m => { if (m.gone) return; m.gone = 1; move(m, [m.p[0], .4, m.p[2]], { t: .5, q: FACE, fall: 1, then: () => { m.out = true } }) };
        if (hand0.tidy) { sorted.fill(1); sortP.fill(1); left.clear(); words.forEach(m => { m.out = true }); fin = true; after(.6, people) }
        return { touch: () => [], finish,
          sweep(x, y, R) { if (fin) return; for (const i of left) { const j = i * 4, q = project([vis.P[j], vis.P[j + 1], vis.P[j + 2]]); if (Math.hypot(q[0] - x, q[1] - y) < R) home(i) } words.forEach(m => { const q = project(m.p); if (!m.gone && Math.hypot(q[0] - x, q[1] - y) < R * 1.3) drop(m) }); if (left.size < all * .45) { hand0.tidy = true; finish() } },
          update(dt) { if (!fin && calmed > .8) { hand0.tidy = true; finish() } tick += dt; if (men.length && tick > .55 && !calm) { tick = 0; const m = men[Math.floor(live() * men.length)]; if (!m.mv) { const dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(live() * 4)], x = m.at % 30 + dir[0], z = Math.floor(m.at / 30) + dir[1], i = z * 30 + x; if (x > 0 && x < 29 && z > 0 && z < 23 && !men.some(o => o.at === i)) { m.at = i; move(m, slot(i), { t: .5, h: .5, then: () => lamp(i, { l: .9, t: .8 }) }) } } } } } } },

    /* NT$0.94M a month, then the same amount stacked until it is 3.6 times as much. A tap counts it again */
    revenue: { plan(put, r, { hide }, A) { for (let k = 0; k < 94; k++) { const y = Math.floor(k / 24); put(k, -4.5 + (k % 6 - 2.5) * 1.05, .34 + H / 2 + y * h1, (Math.floor(k % 24 / 6) - 1.5) * 1.05, { l: .62, t: .10, d: y * .05, e: y * .05 + .4 }) } hide(94); A.a = [-4.5, .34 + 4 * h1 + .7, 0];
        return { cam: { t: [.1, 4.7, 0], yaw: .46, pitch: .19, hw: 8.9, hh: 6.9, fov: .5 } } },
      play() { const A = to.anchors, at = k => [4.3 + (k % 6 - 2.5) * 1.05, .34 + H / 2 + Math.floor(k / 24) * h1, (Math.floor(k % 24 / 6) - 1.5) * 1.05], top = v => [4.3, .34 + Math.ceil(v / 24) * h1 + .7, 0], base = [-4.5, 4.3].map(x => add(BOX, [x, .15, 0], { S: [7.1, .55, 5, 0], l: .5, t: .1 })); let run = 0, n = 0;
        const count = () => { const id = ++run, wait = n ? .5 : 0; hand.done = true; delete A.b; delete A.g; for (let k = 0; k < n; k++) lamp(94 + k, { s: 0, l: 0 }); n = 0;
          [94, 188, 282, 340].forEach((v, step) => after(wait + step * .68, () => { if (id !== run) return; for (let k = n; k < v; k++) { const p = at(k); lamp(94 + k, { p, s: 1, q: UP, l: [.55, .66, .84, 1][step], t: [.10, .40, .70, .94][step], at: [p[0], p[1] + 5 + live() * 5, p[2], 1] }) } n = v; A.g = top(v); emit('times', { step });
            if (step === 3) after(.8, () => { if (id === run) { delete A.g; A.b = top(340) } }) })) };
        return { touch: () => [{ id: 0, p: [-4.5, 1.6, 0], r: 3 }, { id: 1, p: [4.3, 4.6, 0], r: 4.4 }], hover(i) { base.forEach((m, k) => { m.hot = k === i ? .5 : 0 }) }, tap: count, count } } },

    /* a week on a board. Tap a shift to change it: what the visitor changes turns warm */
    roster: { plan(put, r, { hide }, A) { const a = .72, u = [0, Math.sin(a), -Math.cos(a)], tilt = qAxis(1, 0, 0, a), cell = (w, d, up = 0) => [1.2 + (d - 3) * 2.02, 4.5 + u[1] * (2 - w) * 2.02 + Math.cos(a) * up, u[2] * (2 - w) * 2.02 + Math.sin(a) * up];
        for (let i = 0; i < 35; i++) { const w = Math.floor(i / 7), d = i % 7, v = DRAFT[w][d]; put(i, ...cell(w, d), { s: 1.84, q: tilt, ...LOOK[v], g: 'g' + v, d: .1 + d * .05 + w * .03, e: .7 + d * .08 + w * .04 }) } hide(35);
        for (let w = 0; w < 5; w++) A['r' + w] = cell(w, -1.95, .2); for (let d = 0; d < 7; d++) A['d' + d] = cell(-1.0, d, .3);
        return { cell, tilt, cam: { t: [-.35, 4.5, 0], yaw: -.14, pitch: .34, hw: 10.3, hh: 6.1, fov: .46, glow: .10 } } },
      play() { const now = DRAFT.map(v => [...v]), held = f => MET[f](now), { cell, tilt } = to; add(CARD, cell(2, 2.42, -.62), { S: [17.6, 11.2, .3, .5], q: qMul(tilt, qAxis(1, 0, 0, -Math.PI / 2)), l: .12, t: .1 });
        const men = now.map((_, w) => add(MAN, cell(w, -1.12, -.25), { s: 1.4, l: .42, t: .9, d: .4 + w * .08 }));
        const tell = () => { let n = 0; now.forEach((v, w) => v.forEach((x, d) => n += x !== DRAFT[w][d])); emit('roster', { n, rate: Math.round(n / 35 * 100), used: Object.keys(FIX).filter(held) }) };
        const set = (w, d, v) => { if (now[w][d] === v) return; now[w][d] = v; const i = w * 7 + d, ch = v !== DRAFT[w][d]; flip[i] = 1; after(.2, () => lamp(i, { ...(ch ? { l: 1, t: .93 } : LOOK[v]), p: cell(w, d, ch ? .5 : 0), g: 'g' + v })); const m = men[w]; m.tl = 1; move(m, cell(w, -1.12, -.25), { t: .5, h: 1.3 }); after(1.1, () => { m.tl = .42 }) };
        return { touch: () => now.flatMap((v, w) => v.map((_, d) => ({ id: w * 7 + d, p: cell(w, d, .3), r: .95 }))), tap(i) { const w = Math.floor(i / 7), d = i % 7; set(w, d, { E: 'L', L: 'O', O: 'E' }[now[w][d]]); hand.done = true; tell() },
          hover(i) { for (let k = 0; k < 35; k++) if (k === i) { const w = Math.floor(k / 7), d = k % 7; lamp(k, { p: cell(w, d, .4) }) } else if (to.hot === k) { const w = Math.floor(k / 7), d = k % 7; lamp(k, { p: cell(w, d, now[w][d] !== DRAFT[w][d] ? .5 : 0) }) } to.hot = i },
          fix(f) { const on = held(f); FIX[f].forEach(([w, d, v], k) => after(k * .12, () => { set(w, d, on ? DRAFT[w][d] : v); tell() })); hand.done = true }, reset() { now.forEach((v, w) => v.forEach((_, d) => set(w, d, DRAFT[w][d]))); tell() } } } },

    /* one care log, two ways to write it up. 43 of 100 customers tried it */
    summary: { plan(put, r, { hide }) { hide(0); return { cam: { t: [0, 3.55, 1], yaw: 0, pitch: .30, hw: 9.3, hh: 5.9, fov: .46, glow: .12 } } },
      play() { const pos = [[-3.05, 4.75, -1.8], [3.05, 4.75, -1.8]], cards = ['sa', 'sb'].map((T, k) => add(CARD, pos[k], { S: [5.35, 6.6, .24, .32], T, l: .60, q: yaw(k ? -.13 : .13), d: .7 + k * .15 })), order = [...Array(100)].map((_, i) => [live(), i]).sort((a, b) => a[0] - b[0]).map(v => v[1]); // spread out, so the 43 do not look like a vote for the card above them
        const logs = [...Array(16)].map((_, k) => { const m = add(CARD, [(live() - .5) * 17, 5 + live() * 5.5, -3 - live() * 6], { S: [1.7, 2.2, .06, .08], T: 'log', l: .34, q: qMul(yaw((live() - .5) * 1.4), qAxis(0, 0, 1, (live() - .5) * 1.2)) }); move(m, [pos[k % 2][0], 4.4, -2.1], { d: .5 + k * .06, t: .8, h: .8, q: UP, then: () => { m.out = true } }); return m });
        const homes = order.map(i => add(HOUSE, [(Math.floor(i / 5) - 9.5) * .84, 0, 1.6 + i % 5 * 1.42], { s: .74, l: .02, t: .86, d: .3 + i * .004 })); let lit = false;
        const light = () => { if (lit) return; lit = true; for (let i = 0; i < 43; i++) after(i * .035, () => { homes[i].tl = 1; move(homes[i], homes[i].p.slice(), { t: .35, h: .5 }); emit('homes', { n: i + 1 }) }) };
        return { touch: () => cards.map((m, k) => ({ id: k, p: m.p, r: 2.6 })), hover(i) { cards.forEach((m, k) => { m.hot = k === i ? .2 : 0 }) }, light,
          tap(i) { hand.done = true; cards.forEach((m, k) => { const on = k === i; m.tl = on ? .95 : .20; m.ts = on ? 1.06 : .95; move(m, [pos[k][0], pos[k][1], pos[k][2] + (on ? 1.1 : -.8)], { t: .55 }) }); emit('summary', { pick: i }); after(.5, light) } } } },

    /* 720 daycare centers in Taiwan. A tap opens the first one, and it spreads to 150 */
    share: { plan(put, r) { for (let i = 0; i < N; i++) { const x = parseInt(TW.substr(i * 6, 3), 16) / 4095, z = parseInt(TW.substr(i * 6 + 3, 3), 16) / 4095; put(i, (x - .5) * 30, H * .24, (z - .5) * 30, { s: .47, l: .075, t: .08, d: z * .5 + r() * .2, e: .4 + z * .6 }) } return { cam: { t: [.3, 0, .2], yaw: -.30, pitch: .84, hw: 9.2, hh: 12.0, fov: .46, glow: .13 }, hover: 1 } },
      play() { let n = 0, run = 0, homes = []; const P = i => [to.P[i * 4], to.P[i * 4 + 2]];
        const open = i0 => { const id = ++run; homes.forEach(m => { m.out = true }); homes = []; for (let i = 0; i < N; i++) lamp(i, { l: .075, t: .08 }); const [a, b] = P(i0), far = i => Math.hypot(P(i)[0] - a, P(i)[1] - b), rank = [...Array(N)].map((_, i) => [i === i0 ? -1 : live() + far(i) * .012, i]).sort((p, q) => p[0] - q[0]).slice(0, 150).map(([, i]) => [far(i), i]).sort((p, q) => p[0] - q[0]); n = 0; hand.done = true;
          rank.forEach(([, i], k) => after(k ? .35 + Math.pow(k / 150, .7) * 2.5 : 0, () => { if (id !== run) return; const [x, z] = P(i); lamp(i, { l: 3, t: .82 }); const m = add(HOUSE, [x, .16, z], { s: .58, l: 2.3, t: .84, q: yaw(-.12) }); move(m, [x, .16, z], { t: .4, h: 1.4 }); homes.push(m); emit('share', { n: ++n }) })) };
        const near = (x, y) => { let b = 1e9, bi = 0; for (let i = 0; i < N; i++) { const q = project([P(i)[0], .2, P(i)[1]]), d = Math.hypot(q[0] - x, q[1] - y); if (d < b) { b = d; bi = i } } return [bi, b] };
        return { touch: () => [], tapAt(x, y) { const [i, d] = near(x, y); if (d < 40) { open(i); return true } }, near: (x, y) => near(x, y)[1] < 26, open() { open(330) } } } },

    /* 100 figures for 100% of customers: 41 use only the new version, 37 have tried it, 22 never have. The visitor decides about the old one */
    adoption: { plan(put, r, { hide }, A) { const p = 1.12; for (let i = 0; i < 216; i++) { const old = i >= 108, k = i % 108, c = k % 9, w = Math.floor(k / 9); put(i, (old ? -1 : 1) * (1.0 + (c + .5) * p), 2.6 - H / 2, (w - 5.5) * p, { l: old ? .10 : .40 + .2 * r(), t: old ? .35 : .05, d: c * .03 + r() * .2, e: .5 + c * .05 }) } hide(216);
        return { cam: { t: [0, 2.1, .6], yaw: -.20, pitch: .44, hw: 12.4, hh: 7.8, fov: .5, glow: .12 } } },
      play() { const p = 1.12, A = to.anchors, tile = (old, c, w) => [(old ? -1 : 1) * (1 + (c + .5) * p), 2.6, (w - 5.5) * p], front = x => [x, .95, 7.5], Y = 2.6 - H / 2,
          deal = (old, c0, c1) => { const a = []; for (let c = c0; c <= c1; c++) for (let w = 0; w < 12; w++) a.push([live(), tile(old, c, w)]); return a.sort((x, y) => x[0] - y[0]).map(v => v[1]) },
          NEW = deal(0, 4, 8), LAND = deal(0, 0, 3), MID = deal(1, 0, 3), FAR = deal(1, 5, 8), BACK = [...MID.slice(37), ...deal(1, 4, 4), FAR[22]],
          LK = { new: [.95, .92], tried: [.66, .56], never: [.36, .18], old: [.46, .36], warn: [.95, 1.42] }, look = (m, g) => { [m.tl, m.tt] = LK[g] },
          men = [...Array(100)].map((_, k) => { const g = k < 41 ? 'new' : k < 78 ? 'tried' : 'never', home = k < 41 ? NEW[k] : k < 78 ? MID[k - 41] : FAR[k - 78], m = add(MAN, home, { s: 1.32, l: LK[g][0], t: LK[g][1], d: .5 + live() * .5 }); m.g = g; m.home = home; return m });
        let run = 0, down = false, cost = 0, gate = false;
        const names = () => { Object.assign(A, { never: front(-8.4), tried: front(-3.2), new: front(7.2) }); delete A.rest; delete A.cost; delete A.gate }; names();
        // everything as it is today; says whether something had to be put back
        const back = () => { run++; let moved = down || cost > 0 || gate;
          if (down) { down = false; shift(() => { for (let i = 108; i < 216; i++) { const k = i - 108; lamp(i, { p: [-(1.0 + (k % 9 + .5) * p), Y, (Math.floor(k / 9) - 5.5) * p], q: UP, l: .10 }); to.D[i] = live() * .25; to.E[i] = .4 } }) }
          for (let i = 216; i < 216 + cost; i++) lamp(i, { s: 0, l: 0 }); cost = 0;
          if (gate) { gate = false; for (let w = 1; w < 10; w++) lamp(w * 9 + 3, { p: [tile(0, 3, w)[0], Y, tile(0, 3, w)[2]], l: .5, t: .05 }) }
          men.forEach(m => { look(m, m.g); if (m.mv || Math.hypot(m.p[0] - m.home[0], m.p[1] - m.home[1], m.p[2] - m.home[2]) > .05) { moved = true; move(m, m.home, { t: .7, h: 2.2, q: UP, d: .1 + live() * .3 }) } }); names(); return moved };
        // who had only tried the new version is known for the last month alone
        const month = i => { const v = Math.round(MONTHS[i]), last = i === 6; men.forEach((m, k) => { if (k > 40) return look(m, last ? m.g : 'old'); const on = k < v, b = on ? m.home : BACK[k - 17], [x, , z] = m.mv ? m.mv.b : m.p; look(m, on ? 'new' : 'old'); if (Math.hypot(x - b[0], z - b[2]) > .1) move(m, b, { t: .75, h: 2.6, q: UP, d: live() * .3 }) });
          if (last) names(); else { delete A.never; delete A.tried; A.rest = front(-6) } };
        const choose = c => { const wait = back() ? 1 : .05, id = run, go = (s, fn) => after(wait + s, () => { if (id === run) fn() }); hand.done = true;
          if (c === 0) go(0, () => { down = true; shift(() => { for (let i = 108; i < 216; i++) { lamp(i, { p: [-(.2 + live() * 12.2), .25 + live() * .5, (live() - .5) * 15.5], q: qRand(live), l: 0 }); to.D[i] = .12 + live() * .3; to.E[i] = .1 } }, .85);
            men.forEach((m, k) => { if (k < 41) return; if (k < 78) { look(m, 'warn'); return move(m, LAND[k - 41], { d: live() * .16, t: .8, h: 3.4, q: UP }) }
              m.tt = 2; m.tl = .6; move(m, [m.home[0] + (live() - .5) * 2.4, .32, m.home[2] + (live() - .5) * 2.4], { d: .2 + live() * .28, t: .55, fall: 1, q: qMul(yaw(live() * TAU), qAxis(1, 0, 0, Math.PI / 2 * (.8 + live() * .3))) }) }); A.tried = front(2.9); A.new = front(8.6) });
          if (c === 1) for (let k = 0; k < 27; k++) go(.1 + k * .13, () => { const x = -11.4 + k * 1.12; lamp(216 + k, { at: [x, 6, 8.9, .9], p: [x, H / 2, 8.9], s: .92, q: UP, l: .9, t: 1.35 }); cost = k + 1; A.cost = [x, 1.05, 8.9]; if (k === 2) { delete A.never; delete A.tried; delete A.new } });
          if (c === 2) { MONTHS.forEach((_, i) => go(i * .62, () => { month(i); emit('month', { i }) }));
            go(4.6, () => { gate = true; for (let w = 1; w < 10; w++) { const q = tile(0, 3, w); lamp(w * 9 + 3, { p: [q[0], Y + .24, q[2]], l: 1, t: .95 }) } A.gate = [tile(0, .9, 0)[0], 3.7, tile(0, 3, 0)[2] - .6] }) } };
        return { touch: () => [], month(i) { if (down || cost || gate) back(); month(i) }, choose, reset: back } } },

    /* ten services that all passed the AI's tests. One of them is wrong on realistic data: release it, or check first */
    services: { plan(put, r, { hide }) { for (let n = 0; n < 10; n++) { const x = (n % 5 - 2) * 3.9, z = n < 5 ? -3.1 : 3.1; put(n, x, 2.62, z, { s: 1.15, l: .8, t: .04, d: n * .05, e: .8 + n * .06 }); put(10 + n, x, -3, z, { s: .7 }) } hide(20); return { cam: { t: [0, 1.4, 0], yaw: .30, pitch: .44, hw: 10.4, hh: 6.2, fov: .5, glow: .12 } } },
      play() { const bad = 6 + Math.floor(live() * 3), done = new Set(), at = n => [(n % 5 - 2) * 3.9, 0, n < 5 ? -3.1 : 3.1], body = [...Array(10)].map((_, n) => { const [x, , z] = at(n); return { b: add(BOX, [x, 1.15, z], { S: [3.0, 4.1, 2.5, 0], l: .22, t: .05, d: n * .05 }), c: add(CARD, [x, 1.22, z + 1.27], { S: [2.55, 1.02, .08, .14], T: 'pass', l: .62, d: .3 + n * .06 }) } }); let run = 0, users = [];
        const mark = (n, ok) => { const [x, , z] = at(n), { b, c } = body[n]; c.T = ok ? 'ok' : 'bad'; c.tl = ok ? .8 : 1; b.tt = ok ? .95 : 2; b.tl = ok ? .45 : 1; lamp(n, ok ? { p: [x, 2.62, z], q: UP, a: 0, l: 1, t: .95 } : { p: [x + 1.7, 3.3, z + .8], q: qRand(live), a: .6, l: 1, t: 2 }); [c, b].forEach(m => move(m, m === c ? [x, 1.22, z + 1.27] : [x, 1.15, z], { t: .3, h: ok ? .25 : .6 })) };
        const drop = (n, then) => { const id = run, [x, , z] = at(n), i = 10 + n; lamp(i, { at: [x, 9, z, .7], p: [x, 9, z], s: .7, l: 1, t: .5 }); after(.05, () => lamp(i, { p: [x, 2.7, z] })); after(.55, () => { lamp(i, { s: 0, l: 0 }); if (id === run) then() }) };
        const check = n => { if (done.has(n)) return; done.add(n); hand.done = true; drop(n, () => { mark(n, n !== bad); emit('services', { n: done.size, found: done.has(bad), wrong: n === bad }) }) };
        const back = () => { run++; const moved = done.size > 0 || users.length > 0; done.clear(); users.forEach(m => { m.out = true }); users = []; if (moved) body.forEach(({ b, c }, n) => { const [x, , z] = at(n); c.T = 'pass'; c.tl = .62; b.tl = .22; b.tt = .05; lamp(n, { p: [x, 2.62, z], q: UP, a: 0, l: .8, t: .04 }); lamp(10 + n, { s: 0, l: 0 }) }); return moved };
        // released at once: a customer stands at every service, and one of them finds the mistake
        const release = go => { body.forEach((_, n) => { const [x, , z] = at(n); go(.1 + n * .05, () => { const m = add(MAN, [x + 1.95, 0, z + 4.2], { s: 1.7, l: .95, t: .92 }); users[n] = m; move(m, [x + 1.95, 0, z + .9], { t: .8, h: .5 }); lamp(n, { l: 1, t: .95 }); body[n].b.tl = .4; body[n].b.tt = .95 }) });
          go(1.9, () => { done.add(bad); mark(bad, false); const m = users[bad]; m.tt = 2; m.tl = 1; move(m, [m.p[0], 0, m.p[2] + 1.5], { t: .5, h: 1.5 }) }) };
        const all = go => { [...Array(10)].map((_, n) => n).filter(n => !done.has(n)).forEach((n, k) => go(k * .16, () => check(n))) };
        const choose = c => { const wait = back() ? .5 : .05, id = run, go = (s, fn) => after(wait + s, () => { if (id === run) fn() }); hand.done = true; if (c === 0) return release(go); all(go); go(4.4, () => drop(bad, () => mark(bad, true))) }; // back to the AI, fixed, checked once more
        return { touch: () => body.map((_, n) => ({ id: n, p: [at(n)[0], 1.3, at(n)[2]], r: 1.7 })), hover(i) { body.forEach((o, n) => { o.b.hot = o.c.hot = n === i ? .22 : 0 }) }, tap(n) { if (users.length) back(); check(n) }, choose, reset: back, all() { all((s, fn) => after(s, fn)) } } } },

    /* one step for every month since March 2018. The small figure is Liz, and the visitor walks her */
    career: { plan(put, r, { hide }) { const now = new Date(), M = Math.min(140, (now.getFullYear() - 2018) * 12 + now.getMonth() - 1); let i = 0; const at = m => { const a = 1.15 - m / M * TAU * 2.62; return [a, m * 12.5 / M] };
        for (let m = 0; m < M; m++) { const [a, y] = at(m), g = m < 16 ? 0 : m < 83 ? 1 : 2; for (let j = 0; j < 5; j++, i++) { const R = 5.4 + j * 1.03; put(i, Math.cos(a) * R, H / 2 + y - 1.6, Math.sin(a) * R, { s: 0, q: yaw(-a), l: .05, t: [.04, .45, .95][g], d: m * .004 }) } } hide(i);
        return { M, at, cam: { t: [0, 6.9, 0], yaw: .3, pitch: .38, hw: 11.6, hh: 10.9, fov: .5 }, live: 1 } },
      play() { const { M, at } = to, me = add(MAN, [0, 0, 0], { s: 2.7, l: 1, t: .95 }), core = [add(BOX, [0, 1.5, 0], { s: 2.6, l: 1.5, t: .03, q: qMul(yaw(.3), qAxis(1, 0, 0, .9)) }), add(HOUSE, [0, 2.2, 0], { s: 4.2, l: .9, t: .5, q: yaw(.3) }), add(CARD, [0, 11.2, 0], { S: [5.2, 4.1, .3, .3], T: 'week', l: 1.1, q: yaw(.3) })]; let goal = M - 1, m0 = 0, stage = -1, wait = 0, seen = 0; const A = to.anchors, full = core.map(c => c.ts); core.forEach(c => { c.ts = 0 });
        // the stairs grow under her feet: a step is there only once she has reached it
        const rise = () => { const n = Math.round(m0) + 1; for (let m = Math.min(n, seen); m < Math.max(n, seen); m++) for (let j = 0; j < 5; j++) { const k = (m * 5 + j) * 4; to.P[k + 3] = m < n ? .98 + j * .02 : 0; to.P[k + 1] = H / 2 + at(m)[1] - (m < n ? 0 : 1.6) } seen = n }; rise();
        const spot = m => { const [a, y] = at(m); return [Math.cos(a) * 9.0, H + y + Math.abs(Math.sin(m * Math.PI * .5)) * .35, Math.sin(a) * 9.0] };
        return { touch: () => [...Array(Math.min(M, seen + 9))].map((_, m) => { const [a, y] = at(m); return { id: m, p: [Math.cos(a) * 8, y + .5, Math.sin(a) * 8], r: 1.1 } }), tap(m) { hand.walk(m); emit('walk', { m, tap: 1 }) }, walk(m) { goal = m; hand.done = true },
          update(dt) { if (!hand.done && !calm && (wait += dt) < .9) { me.p = spot(0); return } if (stage < 0 || Math.abs(goal - m0) > .02) { m0 += clamp(goal - m0, -dt * 60, dt * (hand.done ? 60 : 30)); if (calm) m0 = goal; rise(); const g = m0 < 16 ? 0 : m0 < 83 ? 1 : 2; for (let m = 0; m < M; m++) { const on = m <= m0 + .5, w = m < 16 ? 0 : m < 83 ? 1 : 2; for (let j = 0; j < 5; j++) { const k = (m * 5 + j) * 4; to.L[k] = on ? ((m + 2) % 12 === 0 ? 1 : .36 + .18 * w) : .02 } } if (g !== stage) { stage = g; core.forEach((c, k) => { c.tl = (k === g ? [5, 1, 1.1] : [.5, .06, .16])[k]; c.ts = k === g || (k === 1 && g > 1) ? full[k] : 0 }) } emit('stage', { g, m: Math.round(m0) }) } me.p = spot(m0); A.me = [me.p[0], me.p[1] + 3.6, me.p[2]] } } } },

    /* four things she built. Each one does something when tapped */
    works: { seed: 4890, plan(put, r, o, A) { return four(put, r, [[-15.6, 0], [-7.4, 0], [.8, 0], [9.0, 0]], { t: [0, 2.9, 0], yaw: 0, pitch: .17, hw: 16, hh: 3.7, fov: .36, glow: .09 }) }, play: () => fourPlay() },
    works2: { seed: 4890, plan(put, r, o, A) { return four(put, r, [[-7.7, 0, 7.4], [.7, 0, 7.4], [-7.5, 0], [1, 0]], { t: [0, 6.6, 0], yaw: 0, pitch: .05, hw: 8.1, hh: 7.2, fov: .30, glow: .09 }) }, play: () => fourPlay() },

    /* what AI can already do stands up there, people wait down here. The visitor lays the steps between them */
    bridge: { seed: 31, plan(put, r, { hide }, A) { const p = 1.1, top = H / 2 + 8 * h1, Z = -.6, isle = [], floor = [], step = []; let i = 0;
        [[3.5, .82], [2.7, .16], [1.5, .06]].forEach(([R, l], y) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.hypot(a, b) * p < R) { if (!y) isle.push(i); put(i++, -6.9 + a * p, top - y * h1, Z + b * p, { l: l * (.8 + .3 * r()), t: .03, d: r() * .3, e: .4 + r() * .4 }) } });
        for (let a = 0; a < 8; a++) for (let b = -4; b <= 4; b++) { floor.push(i); put(i++, 1.7 + a * p, H / 2, Z + b * p, { l: .10 + .06 * r(), t: .55, d: r() * .3, e: .3 + r() * .4 }) }
        for (let k = 0; k < 7; k++) for (let b = -1; b <= 1; b++) { step.push([i, .6 - k * .62, H / 2 + (k + 1) * h1, Z + b * p, k]); put(i++, -.9 + (r() - .5) * 4.2, .4 + r() * 1.5, Z + (r() - .5) * 7.4, { q: qRand(r), l: .22 + .2 * r(), t: .4, a: .5, d: r() * .5, e: .6 }) } hide(i);
        A.ai = [-6.9, top - 3.3, Z + 3.4]; A.us = [5.5, .1, 5.2]; return { isle, floor, step, Z, cam: { t: [0, 2.7, 0], yaw: .30, pitch: .26, hw: 11.3, hh: 5.5, fov: .5, glow: .12 }, live: 1 } },
      play() { const { isle, floor, step, Z } = to, pos = i => [to.P[i * 4], to.P[i * 4 + 1] + H / 2, to.P[i * 4 + 2]], few = (a, n, gap) => { const s = []; let guard = 0; while (s.length < n && guard++ < 900) { const i = a[Math.floor(live() * a.length)], [x, , z] = pos(i); if (s.every(j => Math.hypot(pos(j)[0] - x, pos(j)[2] - z) > gap)) s.push(i) } return s };
        const men = few(floor, 15, 1.9).map(i => add(MAN, pos(i), { s: 1.6, l: .42, t: .80, d: .4 + live() * .5 })), seats = few(isle, 9, 1.5); let built = false;
        const walk = (m, path, end) => { const q = path.shift(); if (!q) return end(); move(m, q, { t: .36, h: .55, then: () => walk(m, path, end) }) };
        const build = () => { if (built) return; built = hand.done = true; step.forEach(([i, x, y, z, k], j) => after(j * .06, () => lamp(i, { p: [x, y, z], q: UP, a: 0, l: .9, t: mix(.92, .10, k / 6) })));
          const line = men.slice().sort((a, b) => a.p[0] - b.p[0]).slice(0, seats.length); line.forEach((m, k) => after(1.7 + k * .38, () => { m.tl = 1; m.tt = .92; walk(m, [[1.7, H, Z], ...[1, 3, 5].map(j => [.6 - j * .62, H / 2 + (j + 1) * h1 + H / 2, Z]), pos(seats[k])], () => { [...isle].forEach(i => { const d = Math.hypot(pos(i)[0] - m.p[0], pos(i)[2] - m.p[2]); if (d < 1.3) lamp(i, { l: 1, t: .9 }) }); if (!k) emit('built') }) })) };
        return { touch: () => built ? [] : [{ id: 0, p: [-.9, 1.9, Z], r: 3.6 }], hover(v) { if (!built) step.forEach(([i]) => lamp(i, { l: v == null ? .3 : .7 })) }, tap: build, build } } },

    /* the same floor as the first picture, now with a team on it and one place free */
    team: { seed: 4890, plan(put, r) { const p = 1.1; for (let i = 0; i < N; i++) { const x = i % 30, z = Math.floor(i / 30), X = (x - 14.5) * p, Z = (z - 11.5) * p, d = Math.hypot(X - .55, Z - .55); put(i, X, H / 2, Z, { l: .07 + .34 * Math.exp(-d * d / 60), t: .06 + .2 * r(), d: r() * .4, e: .3 + d * .03 }) } return { cam: { t: [.6, 1.4, 1.2], yaw: .42, pitch: .42, hw: 8.2, hh: 3.5, fov: .5, glow: .08 }, hover: 1, live: 1 } },
      play() { const p = 1.1, S = (x, z) => [(x - 14.5) * p, H, (z - 11.5) * p], hole = [15, 12], gap = S(...hole), out = S(20, 17), men = [], A = to.anchors; for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { const x = 11 + a * 2, z = 8 + b * 2 + (a % 2 ? 0 : 0); if (x === hole[0] && z === hole[1]) continue; const m = add(MAN, S(x, z), { s: 1.75, l: .34, t: .30, d: .3 + live() * .4 }); men.push(m); lamp(z * 30 + x, { l: .5, t: .15 }) }
        const spot = hole[1] * 30 + hole[0], me = add(MAN, out, { s: 1.95, l: 1, t: .95, d: .8 }); lamp(spot, { l: 1, t: .95 }); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z]) => lamp(spot + x + z * 30, { l: .5, t: .9 })); A.me = [out[0], out[1] + 2.75, out[2]]; let inn = false;
        const wave = (l, t, f) => { for (let i = 0; i < N; i++) { const x = to.P[i * 4] - gap[0], z = to.P[i * 4 + 2] - gap[2], d = Math.hypot(x, z); after(d * .045, () => lamp(i, { l: l(d), t: t(d) })) } men.forEach(m => { const d = Math.hypot(m.p[0] - gap[0], m.p[2] - gap[2]); after(.1 + d * .06, () => { m.tl = f ? 1 : .34; m.tt = f ? .9 : .30; move(m, m.p.slice(), { t: .5, h: f ? .9 : 0 }) }) }) };
        return { touch: () => [{ id: 0, p: [me.p[0], me.p[1] + 1, me.p[2]], r: 1.6 }, { id: 1, p: gap, r: 1.4 }], hover(i) { me.hot = i != null ? .3 : 0 }, tap() { hand.join(); emit('join') },
          join() { if (inn) return; inn = hand.done = true; delete A.me; move(me, gap, { t: .9, h: 2.4, then: () => { A.me = [gap[0], gap[1] + 2.75, gap[2]]; wave(d => .30 + .7 * Math.exp(-d * d / 130), d => mix(.92, .12, clamp(d / 15)), 1) } }) },
          leave() { if (!inn) return; inn = false; delete A.me; move(me, out, { t: .8, h: 1.8, then: () => { A.me = [out[0], out[1] + 2.75, out[2]] } }); wave(d => .07 + .34 * Math.exp(-d * d / 60), () => .12, 0); after(.9, () => lamp(spot, { l: 1, t: .95 })) } } } }
  };
  const hand0 = { tidy: false }; // what stays done when the visitor comes back

  // the four sculptures: a ledger, 22 requests and 13 tasks, 27 prototypes, a map of linked settings
  const four = (put0, r, at, cam) => { let i = 0, up = 0; const [[ax, az, ay = 0], [bx, bz, by = 0], [cx, cz, cy = 0], [dx, dz, dy = 0]] = at, put = (n, x, y, z, o) => put0(n, x, y + up, z, o), F = { at, row: [], pile: [], task: [], scr: [], node: [], dot: [] }; up = ay;
    const row = [5, 3, 7, 4, 6, 2, 8], s = .74; for (let y = 0; y < 7; y++) for (let x = 0; x < 9; x++, i++) { const on = x === 0 || x <= row[y]; F.row.push([i, x, y]); put(i, ax + s / 2 + x * s * 1.05, .45 + (6 - y) * s * 1.05, az, { s, q: FACE, l: on ? (y === 6 ? 1 : x ? .55 : .8) : 0, t: y === 6 ? .95 : x ? .06 : .5, d: r() * .4, e: .5 + y * .12 + x * .03 }) }
    up = by; for (let k = 0; k < 22; k++, i++) { const h = Math.floor(k / 9), R = (2.0 - h * .55) * Math.sqrt(r()), w = r() * TAU; F.pile.push(i); put(i, bx + 1.75 + Math.cos(w) * R, .45 + h * .86 + r() * .2, bz + Math.sin(w) * R * .8, { s: 1.06, q: qMul(yaw(r() * TAU), qAxis(.8, 0, .6, .4 + r() * 1.1)), l: .10 + .16 * r(), t: .5, d: r() * .4 }) }
    for (let k = 0; k < 13; k++, i++) { F.task.push(i); put(i, bx + 4.5 + (k % 3) * .98, .5 + Math.floor(k / 3) * .98, bz, { s: .92, q: FACE, l: .95, t: k > 11 ? .95 : .04, d: .2 + k * .03, e: .9 + k * .07 }) }
    up = cy; for (let k = 0; k < 27; k++, i++) { const g = Math.floor(k / 9), x = k % 3, y = 2 - Math.floor(k % 9 / 3); F.scr.push(i); put(i, cx + .75 + x * 1.5 + (2 - g), .72 + y * 1.5 + (2 - g) * .82, cz - (2 - g) * 1.7, { s: 1.38, q: FACE, l: [.18, .38, .85][g], t: k === 26 ? .95 : .05, d: k * .02, e: .6 + k * .05 }) }
    up = dy; const P = [], W = 6.6, T = 5; let guard = 0; while (P.length < 30 && guard++ < 4000) { const x = r() * W, y = .4 + r() * T; if (P.every(p => Math.hypot(p[0] - x, p[1] - y) > .84)) P.push([x, y]) }
    const links = new Set(); P.forEach((p, a) => P.map((q, b) => [Math.hypot(p[0] - q[0], p[1] - q[1]), b]).sort((m, n) => m[0] - n[0]).slice(1, 4).forEach(v => links.add([Math.min(a, v[1]), Math.max(a, v[1])].join())));
    P.forEach(([x, y], k) => { F.node.push([i, x, y]); put(i++, dx + x, y, dz, { s: k % 5 ? .34 : .6, q: FACE, l: k % 5 ? .8 : 1, t: k % 5 ? .06 : .92, d: r() * .4, e: .9 + x * .14 }) });
    for (const v of links) { const [a, b] = v.split(',').map(k => P[k]), L = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.floor(L / .17); for (let k = 2; k < n - 1 && i < N; k++, i++) { const u = k / n, x = mix(a[0], b[0], u), y = mix(a[1], b[1], u); F.dot.push([i, x, y]); put(i, dx + x, y, dz, { s: .085, q: FACE, l: .55, t: .1, d: r() * .4, e: 1 + x * .14 }) } }
    for (; i < N; i++) put0(i, (r() - .5) * 30, -4, -8);
    return { cam, F } };
  const fourPlay = () => { const { F } = to, base = { P: to.P.slice(), L: to.L.slice(), Q: to.Q.slice() }, back = i => ({ p: base.P.slice(i * 4, i * 4 + 3), s: base.P[i * 4 + 3], q: base.Q.slice(i * 4, i * 4 + 4), l: base.L[i * 4], t: base.L[i * 4 + 1] }); let n = 0, ver = 0, busy = 0;
    const act = [
      () => { n++; F.row.forEach(([i, x, y]) => { after((6 - y) * .05 + x * .02, () => { const w = y === 6 ? 9 : 2 + Math.floor(live() * 7), on = x === 0 || x < w; lamp(i, { l: on ? (y === 6 ? 1 : x ? .55 : .8) : 0 }); if (on) { flip[i] = 1 } }) }) },
      () => { if (time < busy) return; busy = time + 2.6; F.task.forEach(i => lamp(i, { s: 0, l: 0 })); F.pile.forEach((i, k) => { after(.35 + k * .06, () => k < 13 ? lamp(i, { ...back(F.task[k]) }) : lamp(i, { s: 0, l: 0 })) }); after(2.3, () => { F.task.forEach(i => { const b = back(i); lamp(i, { ...b, at: [...b.p, b.s] }); cur.L[i * 4] = b.l }); F.pile.forEach(i => { const b = back(i); lamp(i, { ...b, at: [b.p[0], b.p[1] + 5, b.p[2], b.s] }) }) }) },
      () => { ver++; F.scr.forEach((i, k) => { const k2 = (k + 9 * ver) % 27, b = back(F.scr[k2]); after((k % 9) * .03, () => lamp(i, { ...b, l: base.L[F.scr[k2] * 4], t: k2 === 26 ? .95 : .05 })) }) },
      () => { const [, x0, y0] = F.node[Math.floor(live() * 30)]; [...F.node, ...F.dot].forEach(([i, x, y]) => { const d = Math.hypot(x - x0, y - y0); after(d * .13, () => lamp(i, { l: 1.5, t: .95 })); after(.55 + d * .13, () => lamp(i, back(i))) }) }];
    return { touch: () => F.at.map(([x, z, y = 0], k) => ({ id: k, p: [x + 3.4, y + 3, z], r: 3.5 })), tap(k) { hand.done = true; act[k](); emit('work', { k }) }, hover(k) { to.hotw = k } } };

  /* ------------------------------------------------ motion ------------------------------------------------ */
  let camReady = false, nudge = 0, calmed = 0, hov = 0, rip = null, hot = null;
  const area = { x0: 0, x1: 1, y0: 0, y1: 1 }, cam = { t: [0, 0, 0], yaw: 0, pitch: 0, d: 30, fov: .5, sx: 0, sy: 0, glow: .1 }, ptr = { x: 0, y: 0, on: 0, want: 0, gx: 0, gz: 0 };
  const go = (k, instant) => { if (!SCENES[k] || k === name) return; from.P.set(vis.P); from.Q.set(vis.Q); from.L.set(vis.L); later.length = 0; flip.fill(0); sorted.fill(0); sortP.fill(0); hot = null; props.forEach(m => { m.out = true; m.from = 0; m.mv = null });
    to = plan(SCENES[k]); name = k; clock = 0; moving = true; MOVE = 1.15; throwAll(); hand = {}; hand = Object.assign(hand, SCENES[k].play()); if (instant || calm) { clock = 99; step(0) } emit('scene', { name: k }); wake() };
  const step = dt => { clock += dt; let busy = false; const k = calm ? 1 : 1 - Math.exp(-dt * 8.5);
    for (let i = 0; i < N; i++) { const j = i * 4, u = clamp((clock - to.D[i]) / MOVE), w = clamp((clock - to.E[i]) / .45);
      if (sorted[i] && sortP[i] < 1) { sortP[i] = Math.min(1, sortP[i] + dt / (calm ? .001 : .62)); busy = true }
      if (flip[i] > 0) { flip[i] = Math.max(0, flip[i] - dt / .45); busy = true }
      if (u < 1 || w < 1) { busy = true; const e = ease(u), hump = Math.sin(Math.PI * e) * arc[i], tw = Math.sin(Math.PI * e) * (arc[i] ? .55 : 0);
        for (let c = 0; c < 4; c++) cur.P[j + c] = mix(from.P[j + c], to.P[j + c], e); cur.P[j + 1] += hump;
        let sgn = 0, m = 0; for (let c = 0; c < 4; c++) sgn += from.Q[j + c] * to.Q[j + c]; sgn = sgn < 0 ? -1 : 1; for (let c = 0; c < 4; c++) { const v = mix(from.Q[j + c] * sgn, to.Q[j + c], e) + (c < 3 ? spin[j + c] * tw : 0); cur.Q[j + c] = v; m += v * v } m = 1 / Math.sqrt(m || 1); for (let c = 0; c < 4; c++) cur.Q[j + c] *= m;
        const l0 = from.L[j] * (1 - clamp(clock / .35) * .75); cur.L[j] = mix(l0, to.L[j], w); cur.L[j + 1] = mix(from.L[j + 1], to.L[j + 1], w); cur.L[j + 2] = mix(from.L[j + 2], to.L[j + 2], e) }
      else { let d = 0, sgn = 0, m = 0; for (let c = 0; c < 4; c++) sgn += cur.Q[j + c] * to.Q[j + c]; sgn = sgn < 0 ? -1 : 1;
        for (let c = 0; c < 4; c++) { const a = to.P[j + c] - cur.P[j + c], b = to.L[j + c] - cur.L[j + c], q = to.Q[j + c] * sgn - cur.Q[j + c]; d += Math.abs(a) + Math.abs(b) + Math.abs(q); cur.P[j + c] += a * k; cur.L[j + c] += b * k; cur.Q[j + c] += q * k; m += cur.Q[j + c] ** 2 }
        if (d > .012) { busy = true; m = 1 / Math.sqrt(m || 1); for (let c = 0; c < 4; c++) cur.Q[j + c] *= m } } }
    moving = clock < 3.2 && busy; return busy };
  const stepProps = dt => { let busy = false; const k = calm ? 1 : 1 - Math.exp(-dt * 7.5);
    for (let i = props.length - 1; i >= 0; i--) { const m = props[i]; if (time < m.from) { busy = true; continue } const s1 = m.out ? 0 : m.ts; if (Math.abs(s1 - m.s) + Math.abs(m.tl - m.l) + Math.abs(m.tt - m.t) > .006) busy = true; m.s += (s1 - m.s) * k; m.l += (m.tl - m.l) * k; m.t += (m.tt - m.t) * k;
      const v = m.mv; if (v && time >= v.t0) { busy = true; if (!v.a) { v.a = m.p.slice(); v.qa = m.q } const u = clamp((time - v.t0) / v.t1), e = v.fall ? u * u : ease(u); m.p = [0, 1, 2].map(c => mix(v.a[c], v.b[c], c === 1 && v.fall ? u * u : e)); m.y = v.h * 4 * u * (1 - u); if (v.q) m.q = nlerp(v.qa, v.q, e); if (u >= 1) { m.y = 0; m.mv = null; if (v.then) v.then(m) } } else if (v) busy = true;
      if (m.out && m.s < .012) props.splice(i, 1) } return busy };
  // one tick of everything, without drawing
  const tick = dt => { time += dt; for (let i = later.length - 1; i >= 0; i--) if (time >= later[i][0]) later.splice(i, 1)[0][1]();
    const want = to.home ? clamp(nudge * 2.3) : 0, c0 = calmed; calmed = calm ? want : mix(calmed, want, 1 - Math.exp(-dt * 7)); if (hand.update) hand.update(dt); const a = step(dt), b = stepProps(dt); return a || b || later.length > 0 || Math.abs(c0 - calmed) > .0005 };

  /* ------------------------------------------------ camera ------------------------------------------------ */
  const VP = new Float32Array(16); let eye = [0, 0, 0], R = [1, 0, 0], U = [0, 1, 0], F = [0, 0, -1], tanH = 1, asp = 1;
  const aim = dt => { const c = to.cam, k = camReady && dt && !calm ? 1 - Math.exp(-dt * 3) : 1; asp = canvas.width / canvas.height; tanH = Math.tan(c.fov / 2);
    const w = area.x1 - area.x0, h = area.y1 - area.y0, d = Math.max(c.hw / (tanH * asp * w), c.hh / (tanH * h));
    for (let i = 0; i < 3; i++) cam.t[i] = mix(cam.t[i], c.t[i], k);
    cam.yaw = mix(cam.yaw, c.yaw + nudge * .22 + ptr.x * .06 * ptr.on, k); cam.pitch = mix(cam.pitch, clamp(c.pitch - ptr.y * .03 * ptr.on, .01, 1.4), k); cam.d = mix(cam.d, d, k); cam.fov = mix(cam.fov, c.fov, k); cam.glow = mix(cam.glow, c.glow || .16, k);
    cam.sx = mix(cam.sx, 1 - (area.x0 + area.x1), k); cam.sy = mix(cam.sy, area.y0 + area.y1 - 1, k); camReady = true;
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw); F = [-sy * cp, -sp, -cy * cp]; R = [cy, 0, -sy]; U = [-sy * sp, cp, -cy * sp];
    eye = [cam.t[0] - F[0] * cam.d, cam.t[1] - F[1] * cam.d, cam.t[2] - F[2] * cam.d]; if (eye[1] < .35) eye[1] = .35;
    tanH = Math.tan(cam.fov / 2); const f = 1 / tanH, n = 1, z = 320, e = eye, dt3 = (a, q) => a[0] * q[0] + a[1] * q[1] + a[2] * q[2];
    const v = [R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dt3(R, e), -dt3(U, e), dt3(F, e), 1], P = [f / asp, 0, 0, 0, 0, f, 0, 0, cam.sx, cam.sy, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0];
    for (let c2 = 0; c2 < 4; c2++) for (let r2 = 0; r2 < 4; r2++) { let s = 0; for (let q = 0; q < 4; q++) s += P[q * 4 + r2] * v[c2 * 4 + q]; VP[c2 * 4 + r2] = s }
    return Math.abs(cam.d - d) > .02 || Math.abs(cam.yaw - (c.yaw + nudge * .22 + ptr.x * .06 * ptr.on)) > .0008 };
  const project = p => { const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [((VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w * .5 + .5) * innerWidth, (.5 - (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w * .5) * canvas.clientHeight, w] };

  /* ------------------------------------------------ drawing ------------------------------------------------ */
  let drop = 1, dead = false, paused = false;
  const size = () => { const dpr = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 2 : 1.75, Math.sqrt(5.2e6 / (innerWidth * innerHeight))) * drop, w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (canvas.width === w && canvas.height === h && mirror) return; canvas.width = w; canvas.height = h;
    if (mirror) { gl.deleteTexture(mirror.t); gl.deleteFramebuffer(mirror.fb); gl.deleteRenderbuffer(mirror.rb) } mirror = target(Math.max(2, w >> 1), Math.max(2, h >> 1), false, true);
    glows.forEach(g => { gl.deleteTexture(g.t); gl.deleteFramebuffer(g.fb); if (g.rb) gl.deleteRenderbuffer(g.rb) }); glows = [4, 8, 16, 32, 64].map((k, i) => target(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)), true, !i)) };
  const pose = () => { const home = to.home, wv = rip && !calm ? time - rip.t : 9, D = K[0].data; K[0].n = N;
    for (let i = 0; i < N; i++) { const j = i * 4, k = i * ST, s = seeds[i] * TAU; let a = cur.L[j + 2], t0 = cur.L[j + 1], x = cur.P[j], y = cur.P[j + 1], z = cur.P[j + 2], l = cur.L[j], qx = cur.Q[j], qy = cur.Q[j + 1], qz = cur.Q[j + 2], qw = cur.Q[j + 3];
      // a loose piece drops into its own place when it is swept, or when the page scrolls on
      if (home && home[j + 3] && (calmed > .001 || sortP[i] > 0)) { const e = Math.max(ease(clamp(calmed * 1.7 - seeds[i] * .7)), ease(sortP[i])); x = mix(x, home[j], e); y = mix(y, home[j + 1], e); z = mix(z, home[j + 2], e); qx *= 1 - e; qy *= 1 - e; qz *= 1 - e; qw = mix(qw, qw < 0 ? -1 : 1, e); const m = Math.hypot(qx, qy, qz, qw) || 1; qx /= m; qy /= m; qz /= m; qw /= m; const f = smooth(.75, 1, e), hit = sortP[i] > 0 && sortP[i] < 1 ? smooth(.5, 1, sortP[i]) * .8 : 0; l = mix(l, Math.max(l, home[j + 3]), f) + hit; t0 = mix(t0, .5, f); a *= 1 - e }
      vis.P[j] = x; vis.P[j + 1] = y; vis.P[j + 2] = z; vis.P[j + 3] = cur.P[j + 3]; vis.Q[j] = qx; vis.Q[j + 1] = qy; vis.Q[j + 2] = qz; vis.Q[j + 3] = qw; vis.L[j] = l; vis.L[j + 1] = t0; vis.L[j + 2] = a;
      if (a && !calm) { y += a * .34 * Math.sin(time * .55 + s); [qx, qy, qz, qw] = qMul(qAxis(.6, .5, .62, a * .22 * Math.sin(time * .4 + s * 3)), [qx, qy, qz, qw]) }
      if (flip[i] > 0) { [qx, qy, qz, qw] = qMul([qx, qy, qz, qw], qAxis(1, 0, 0, TAU * ease(1 - flip[i]))); y += Math.sin(flip[i] * Math.PI) * cur.P[j + 3] * .5 }
      if (hov > .01) { const g = Math.exp(-((x - ptr.gx) ** 2 + (z - ptr.gz) ** 2) / 5) * hov; if (g > .01) { y += g * (calm ? 0 : .55) * cur.P[j + 3]; l += g * (.35 + l * .3) } }
      if (wv < 2.4) { const f = Math.hypot(x - rip.x, z - rip.z) - wv * 15, g = Math.exp(-f * f / 4 - wv * 1.5); if (g > .01) { y += g * 1.1 * cur.P[j + 3]; l += g * (.25 + l * .5) } }
      D[k] = x; D[k + 1] = y; D[k + 2] = z; D[k + 3] = cur.P[j + 3]; D[k + 4] = qx; D[k + 5] = qy; D[k + 6] = qz; D[k + 7] = qw; D[k + 8] = l; D[k + 9] = t0; D[k + 10] = seeds[i]; D[k + 11] = 0; D[k + 12] = D[k + 13] = D[k + 14] = 1; D[k + 15] = 0;
      const T = to.G[i] && tex[to.G[i]]; D[k + 16] = T ? T[0] : 0; D[k + 17] = T ? T[1] : 0; D[k + 18] = T ? T[2] : 0; D[k + 19] = T ? T[3] : 0 }
    for (let q = 1; q < 5; q++) K[q].n = 0;
    for (const m of props) { const k = K[m.kind]; if (m.s < .008 || k.n >= k.max) continue; const j = k.n++ * ST, E = k.data, T = m.T && tex[m.T], b = m.kind === MAN && !m.mv && !calm && to.live ? Math.abs(Math.sin(time * 1.7 + m.seed * 20)) * .05 : 0; E[j] = m.p[0]; E[j + 1] = m.p[1] + m.y + b; E[j + 2] = m.p[2]; E[j + 3] = m.s; E.set(m.q, j + 4); E[j + 8] = m.l + m.hot; E[j + 9] = m.t; E[j + 10] = m.seed; E[j + 11] = m.mode; E.set(m.S, j + 12); E.set(T || UP0, j + 16) } };
  const UP0 = [0, 0, 0, 0];
  const draw = () => { pose(); K.forEach(k => { if (k.n) { gl.bindBuffer(gl.ARRAY_BUFFER, k.ibo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, k.data, 0, k.n * ST) } });
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    // 1. where the light falls on the floor
    gl.bindFramebuffer(gl.FRAMEBUFFER, lightMap.fb); gl.viewport(0, 0, 256, 256); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(map.p); gl.uniform1f(map.u.uSpan, SPAN); K.forEach((k, q) => { if (k.n && q !== CARD) { gl.bindVertexArray(k.quad); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k.n) } }); gl.disable(gl.BLEND);
    // 2. the picture upside down for the reflection, and only what shines for the glow
    const glow = [F[0], 1, F[2]], gm = Math.hypot(F[0], F[2]) || 1; glow[0] /= gm; glow[2] /= gm;
    const boxes = (sgn, mode = 0) => { gl.useProgram(box.p); gl.uniform1f(box.u.uMode, mode); gl.uniform1f(box.u.uD, cam.d); gl.uniformMatrix4fv(box.u.uVP, false, VP); gl.uniform1f(box.u.uFlip, sgn); gl.uniform1f(box.u.uSpan, SPAN); gl.uniform3fv(box.u.uEye, eye); gl.uniform3fv(box.u.uGlow, glow); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(box.u.uTex, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lightMap.t); gl.uniform1i(box.u.uMap, 0);
      gl.frontFace(sgn < 0 ? gl.CW : gl.CCW); K.forEach((k, q) => { if (!k.n) return; gl.uniform1i(box.u.uKind, q); if (q === MAN || q === HOUSE) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); gl.bindVertexArray(k.vao); gl.drawElementsInstanced(gl.TRIANGLES, k.count, gl.UNSIGNED_SHORT, 0, k.n) }); gl.enable(gl.CULL_FACE) };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, mirror.fb); gl.viewport(0, 0, mirror.w, mirror.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); boxes(-1); gl.frontFace(gl.CCW);
    gl.bindFramebuffer(gl.FRAMEBUFFER, glows[0].fb); gl.viewport(0, 0, glows[0].w, glows[0].h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); boxes(1, 1);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(vaoNone); gl.activeTexture(gl.TEXTURE0);
    const pass = (pr, src, dst, k = 1) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null); gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(pr.u.uT, 0); gl.uniform2f(pr.u.uPx, 1 / src.w, 1 / src.h); if (pr === up) { gl.uniform1f(up.u.uK, k); gl.uniform1f(up.u.uEnd, dst ? 0 : 1) } gl.drawArrays(gl.TRIANGLES, 0, 3) };
    gl.useProgram(down.p); for (let i = 0; i < 4; i++) pass(down, glows[i], glows[i + 1]);
    gl.useProgram(up.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = 4; i > 1; i--) pass(up, glows[i], glows[i - 1], .62); gl.disable(gl.BLEND);
    // 3. backdrop, floor, everything, glow
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(false);
    gl.useProgram(skyP.p); gl.uniform4fv(skyP.u.uRay, [...F, 0, ...R.map(v => v * tanH * asp), cam.sx, ...U.map(v => v * tanH), cam.sy]); gl.uniform3fv(skyP.u.uGlow, glow); gl.bindVertexArray(vaoNone); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(floor.p); gl.uniformMatrix4fv(floor.u.uVP, false, VP); gl.uniform3fv(floor.u.uEye, eye); gl.uniform3fv(floor.u.uGlow, glow); gl.uniform1f(floor.u.uSpan, SPAN); gl.uniform1f(floor.u.uD, cam.d); gl.uniform2f(floor.u.uRes, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lightMap.t); gl.uniform1i(floor.u.uMap, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mirror.t); gl.uniform1i(floor.u.uRef, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.CULL_FACE); boxes(1);
    gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.depthMask(false); gl.useProgram(up.p); gl.bindVertexArray(vaoNone); gl.activeTexture(gl.TEXTURE0); gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE); pass(up, glows[1], null, cam.glow); gl.depthMask(true); gl.disable(gl.BLEND);
    if (api.onframe) api.onframe(name, moving) };

  /* ------------------------------------------------ loop: runs only while something changes ------------------------------------------------ */
  let raf = 0, last = 0, still = 0, slow = 0, count = 0;
  const quit = () => { dead = true; cancelAnimationFrame(raf); document.documentElement.classList.add('flat') };
  const frame = now => { raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); if (last && !soft) { slow += (now - last > 40) + (now - last > 110) * 100; if (++count === 40) { if (slow % 100 > 24) { if (drop > .5) { drop *= .72; size() } else if (slow > 2400) return quit() } slow = count = 0 } } last = now;
    const p0 = ptr.on; ptr.on = mix(ptr.on, ptr.want, 1 - Math.exp(-dt * 6)); hov = mix(hov, to.hover ? ptr.on : 0, 1 - Math.exp(-dt * 9)); const a = tick(dt), b = aim(dt); draw();
    const busy = a || b || Math.abs(p0 - ptr.on) > .002 || (rip && time - rip.t < 2.4) || (to.live && !calm); still = busy ? 0 : still + 1; if (still < 20 && !document.hidden && !paused) raf = requestAnimationFrame(frame); else last = 0 };
  const wake = () => { still = 0; if (to && !raf && !dead && !paused && !document.hidden) { last = 0; raf = requestAnimationFrame(frame) } };
  addEventListener('resize', () => { size(); wake() }); document.addEventListener('visibilitychange', wake);

  /* ------------------------------------------------ hands on: what is under the pointer ------------------------------------------------ */
  const rel = e => [e.clientX, e.clientY - canvas.getBoundingClientRect().top], onPage = e => e.target.closest && e.target.closest('a,button,input,label,summary,[data-solid]');
  const pick = (x, y) => { let b = null, bd = 1; for (const o of hand && hand.touch ? hand.touch() : []) { const q = project(o.p), r = Math.max(24, o.r / (tanH * q[2]) * canvas.clientHeight * .5), d = Math.hypot(q[0] - x, q[1] - y) / r; if (d < bd) { bd = d; b = o } } return b };
  const ground = (x, y) => { const nx = x / innerWidth * 2 - 1 + cam.sx, ny = 1 - y / canvas.clientHeight * 2 + cam.sy, d = [0, 1, 2].map(i => F[i] + R[i] * nx * tanH * asp + U[i] * ny * tanH), t = d[1] < -.01 ? (eye[1] - .6) / -d[1] : 1e3; return [eye[0] + d[0] * t, eye[2] + d[2] * t] };
  let press = null; const mouse = matchMedia('(hover:hover)').matches;
  addEventListener('pointerdown', e => { if (!to || dead || onPage(e)) return press = null; const [x, y] = rel(e); press = { x, y, t: performance.now() } }, { passive: true });
  addEventListener('pointerup', e => { if (!press || !to) return; const [x, y] = rel(e), ok = Math.hypot(x - press.x, y - press.y) < 12 && performance.now() - press.t < 600; press = null; if (!ok) return; const o = pick(x, y);
    if (o && hand.tap) { hand.tap(o.id); emit('touch') } else if (hand.tapAt && hand.tapAt(x, y)) emit('touch'); else if (to.hover) { const [a, b] = ground(x, y); rip = { x: a, z: b, t: time } } if (hand.sweep) hand.sweep(x, y, mouse ? 120 : 96); wake() }, { passive: true });
  addEventListener('pointercancel', () => { press = null }, { passive: true });
  addEventListener('pointermove', e => { if (!to || dead) return; const [x, y] = rel(e), over = !onPage(e);
    if (hand.sweep && over && (e.pointerType === 'mouse' || press)) { emit('touch'); hand.sweep(x, y, e.pointerType === 'mouse' ? 74 : 62); wake() }
    if (e.pointerType !== 'mouse') return; ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; ptr.want = 1; [ptr.gx, ptr.gz] = ground(x, y);
    const o = over ? pick(x, y) : null, id = o ? o.id : null; if (id !== hot) { hot = id; if (hand.hover) hand.hover(id) } document.documentElement.classList.toggle('hot', id != null || !!(over && hand.near && hand.near(x, y))); wake() }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { ptr.want = 0; wake() });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); quit() });

  const api = { go, wake, project, get scene() { return name }, get anchors() { return to ? to.anchors : {} }, get settled() { return !moving }, get done() { return !!(hand && hand.done) },
    play(k, ...a) { if (hand && hand[k]) { hand[k](...a); wake() } }, frameIn(a) { Object.assign(area, a); wake() }, pause(v) { paused = v; wake() }, tilt(v) { nudge = v; wake() }, letters() { letters(); wake() },
    // for tests and stills: jump to a picture, let some seconds pass, draw one frame
    shot(k, sec = 5, fn, then = 3) { size(); go(k); const run = s => { for (let t = 0; t < s; t += .04) tick(.04) }; run(sec); camReady = false; aim(0); if (fn) { draw(); fn(hand, api); run(then) } camReady = false; aim(0); draw(); cancelAnimationFrame(raf); raf = 0 } };
  // before the first arrangement the lights hang in the dark
  { const r = rng(3); for (let i = 0; i < N; i++) { cur.P.set([(r() - .5) * 46, 2 + r() * 22, (r() - .5) * 40, 1], i * 4); cur.Q.set(qRand(r), i * 4) } vis.P.set(cur.P); vis.Q.set(cur.Q) }
  size(); return api;
})();
