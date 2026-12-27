// A small WebGL2 renderer: one athlete whose skin is re-fitted to his posed muscles every frame,
// one machine made of moving parts, a soft key light with shadows and a see-through floor.
import { sub, add, mul, dot, cross, norm, clamp, inv, mm, pt, dir, IDENT, RAD, frame, lerp, col, org } from './math3.js';
import { B, PRIMS, R0, K, primRows, bindSkin } from './body.js';

const MAXP = 28;
// shapes that swell when their muscle shortens: 1 biceps, 2 triceps, 3 quads, 4 hamstrings, 5 calves
const MUSCLE_FLEX = { 1: 'biceps', 2: 'triceps', 3: 'quads', 4: 'hams', 5: 'calves' };
const LIGHT = `
uniform vec3 uKey,uKeyCol,uSky,uGround,uFill,uFillCol,uRimCol,uEye; uniform highp sampler2DShadow uSh; uniform mat4 uLVP; uniform float uExp;
float rnd(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float shadow(vec3 P,vec3 N){
  vec4 q=uLVP*vec4(P+N*.012,1.); vec3 c=q.xyz*.5+.5; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.) return 1.;
  float a=rnd(gl_FragCoord.xy)*6.2831,s=0.;
  for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.)*.0044,t=a+float(i)*2.39996; s+=texture(uSh,vec3(c.xy+vec2(cos(t),sin(t))*r,c.z-.0016));}
  return s/12.;}
vec3 lit(vec3 base,float gloss,vec3 N,vec3 P,float ao,float metal){
  vec3 V=normalize(uEye-P); float sh=shadow(P,N),nl=dot(N,uKey),d=max(nl,0.);
  vec3 H=normalize(uKey+V); float nv=max(dot(N,V),0.),n_=mix(8.,240.,gloss*gloss),sp=pow(max(dot(N,H),0.),n_)*(n_+8.)*.125*mix(mix(.006,.045,gloss),.30,metal)*smoothstep(0.,.35,nl);
  vec3 amb=mix(uGround,uSky,N.y*.5+.5)*ao; float f=max(dot(N,uFill),0.);
  float rim=pow(1.-nv,3.2)*smoothstep(-.35,.5,N.y+.35);
  vec3 R=reflect(-V,N); float env=smoothstep(-.1,.9,R.y)*mix(.0,.55,metal);
  return base*(amb+uKeyCol*d*sh+uFillCol*f)+uKeyCol*sp*sh*mix(vec3(1.),base*1.6,metal)+uRimCol*rim+base*env;}
vec3 tone(vec3 c){c*=uExp; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2));}`;

const SKIN_V = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec3 aPos; layout(location=1) in uvec4 aBone; layout(location=2) in vec4 aW; layout(location=3) in vec4 aMus;
uniform sampler2D uPrim,uBone; uniform int uN,uIt; uniform mat4 uVP; uniform float uHi[20]; uniform float uK,uSide;
out vec3 vN,vP,vR; out float vHi,vHair,vCav; flat out int vMu;
vec4 S(int b,int r){return texelFetch(uBone,ivec2(r,b),0);}
void main(){
  vec4 p4=vec4(aPos,1.); vec3 p=vec3(0.),n=vec3(0.,1.,0.); vCav=1.;
  for(int k=0;k<4;k++){int b=int(aBone[k]); float w=aW[k]; if(w<.002) continue; p+=w*vec3(dot(S(b,0),p4),dot(S(b,1),p4),dot(S(b,2),p4));}
  int reg=int(aMus.w+.5);
  for(int it=0;it<uIt;it++){
    float s=0.; vec3 g=vec3(0.); int last=-1; vec3 lp=vec3(0.); vec4 i0,i1,i2;
    for(int i=0;i<uN;i++){
      vec4 f=texelFetch(uPrim,ivec2(3,i),0);
      if((int(f.y+.5)&reg)==0) continue;
      int b=int(f.x+.5);
      if(b!=last){i0=S(b,3);i1=S(b,4);i2=S(b,5); lp=vec3(dot(i0,vec4(p,1.)),dot(i1,vec4(p,1.)),dot(i2,vec4(p,1.))); last=b;}
      vec4 r0=texelFetch(uPrim,ivec2(0,i),0),r1=texelFetch(uPrim,ivec2(1,i),0),r2=texelFetch(uPrim,ivec2(2,i),0);
      vec3 q=vec3(dot(r0,vec4(lp,1.)),dot(r1,vec4(lp,1.)),dot(r2,vec4(lp,1.)));
      vec3 m=q.x*r0.xyz+q.y*r1.xyz+q.z*r2.xyz; float k0=length(q),k1=max(length(m),1e-4),d=k0*(k0-1.)/k1;
      if(d>.12) continue;
      float w=exp(-d/uK); s+=w; m*=w/k1; g+=m.x*i0.xyz+m.y*i1.xyz+m.z*i2.xyz;
    }
    if(s<=0.) break;
    vCav=length(g)/s; n=normalize(g+vec3(1e-6)); float D=-uK*log(s); p-=n*(D<0.?D*(1.-smoothstep(.020,.045,-D)):min(D,.05));
  }
  vN=n; vP=p; vR=aPos;
  vHi=mix(uHi[int(aMus.x+.5)],uHi[int(aMus.y+.5)],aMus.z)*(uSide*aPos.x<-.001?0.:1.);
  vMu=int((aMus.z<.5?aMus.x:aMus.y)+.5);
  // shorts and hair sit a little proud of the skin
  float mid=step(abs(aPos.x),.3);
  float sh=mid*smoothstep(.594,.606,aPos.y)*smoothstep(1.018,1.008,aPos.y);
  float z=aPos.z,hl=1.694+.90*clamp(z-.026,0.,.040)+.10*max(z-.066,0.)-1.05*clamp(-z-.018,0.,.062);
  float hr=mid*smoothstep(-.004,.008,aPos.y-hl);
  vHair=aPos.y-hl; p+=n*(.006*sh+.007*hr);
  gl_Position=uVP*vec4(p,1.);
}`;
const SKIN_F = `#version 300 es
precision highp float; precision highp int;
in vec3 vN,vP,vR; in float vHi,vHair,vCav; out vec4 o;
uniform vec3 uSkin,uHair,uShort,uStripe,uHot; uniform float uPulse;
${LIGHT}
void main(){
  vec3 N=normalize(vN); vec3 c=uSkin; float gl=.16;
  float body=step(abs(vR.x),.3), e=fwidth(vR.y)+1e-5;
  // hair with soft stubble along the jaw
  float eh=fwidth(vHair)+1e-5, hair=body*smoothstep(-eh,eh,vHair)*step(1.6,vR.y);
  float jaw=1.652-.30*max(vR.z-.03,0.), brd=body*smoothstep(jaw+.010,jaw-.012,vR.y)*smoothstep(1.578,1.600,vR.y)*smoothstep(-.004,.022,vR.z);
  c=mix(c,uHair,max(hair,brd*.42));
  // shorts
  float sm=body*smoothstep(.600-e,.600+e,vR.y)*smoothstep(1.012+e,1.012-e,vR.y);
  vec3 sc=uShort; float ax=abs(vR.x);
  float cx=.092+(.945-vR.y)*.115, ez=fwidth(vR.z)+1e-5, st=smoothstep(.0075+ez,.0075-ez,abs(vR.z+.004))*step(cx,ax);
  sc=mix(sc,uStripe,st*step(vR.y,.985)); sc=mix(sc,sc*.7,smoothstep(.985-e,.985+e,vR.y)); sc=mix(sc,sc*.75,smoothstep(.612+e,.612-e,vR.y));
  c=mix(c,sc,sm);
  // the breastbone stays bare, so the chest reads as two halves
  float ex=fwidth(vR.x)+1e-5, bw=.0042+.42*max(vR.y-1.392,0.)+.55*max(1.304-vR.y,0.), bone=(1.-smoothstep(bw-ex,bw+ex,ax))*step(0.,vR.z)*smoothstep(1.262,1.272,vR.y)*smoothstep(1.45,1.44,vR.y);
  float h=clamp(vHi,0.,1.)*(1.-bone); float k=smoothstep(.30,.62,h)*min(1.,h*1.25);
  c=mix(c,uHot,k);
  float cav=smoothstep(.62,.99,vCav); float ao=mix(.55,1.,smoothstep(-.7,.6,N.y+.35))*mix(.42,1.,cav); c*=mix(.70,1.,cav);
  vec3 L=lit(c,gl+k*.25,N,vP,ao,0.);
  L+=uHot*k*uPulse;
  o=vec4(tone(L),1.);
}`;
const RIG_V = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aInf; // part a, part b, blend, material
uniform vec4 uPart[${MAXP * 3}]; uniform mat4 uVP; out vec3 vN,vP; flat out int vM; out vec3 vL;
void main(){ int a=int(aInf.x+.5)*3,b=int(aInf.y+.5)*3; vec4 p=vec4(aPos,1.);
  vec3 A=vec3(dot(uPart[a],p),dot(uPart[a+1],p),dot(uPart[a+2],p)),C=vec3(dot(uPart[b],p),dot(uPart[b+1],p),dot(uPart[b+2],p));
  vec4 n=vec4(aNor,0.); vec3 Na=vec3(dot(uPart[a],n),dot(uPart[a+1],n),dot(uPart[a+2],n)),Nc=vec3(dot(uPart[b],n),dot(uPart[b+1],n),dot(uPart[b+2],n));
  vP=mix(A,C,aInf.z); vN=mix(Na,Nc,aInf.z); vM=int(aInf.w+.5); vL=aPos; gl_Position=uVP*vec4(vP,1.); }`;
const RIG_F = `#version 300 es
precision highp float; precision highp int; in vec3 vN,vP,vL; flat in int vM; out vec4 o; uniform vec4 uPal[16];
${LIGHT}
void main(){ vec3 N=normalize(vN); int M=vM; if(M==9||M==10) M=vL.y<-.0655?10:9; vec4 m=uPal[M]; float metal=vM==3?1.:0.;
  float ao=mix(.6,1.,smoothstep(-.7,.7,N.y+.35))*mix(.72,1.,smoothstep(0.,.35,vP.y));
  o=vec4(tone(lit(m.rgb,m.a,N,vP,ao,metal)),1.); }`;
const PICK_F = `#version 300 es
precision highp float; precision highp int; flat in int vMu; out vec4 o; void main(){ o=vec4(float(vMu)/64.,1.,0.,1.); }`;
const DEPTH_F = `#version 300 es
precision mediump float; void main(){}`;
const FLOOR_V = `#version 300 es
layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform vec3 uC; out vec3 vP; void main(){ vP=vec3(aPos.x*4.+uC.x,0.,aPos.y*4.+uC.z); gl_Position=uVP*vec4(vP,1.); }`;
const FLOOR_F = `#version 300 es
precision highp float; in vec3 vP; out vec4 o; uniform vec3 uC; uniform vec4 uDisc; uniform vec3 uDiscCol; uniform float uShade;
${LIGHT}
void main(){ float r=length(vP.xz-uC.xz),e=fwidth(r)+1e-5; float s=1.-shadow(vP,vec3(0.,1.,0.));
  float in_=smoothstep(uDisc.x+e,uDisc.x-e,r), ring=smoothstep(uDisc.x-.035-e,uDisc.x-.035+e,r)*in_;
  float fade=smoothstep(3.6,1.2,r); float a=uDisc.y*in_+uDisc.z*ring; vec3 c=uDiscCol*a;
  float sh=s*uShade*fade; c*=1.-sh; a=a+sh*(1.-a); o=vec4(c,a); }`;

const prog = (gl, v, f) => {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o));
    gl.attachShader(p, o);
  }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
  return { p, u };
};
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
export const hexLin = lin;

const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
const ortho = (w, h, n, f) => [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
const look = (e, c, up) => { const z = norm(sub(e, c)), x = norm(cross(up, z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };
const m4 = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };

export class Stage {
  constructor(canvas, mesh) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.c = canvas; this.gl = gl; this.mesh = mesh; this.dpr = 1;
    this.cam = { yaw: 35, pitch: 12, dist: 4, fov: 30, target: [0, 0.9, 0] };
    this.look = {}; this.hi = new Float32Array(20); this.pulse = 0.2;
    this.init();
  }
  init() {
    const gl = this.gl;
    this.pSkin = prog(gl, SKIN_V, SKIN_F); this.pRig = prog(gl, RIG_V, RIG_F); this.pFloor = prog(gl, FLOOR_V, FLOOR_F);
    this.pPick = prog(gl, SKIN_V, PICK_F); this.dSkin = prog(gl, SKIN_V, DEPTH_F); this.dRig = prog(gl, RIG_V, DEPTH_F);
    const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return t; };
    this.tPrim = tex(4, PRIMS.length); this.tBone = tex(6, 32);
    this.primData = new Float32Array(PRIMS.length * 16); this.boneData = new Float32Array(32 * 24);
    const SZ = this.SZ = 1024;
    this.tSh = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tSh); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SZ, SZ);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.fSh = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fSh); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tSh, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const { skin, fist, shoe } = this.mesh, bind = skin.bind || bindSkin(skin.pos);
    const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    this.vSkin = gl.createVertexArray(); gl.bindVertexArray(this.vSkin);
    buf(gl.ARRAY_BUFFER, skin.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    buf(gl.ARRAY_BUFFER, bind.bone); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 4, gl.UNSIGNED_BYTE, 0, 0);
    buf(gl.ARRAY_BUFFER, bind.wt); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    buf(gl.ARRAY_BUFFER, bind.mus); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);
    buf(gl.ELEMENT_ARRAY_BUFFER, skin.idx); this.nSkin = skin.idx.length;
    // hands and shoes share the machine shader: parts 0-5 = handL handR footL toeL footR toeR
    const pos = [], nor = [], inf = [], idx = [];
    const put = (m, sx, pa, pb, blend, mat) => { const o = pos.length / 3; for (let i = 0; i < m.pos.length / 3; i++) { const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2]; pos.push(x * sx, y, z); nor.push(m.nor[i * 3] * sx, m.nor[i * 3 + 1], m.nor[i * 3 + 2]); inf.push(pa, pb, blend(x, y, z), mat(x, y, z)); } for (let i = 0; i < m.idx.length; i += 3) sx > 0 ? idx.push(o + m.idx[i], o + m.idx[i + 1], o + m.idx[i + 2]) : idx.push(o + m.idx[i], o + m.idx[i + 2], o + m.idx[i + 1]); };
    const z0 = () => 0, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    put(fist, 1, 0, 0, z0, () => 8); put(fist, -1, 1, 1, z0, () => 8);
    const sb = (x, y, z) => sm(0.105, 0.145, z), mt = (x, y, z) => y < -0.0655 ? 10 : 9;
    put(shoe, 1, 2, 3, sb, mt); put(shoe, -1, 4, 5, sb, mt);
    this.gExtra = this.upload({ pos, nor, inf, idx });
    this.vFloor = gl.createVertexArray(); gl.bindVertexArray(this.vFloor); buf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST);
  }
  upload(g) {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); const bs = [];
    const buf = (t, d) => { const b = gl.createBuffer(); bs.push(b); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); };
    buf(gl.ARRAY_BUFFER, new Float32Array(g.pos)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    buf(gl.ARRAY_BUFFER, new Float32Array(g.nor)); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    buf(gl.ARRAY_BUFFER, new Float32Array(g.inf)); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    buf(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(g.idx)); gl.bindVertexArray(null);
    return { v, n: g.idx.length, bs };
  }
  free(g) { if (!g) return; g.bs.forEach(b => this.gl.deleteBuffer(b)); this.gl.deleteVertexArray(g.v); }
  setMachine(geo) { this.free(this.gMach); this.gMach = geo && geo.idx.length ? this.upload(geo) : null; }
  // bones: matrices from solve(); parts: list of 3x4 transforms for the machine; flex: muscle swelling
  setPose(bones, parts, flex) {
    this.bones = bones; this.parts = parts || []; const d = this.boneData;
    for (let b = 0; b < 32; b++) { const w = bones[b], s = mm(w, inv(R0[b])), i = inv(w); for (let k = 0; k < 12; k++) { d[b * 24 + k] = s[k]; d[b * 24 + 12 + k] = i[k]; } }
    const q = this.primData, first = !this.primReady; this.primReady = true;
    PRIMS.forEach((p, i) => {
      if (!first && !p.opt) return;
      const f = p.opt && flex ? flex[MUSCLE_FLEX[p.opt]] || 0 : 0;
      q.set(primRows(p, 1 + 0.2 * f, 1 - 0.1 * f), i * 16);
      if (first) { q[i * 16 + 12] = p.bone; q[i * 16 + 13] = p.vis; q[i * 16 + 14] = p.muscle; }
    });
  }
  resize(w, h, dpr) { const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } this.dpr = dpr; }
  eye() { const { yaw, pitch, dist, target } = this.cam, y = yaw * RAD, p = pitch * RAD; return add(target, [Math.sin(y) * Math.cos(p) * dist, Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist]); }
  matrices() {
    const { target, fov } = this.cam, e = this.eye(), asp = this.c.width / this.c.height;
    const f = fov * RAD;
    const sh = this.cam.shift || [0, 0], P = persp(f, asp, 0.3, 30); P[8] = -sh[0]; P[9] = -sh[1];
    return { VP: m4(P, look(e, target, [0, 1, 0])), e };
  }
  render() {
    const gl = this.gl, k = this.look; if (!this.bones || gl.isContextLost()) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tBone); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 6, 32, gl.RGBA, gl.FLOAT, this.boneData);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tPrim); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, PRIMS.length, gl.RGBA, gl.FLOAT, this.primData);
    const extra = new Float32Array(MAXP * 12), mach = new Float32Array(MAXP * 12);
    [B.handL, B.handR, B.footL, B.toeL, B.footR, B.toeR].forEach((b, i) => { let m = this.bones[b]; if (b === B.toeL || b === B.toeR) m = mm(m, [1, 0, 0, 0, 0, 1, 0, 0.075, 0, 0, 1, -0.125]); extra.set(m, i * 12); });
    for (let i = 0; i < MAXP; i++) mach.set(this.parts[i] || IDENT, i * 12);
    const { VP, e } = this.matrices(), c = this.cam.target, key = norm(k.key || [0.55, 1, 0.65]);
    const lc = k.lightAt || [c[0], 0.8, c[2]], R = k.reach || 1.75, LVP = m4(ortho(R, R, 0.1, 9), look(add(lc, mul(key, 4.5)), lc, [0, 1, 0.01]));
    const skin = (P, vp, it) => { gl.useProgram(P.p); gl.uniform1i(P.u.uBone, 0); gl.uniform1i(P.u.uPrim, 1); gl.uniform1i(P.u.uN, PRIMS.length); gl.uniform1i(P.u.uIt, it); gl.uniform1f(P.u.uK, K); gl.uniformMatrix4fv(P.u.uVP, false, vp); if (P.u.uHi) gl.uniform1fv(P.u.uHi, this.hi); if (P.u.uSide) gl.uniform1f(P.u.uSide, this.side || 0); gl.bindVertexArray(this.vSkin); };
    const rig = (P, vp, g, m) => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.uniform4fv(P.u.uPart, m); gl.bindVertexArray(g.v); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); };
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fSh); gl.viewport(0, 0, this.SZ, this.SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    if (!k.noBody) { skin(this.dSkin, LVP, 1); gl.drawElements(gl.TRIANGLES, this.nSkin, gl.UNSIGNED_INT, 0); rig(this.dRig, LVP, this.gExtra, extra); }
    if (this.gMach) rig(this.dRig, LVP, this.gMach, mach);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // main pass
    gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tSh);
    const light = P => { const u = P.u; gl.useProgram(P.p); gl.uniform1i(u.uSh, 2); gl.uniformMatrix4fv(u.uLVP, false, LVP); const v = (n, x) => u[n] && gl.uniform3fv(u[n], x); v('uKey', key); v('uKeyCol', k.keyCol || [1.75, 1.68, 1.58]); v('uSky', k.sky || [.40, .43, .50]); v('uGround', k.ground || [.13, .12, .13]); v('uFill', norm(k.fill || [-0.8, 0.25, 0.5])); v('uFillCol', k.fillCol || [.24, .28, .36]); v('uRimCol', k.rim || [.35, .37, .42]); v('uEye', e); if (u.uExp) gl.uniform1f(u.uExp, k.exposure || 0.72); };
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const pal = new Float32Array(64); (k.pal || []).forEach((p, i) => pal.set(p, i * 4));
    light(this.pRig); gl.uniform4fv(this.pRig.u.uPal, pal);
    if (!k.noBody) rig(this.pRig, VP, this.gExtra, extra);
    if (this.gMach) rig(this.pRig, VP, this.gMach, mach);
    if (!k.noBody) {
      light(this.pSkin); skin(this.pSkin, VP, this.passes || 3); const u = this.pSkin.u;
      gl.uniform3fv(u.uSkin, k.skin || lin('#e9e4dc')); gl.uniform3fv(u.uHair, k.hair || lin('#3b3632')); gl.uniform3fv(u.uShort, k.short || lin('#2a2c31')); gl.uniform3fv(u.uStripe, k.stripe || lin('#ffffff')); gl.uniform3fv(u.uHot, k.hot || lin('#e5202c')); gl.uniform1f(u.uPulse, this.pulse);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, this.nSkin, gl.UNSIGNED_INT, 0); gl.disable(gl.CULL_FACE);
    }
    if (!k.noFloor) {
      light(this.pFloor); const u = this.pFloor.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uC, [lc[0], 0, lc[2]]);
      const d = k.disc || { r: 1.3, a: 0.0, ring: 0.0, col: [1, 1, 1] }; gl.uniform4f(u.uDisc, d.r, d.a, d.ring, 0); gl.uniform3fv(u.uDiscCol, d.col); gl.uniform1f(u.uShade, k.shade ?? 0.5);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(this.vFloor); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }
  // Which muscle is under this point (CSS pixels)? 0 when the skin is not hit.
  pick(x, y) {
    const gl = this.gl; if (!this.bones || gl.isContextLost()) return 0;
    const px = Math.round(x * this.dpr), py = this.c.height - Math.round(y * this.dpr), { VP } = this.matrices(), P = this.pPick, out = new Uint8Array(4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); gl.enable(gl.SCISSOR_TEST); gl.scissor(px - 1, py - 1, 3, 3); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tBone); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tPrim); gl.uniform1i(P.u.uBone, 0); gl.uniform1i(P.u.uPrim, 1); gl.uniform1i(P.u.uN, PRIMS.length); gl.uniform1i(P.u.uIt, 3); gl.uniform1f(P.u.uK, K); gl.uniformMatrix4fv(P.u.uVP, false, VP);
    gl.enable(gl.CULL_FACE); gl.bindVertexArray(this.vSkin); gl.drawElements(gl.TRIANGLES, this.nSkin, gl.UNSIGNED_INT, 0); gl.disable(gl.CULL_FACE); gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(null);
    this.render(); return out[1] > 200 ? Math.round(out[0] / 255 * 64) : 0;
  }
  project(p) { const { VP } = this.matrices(), x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [(x / w * .5 + .5) * this.c.width / this.dpr, (.5 - y / w * .5) * this.c.height / this.dpr, w]; }
}
