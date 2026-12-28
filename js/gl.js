// A small WebGL2 renderer: one athlete whose skin is re-fitted to his posed muscles every frame,
// one machine made of moving parts, a soft key light with shadows and a see-through floor.
import { sub, add, mul, dot, cross, norm, clamp, inv, mm, pt, dir, IDENT, RAD, frame, lerp, col, org } from './math3.js';
import { B, M, PRIMS, K, poseRows, boneTurns, bindSkin, smoothNormals, BONES, REACH } from './body.js';

const MAXP = 28, NB = BONES.length, ROW = 100;
// Direction across the fibres of every muscle in the standing pose, and how many lines per metre.
const FIB = new Float32Array(80); { const F = { chest: [.30, 1, 0, 78], upperChest: [.62, .80, 0, 78], frontDelt: [.35, .10, 1, 80], sideDelt: [.10, .15, 1, 80], rearDelt: [.35, .10, 1, 80], lats: [.75, .66, 0, 66], midBack: [.35, .94, 0, 70], traps: [.70, .72, 0, 66], lowerBack: [1, 0, .1, 90], biceps: [1, .84, .55, 84], triceps: [1, .84, .55, 84], forearm: [1, .84, .5, 80], abs: [1, 0, .15, 80], obliques: [.75, .66, .3, 70], glutes: [.68, .74, .2, 60], quads: [1, .13, .5, 72], hams: [1, .13, .5, 76], calves: [1, .13, .5, 86], adductors: [1, .13, .5, 70] };
  for (const m in F) if (m in M) { const [x, y, z, n] = F[m], l = Math.hypot(x, y, z); FIB.set([x / l, y / l, z / l, n], M[m] * 4); } }
const LIGHT = `
uniform vec3 uKey,uKeyCol,uSky,uGround,uFill,uFillCol,uRimCol,uEye,uRoomA,uRoomB; uniform vec2 uRig; uniform float uBox; // uBox: brightness of the soft boxes; uRig: cosine and sine of the turntable
uniform highp sampler2DShadow uSh; uniform highp sampler2D uShRaw; uniform mat4 uLVP; uniform float uExp; uniform vec3 uLx,uLy; uniform int uTap;
float rnd(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// Shadows are crisp where things touch and soften with distance, like under a large studio light.
// g follows the slope of the surface, so a rounded muscle never shades itself with speckles.
// far: how much of the shade from things more than a step away is let go, so the machine never veils the man.
float shadow(vec3 P,vec3 N,float far){
  if(uTap<1) return 1.;
  float nl=dot(N,uKey); vec4 q=uLVP*vec4(P+N*mix(.034,.011,smoothstep(.05,.60,nl)),1.); vec3 c=q.xyz*.5+.5; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.) return 1.;
  vec2 g=clamp(vec2(dot(N,uLx),dot(N,uLy))/max(nl,.10),-3.2,3.2);
  float a=rnd(gl_FragCoord.xy)*6.2831,z=0.,n=0.,l=0.; int nb=uTap;
  for(int i=0;i<nb;i++){float r=sqrt((float(i)+.5)/float(nb))*.0145,t=float(i)*2.39996; vec2 f=vec2(cos(t),sin(t))*r; float d=texture(uShRaw,c.xy+f).r,e=c.z+dot(g,f)-.0022; if(d<e){z+=d-dot(g,f);n+=1.;l+=smoothstep(.045,.125,c.z-d+dot(g,f));}}
  if(n<.5) return 1.;
  float away=c.z-z/n,w=clamp(away*.16,.0014,.0105),s=0.,let=far*l/n; if(let>.98) return 1.;
  for(int i=0;i<uTap;i++){float r=sqrt((float(i)+.5)/float(uTap))*w,t=a+float(i)*2.39996; vec2 f=vec2(cos(t),sin(t))*r; s+=texture(uSh,vec3(c.xy+f,c.z+dot(g,f)-.0012-w*.05));}
  s/=float(uTap);
  if(s>.01&&s<.99){float q=0.; for(int i=0;i<uTap;i++){float r=sqrt((float(i)+.25)/float(uTap))*w,t=a+1.2+float(i)*2.39996; vec2 f=vec2(cos(t),sin(t))*r; q+=texture(uSh,vec3(c.xy+f,c.z+dot(g,f)-.0012-w*.05));} s=(s+q/float(uTap))*.5;} // twice the care at the soft edge
  return mix(s,1.,let);}
// The samples are turned differently in neighbouring pixels; on the floor, averaging each block of four hides the grain.
float calm(float s){vec2 q=.5-fract(gl_FragCoord.xy*.5); return clamp(s+dFdx(s)*q.x*2.+dFdy(s)*q.y*2.,0.,1.);}
float bar(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v));}
// What a polished surface sees: the coloured room, a wide soft box above, a tall strip on either side.
vec3 room(vec3 r,float ro){
  r=vec3(r.x*uRig.x-r.z*uRig.y,r.y,r.x*uRig.y+r.z*uRig.x); float s=.05+ro*.55,k=1.-ro*.62;
  vec3 c=mix(uRoomA,uRoomB,smoothstep(-.7,.8,r.y));
  k*=uBox; if(r.y>.03){vec2 h=r.xz/r.y; c+=vec3(1.75,1.72,1.66)*bar(h.x,-1.2,1.2,s)*bar(h.y,-.30,1.35,s)*k;}
  float x=abs(r.x); if(x>.05){vec2 h=r.yz/x; c+=vec3(r.x>0.?1.35:.75)*bar(h.x,-.45,1.7,s)*bar(h.y,.04,.40,s)*k;}
  return c;}
vec3 lit(vec3 base,float gloss,vec3 N,vec3 P,float ao,float metal){
  vec3 V=normalize(uEye-P); float nl=dot(N,uKey),sh=nl>-.02?shadow(P,N,1.):1.,d=pow(max((nl+.20)/1.20,0.),1.5)*mix(1.,sh,smoothstep(-.02,.24,nl));
  vec3 H=normalize(uKey+V); float nv=max(dot(N,V),0.),e=mix(8.,240.,gloss*gloss),sp=pow(max(dot(N,H),0.),e)*(e+8.)*.125*mix(mix(.006,.050,gloss),.30,metal)*smoothstep(0.,.35,nl);
  vec3 amb=mix(uGround,uSky,N.y*.5+.5)*ao; float f=max(dot(N,uFill),0.);
  float rim=pow(1.-nv,3.4)*smoothstep(-.35,.5,N.y+.35),F=.045+.955*pow(1.-nv,5.);
  vec3 R=room(reflect(-V,N),1.-gloss)*mix(ao,1.,.25);
  return base*(1.-metal*.8)*(amb+uKeyCol*d+uFillCol*f)+uKeyCol*sp*sh*mix(vec3(1.),base*1.6,metal)+uRimCol*rim+R*mix(vec3(F*mix(.35,1.6,gloss)),base*.95,metal);}
vec3 tone(vec3 c){c*=uExp; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2));}`;

const SKIN_V = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
layout(location=0) in vec3 aPos; layout(location=1) in uvec4 aBone; layout(location=2) in vec4 aW; layout(location=3) in vec4 aMus; layout(location=4) in vec4 aZone; layout(location=5) in vec3 aNor; layout(location=6) in float aHi;
uniform sampler2D uPrim,uBone; uniform highp usampler2D uNear; uniform int uIt; uniform mat4 uVP; uniform float uK;
out vec3 vN,vP,vR; out float vHi,vHair,vCav; flat out int vMu;
vec4 S(int b,int r){return texelFetch(uBone,ivec2(r,b),0);}
void main(){
  vec4 qr=vec4(0.),qd=vec4(0.); vec3 n=vec3(0.,1.,0.); vCav=1.;
  for(int k=0;k<4;k++){int b=int(aBone[k]); float w=aW[k]; if(w<.002) continue; qr+=w*S(b,0); qd+=w*S(b,1);}
  float ql=length(qr); qr/=ql; qd/=ql; vec3 p=aPos+2.*cross(qr.xyz,cross(qr.xyz,aPos)+qr.w*aPos)+2.*(qr.w*qd.xyz-qd.w*qr.xyz+cross(qr.xyz,qd.xyz)),n0=aNor+2.*cross(qr.xyz,cross(qr.xyz,aNor)+qr.w*aNor);
  // how far this point belongs to the arms and legs; shapes out of its reach shrink away smoothly
  vec2 all=vec2(aZone.x+aZone.y,aZone.z+aZone.w); vec4 own=vec4(aZone.x-aZone.y,aZone.y-aZone.x,aZone.z-aZone.w,aZone.w-aZone.z);
  // where a limb joins the trunk, (md: the shoulder) and in a closed elbow or knee (jt), the skin moves partly along its own direction, which keeps folds calm
  float jt=1.-smoothstep(.15,.5,abs(aMus.w-.5)),md=smoothstep(.06,.25,all.x)*smoothstep(1.,.8,all.x),mx=max(jt*.8,.4*max(smoothstep(0.,.25,all.x)*smoothstep(1.,.7,all.x),smoothstep(0.,.25,all.y)*smoothstep(1.,.7,all.y)));
  float in_=0.; int row=gl_VertexID/${ROW}; ivec2 at=ivec2((gl_VertexID-row*${ROW})*${REACH / 4},row); // the shapes within his reach
  for(int it=0;it<uIt;it++){
    float s=0.; vec3 g=vec3(0.); int last=-1; vec3 lp=vec3(0.); vec4 i0,i1,i2;
    for(int e=0;e<${REACH};e++){
      int i=int(texelFetch(uNear,ivec2(at.x+(e>>2),at.y),0)[e&3]); if(i==255) break;
      vec4 f=texelFetch(uPrim,ivec2(3,i),0);
      int lb=int(f.y+.5); float far=lb==0?smoothstep(0.,.3,all.x-f.z)+smoothstep(0.,.3,all.y-f.w):smoothstep(0.,.3,f.z-own[lb-1])+(f.w==0.?0.:smoothstep(0.,.15,(.5-aMus.w)*f.w)); if(far>.98) continue;
      int b=int(f.x+.5);
      if(b!=last){i0=S(b,3);i1=S(b,4);i2=S(b,5); lp=vec3(dot(i0,vec4(p,1.)),dot(i1,vec4(p,1.)),dot(i2,vec4(p,1.))); last=b;}
      vec4 r0=texelFetch(uPrim,ivec2(0,i),0),r1=texelFetch(uPrim,ivec2(1,i),0),r2=texelFetch(uPrim,ivec2(2,i),0);
      vec3 q=vec3(dot(r0,vec4(lp,1.)),dot(r1,vec4(lp,1.)),dot(r2,vec4(lp,1.)));
      vec3 m=q.x*r0.xyz+q.y*r1.xyz+q.z*r2.xyz; float k0=length(q),k1=max(length(m),1e-4),d=k0*(k0-1.)/k1+far*.12;
      if(d>.12) continue;
      float w=exp(-d/uK); s+=w; m*=w/k1; g+=m.x*i0.xyz+m.y*i1.xyz+m.z*i2.xyz;
    }
    if(s<=0.) break;
    vCav=length(g)/s; n=normalize(g+vec3(1e-6)); float D=-uK*log(s); in_=-D; vec3 u=normalize(mix(n,n0,mx)); float nu=dot(n,u),mv=D<0.?D*(1.-smoothstep(.020+jt*.040-md*.012,.045+jt*.090-md*.020,-D))*smoothstep(-.05,.45,nu):min(D,.05); p-=u*clamp(mv/max(.5,nu),-.05,.05);
  }
  // skin tucked inside a fold keeps a calm normal and no dark, so the crease beside it stays a clean line
  float hid=smoothstep(.003,.014,in_); vCav=mix(vCav,1.,max(hid,.8*smoothstep(.06,.22,all.x)*smoothstep(1.,.86,all.x))); n=normalize(mix(n,n0,hid));
  vN=n; vP=p; vR=aPos;
  vHi=aHi;
  vMu=int((aMus.z<.5?aMus.x:aMus.y)+.5);
  // shorts and hair sit a little proud of the skin
  float mid=step(abs(aPos.x),.3);
  float sh=mid*smoothstep(.556,.568,aPos.y)*smoothstep(1.018,1.008,aPos.y);
  float z=aPos.z,hl=1.694+.90*clamp(z-.026,0.,.040)+.10*max(z-.066,0.)-1.05*clamp(-z-.018,0.,.062);
  float hr=mid*smoothstep(-.004,.008,aPos.y-hl);
  vHair=aPos.y-hl; p+=n*(.006*sh+.007*hr);
  gl_Position=uVP*vec4(p,1.);
}`;
const SKIN_F = `#version 300 es
precision highp float; precision highp int;
in vec3 vN,vP,vR; in float vHi,vHair,vCav; out vec4 o;
uniform vec3 uSkin,uHair,uShort,uStripe,uHot; uniform float uPulse,uMirror; uniform vec4 uFib[20]; flat in int vMu;
${LIGHT}
void main(){
  vec3 N=normalize(vN); vec3 c=uSkin; float gl=.16;
  float body=step(abs(vR.x),.3), e=fwidth(vR.y)+1e-5;
  // hair with soft stubble along the jaw
  float eh=fwidth(vHair)+1e-5, hair=body*smoothstep(-eh,eh,vHair)*step(1.6,vR.y);
  float jaw=1.652-.30*max(vR.z-.03,0.), brd=body*smoothstep(jaw+.010,jaw-.012,vR.y)*smoothstep(1.578,1.600,vR.y)*smoothstep(-.004,.022,vR.z);
  c=mix(c,uHair,max(hair,brd*.42));
  // shorts
  float sm=body*smoothstep(.562-e,.562+e,vR.y)*smoothstep(1.012+e,1.012-e,vR.y);
  vec3 sc=uShort; float ax=abs(vR.x);
  float cx=.092+(.945-vR.y)*.115, ez=fwidth(vR.z)+1e-5, st=smoothstep(.0075+ez,.0075-ez,abs(vR.z+.004))*step(cx,ax);
  sc=mix(sc,uStripe,st*step(vR.y,.985)); sc=mix(sc,sc*.7,smoothstep(.985-e,.985+e,vR.y)); sc=mix(sc,sc*.75,smoothstep(.574+e,.574-e,vR.y));
  c=mix(c,sc,sm);
  // the breastbone stays bare, so the chest reads as two halves
  float ex=fwidth(vR.x)+1e-5, bw=.0042+.42*max(vR.y-1.392,0.)+.55*max(1.304-vR.y,0.), bone=(1.-smoothstep(bw-ex,bw+ex,ax))*step(0.,vR.z)*smoothstep(1.262,1.272,vR.y)*smoothstep(1.45,1.44,vR.y);
  float h=clamp(vHi,0.,1.)*(1.-bone),k=smoothstep(.42,.72,h),aid=smoothstep(.12,.27,h); // red: the muscle this is for. pink: a muscle that helps
  // fine lines along each muscle, the way an anatomy plate is drawn
  vec4 fb=uFib[vMu]; vec3 q=vec3(ax,vR.y,vR.z); float u=dot(q,fb.xyz)*fb.w+.55*sin(dot(q,fb.yzx)*31.+ax*17.)+.35*sin(q.y*57.+q.z*23.),fu=fwidth(u),ln=abs(fract(u)-.5)*2.;
  float fine=smoothstep(.10,.75,ln)*.5+.5; fine=mix(fine,.80,smoothstep(.22,.62,fu)); vec3 hot=uHot*mix(.80,1.07,fine);
  c=mix(mix(c,mix(mix(uSkin,uHot,.42)*mix(.92,1.04,fine),mix(sc,uHot,.30),sm),aid),mix(hot,hot*.60,sm),k); // under the shorts the red is deeper, and a helping muscle is dark red instead of pink
  float cav=smoothstep(.62,.99,vCav); float ao=mix(.55,1.,smoothstep(-.7,.6,N.y+.35))*mix(.42,1.,cav); c*=mix(.70,1.,cav);
  vec3 L=lit(c,gl+k*.25,N,vP,ao,0.);
  L+=uHot*k*uPulse*mix(1.,.55,sm);
  o=vec4(tone(L),uMirror>0.?smoothstep(.95,.0,vP.y):1.);
}`;
const RIG_V = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aInf; // part a, part b, blend, material
uniform vec4 uPart[${MAXP * 3}]; uniform mat4 uVP; out vec3 vN,vP; flat out int vM;
void main(){ int a=int(aInf.x+.5)*3,b=int(aInf.y+.5)*3; vec4 p=vec4(aPos,1.);
  vec3 A=vec3(dot(uPart[a],p),dot(uPart[a+1],p),dot(uPart[a+2],p)),C=vec3(dot(uPart[b],p),dot(uPart[b+1],p),dot(uPart[b+2],p));
  vec4 n=vec4(aNor,0.); vec3 Na=vec3(dot(uPart[a],n),dot(uPart[a+1],n),dot(uPart[a+2],n)),Nc=vec3(dot(uPart[b],n),dot(uPart[b+1],n),dot(uPart[b+2],n));
  vP=mix(A,C,aInf.z); vN=mix(Na,Nc,aInf.z); vM=int(aInf.w+.5); gl_Position=uVP*vec4(vP,1.); }`;
const RIG_F = `#version 300 es
precision highp float; precision highp int; in vec3 vN,vP; flat in int vM; out vec4 o; uniform vec4 uPal[16]; uniform float uMirror;
${LIGHT}
void main(){ vec3 N=normalize(vN); vec4 m=uPal[vM]; float metal=vM==3?1.:0.;
  float ao=mix(.6,1.,smoothstep(-.7,.7,N.y+.35))*mix(.72,1.,smoothstep(0.,.35,vP.y));
  o=vec4(tone(lit(m.rgb,m.a,N,vP,ao,metal)),uMirror>0.?smoothstep(.95,.0,vP.y):1.); }`;
const PICK_F = `#version 300 es
precision highp float; precision highp int; flat in int vMu; out vec4 o; void main(){ o=vec4(float(vMu)/64.,1.,0.,1.); }`;
const DEPTH_F = `#version 300 es
precision mediump float; void main(){}`;
const FLOOR_V = `#version 300 es
layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform vec3 uC; out vec3 vP; void main(){ vP=vec3(aPos.x*4.+uC.x,0.,aPos.y*4.+uC.z); gl_Position=uVP*vec4(vP,1.); }`;
const FLOOR_F = `#version 300 es
precision highp float; in vec3 vP; out vec4 o; uniform vec3 uC; uniform float uShade,uMirror; uniform sampler2D uRef; uniform vec2 uRes;
${LIGHT}
void main(){ float r=length(vP.xz-uC.xz),s0=shadow(vP,vec3(0.,1.,0.),0.),sh=(1.-calm(s0))*uShade*smoothstep(3.6,1.2,r); vec3 c=vec3(0.); float a=0.;
  if(uMirror>0.){ vec2 uv=gl_FragCoord.xy/uRes; float t0=rnd(gl_FragCoord.xy)*6.2831; for(int i=0;i<8;i++){float q=sqrt((float(i)+.5)/8.),t=t0+float(i)*2.39996; vec4 s=texture(uRef,uv+vec2(cos(t)*.0045,sin(t)*.0075)*q); c+=s.rgb*s.a; a+=s.a;}
    float g=pow(1.-clamp(normalize(uEye-vP).y,0.,1.),2.)*uMirror*smoothstep(3.2,1.3,r)/8.; c*=g; a*=g; }
  o=vec4(c,a+(1.-a)*sh); }`;

// All programs are asked for at once, and the phone builds them while the body is being prepared. The answer is read at first use.
const prog = (gl, v, f) => {
  const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, c]) => { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); gl.attachShader(p, o); return o; }); let u = null;
  gl.linkProgram(p);
  return { p, get u() {
    if (u) return u;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error([...sh.map(o => gl.getShaderInfoLog(o)), gl.getProgramInfoLog(p)].filter(Boolean).join(' '));
    u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return u;
  } };
};
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
export const hexLin = lin;

const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
const ortho = (w, h, n, f) => [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
const look = (e, c, up) => { const z = norm(sub(e, c)), x = norm(cross(up, z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };
const m4 = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };

export class Stage {
  constructor(canvas, mesh) { // the body can follow later, with dress()
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.c = canvas; this.gl = gl; this.mesh = mesh; this.dpr = 1;
    this.cam = { yaw: 35, pitch: 12, dist: 4, fov: 30, target: [0, 0.9, 0] };
    this.look = {}; this.hi = new Float32Array(20); this.pulse = 0.2;
    this.begin(); if (mesh) this.dress(mesh);
  }
  init() { this.begin(); this.dress(this.mesh); }
  begin() {
    const gl = this.gl;
    this.pSkin = prog(gl, SKIN_V, SKIN_F); this.pRig = prog(gl, RIG_V, RIG_F); this.pFloor = prog(gl, FLOOR_V, FLOOR_F);
    this.pPick = prog(gl, SKIN_V, PICK_F); this.dSkin = prog(gl, SKIN_V, DEPTH_F); this.dRig = prog(gl, RIG_V, DEPTH_F);
    const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return t; };
    this.tPrim = tex(4, PRIMS.length); this.tBone = tex(6, NB);
    this.tNear = gl.createTexture();
    this.primData = new Float32Array(PRIMS.length * 16); this.boneData = new Float32Array(NB * 24);
    const SZ = this.SZ = 1024;
    this.tSh = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tSh); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SZ, SZ);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.fSh = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fSh); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tSh, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.rawSh = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.NONE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(this.rawSh, k, v); gl.bindSampler(3, this.rawSh);
    this.fRef = null;
  }
  dress(mesh) {
    const gl = this.gl, { skin, fist, hand, shoe } = this.mesh = mesh, bind = skin.bind ||= bindSkin(skin);
    const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    { const w = ROW * REACH / 4, h = Math.ceil(skin.pos.length / 3 / ROW), d = new Uint8Array(w * h * 4).fill(255); d.set(bind.list); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tNear); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8UI, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, d); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.activeTexture(gl.TEXTURE0); }
    this.vSkin = gl.createVertexArray(); gl.bindVertexArray(this.vSkin);
    buf(gl.ARRAY_BUFFER, skin.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    buf(gl.ARRAY_BUFFER, bind.bone); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 4, gl.UNSIGNED_BYTE, 0, 0);
    buf(gl.ARRAY_BUFFER, bind.wt); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    buf(gl.ARRAY_BUFFER, bind.mus); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);
    buf(gl.ARRAY_BUFFER, smoothNormals(skin.pos, skin.idx)); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, 0, 0);
    this.bind = bind; this.glow = null; this.bHi = buf(gl.ARRAY_BUFFER, new Float32Array(skin.pos.length / 3)); gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 1, gl.FLOAT, false, 0, 0);
    buf(gl.ARRAY_BUFFER, bind.zone); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
    buf(gl.ELEMENT_ARRAY_BUFFER, skin.idx); this.nSkin = skin.idx.length;
    // hands and shoes share the machine shader: parts 0-5 = handL handR footL toeL footR toeR
    const pos = [], nor = [], inf = [], idx = [];
    const put = (m, sx, pa, pb, blend, mat) => { const o = pos.length / 3; for (let i = 0; i < m.pos.length / 3; i++) { const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2]; pos.push(x * sx, y, z); nor.push(m.nor[i * 3] * sx, m.nor[i * 3 + 1], m.nor[i * 3 + 2]); inf.push(pa, pb, blend(x, y, z), mat(i)); } for (let i = 0; i < m.idx.length; i += 3) sx > 0 ? idx.push(o + m.idx[i], o + m.idx[i + 1], o + m.idx[i + 2]) : idx.push(o + m.idx[i], o + m.idx[i + 2], o + m.idx[i + 1]); };
    const z0 = () => 0, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    // Two sets of hands: wrapped around a handle, or closed. Which one is drawn depends on the picture.
    put(fist, 1, 0, 0, z0, () => 8); put(fist, -1, 1, 1, z0, () => 8); const h0 = idx.length; put(hand, 1, 0, 0, z0, () => 8); put(hand, -1, 1, 1, z0, () => 8); const h1 = idx.length;
    const sb = (x, y, z) => sm(0.105, 0.145, z), mt = i => shoe.mat[i];
    put(shoe, 1, 2, 3, sb, mt); put(shoe, -1, 4, 5, sb, mt);
    this.gExtra = this.upload({ pos, nor, inf, idx }); this.cut = [h0, h1, idx.length];
    this.vFloor = gl.createVertexArray(); gl.bindVertexArray(this.vFloor); buf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); [this.pSkin, this.pRig, this.pFloor, this.dSkin, this.dRig].forEach(p => p.u); // a phone that cannot build one says so here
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
  paint() {
    const key = this.hi.join() + (this.side || 0); if (key === this.glow) return; this.glow = key;
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.bHi); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.bind.glow(this.hi, this.side || 0)); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  // bones: matrices from solve(); parts: list of 3x4 transforms for the machine; flex: muscle swelling
  setPose(bones, parts, flex) {
    this.bones = bones; this.parts = parts || []; const d = this.boneData;
    const turns = boneTurns(bones);
    for (let b = 0; b < NB; b++) { const s = turns[b], i = inv(bones[b]); for (let k = 0; k < 8; k++) d[b * 24 + k] = s[k]; for (let k = 0; k < 12; k++) d[b * 24 + 12 + k] = i[k]; }
    const q = this.primData, first = !this.primReady; this.primReady = true;
    PRIMS.forEach((p, i) => {
      if (!first && !p.opt && !p.span && !p.bent) return;
      q.set(poseRows(p, bones, flex), i * 16);
      if (first) { q[i * 16 + 12] = p.bone; q[i * 16 + 13] = p.limb; q[i * 16 + 14] = p.zone[0]; q[i * 16 + 15] = p.zone[1]; }
    });
  }
  resize(w, h, dpr) { const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } this.dpr = dpr; }
  // Half-size picture of the scene seen in the floor.
  mirrorTarget() {
    const gl = this.gl, w = Math.max(8, this.c.width >> 1), h = Math.max(8, this.c.height >> 1); if (this.fRef && this.rw === w && this.rh === h) return true;
    if (this.fRef) { gl.deleteFramebuffer(this.fRef); gl.deleteTexture(this.tRef); gl.deleteRenderbuffer(this.dRef); }
    this.tRef = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.tRef); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.dRef = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.dRef); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    this.fRef = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fRef); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tRef, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.dRef);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.rw = w; this.rh = h; return ok;
  }
  eye() { const { yaw, pitch, dist, target } = this.cam, y = yaw * RAD, p = pitch * RAD; return add(target, [Math.sin(y) * Math.cos(p) * dist, Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist]); }
  matrices() {
    const { target, fov } = this.cam, e = this.eye(), asp = this.c.width / this.c.height;
    const f = fov * RAD;
    const sh = this.cam.shift || [0, 0], P = persp(f, asp, 0.3, 30); P[8] = -sh[0]; P[9] = -sh[1];
    return { VP: m4(P, look(e, target, [0, 1, 0])), e };
  }
  render() {
    const gl = this.gl, k = this.look; if (!this.bones || gl.isContextLost()) return; this.paint();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tBone); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 6, NB, gl.RGBA, gl.FLOAT, this.boneData);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tPrim); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, PRIMS.length, gl.RGBA, gl.FLOAT, this.primData);
    const extra = new Float32Array(MAXP * 12), mach = new Float32Array(MAXP * 12);
    [B.handL, B.handR, B.footL, B.toeL, B.footR, B.toeR].forEach((b, i) => { let m = this.bones[b]; if (b === B.toeL || b === B.toeR) m = mm(m, [1, 0, 0, 0, 0, 1, 0, 0.075, 0, 0, 1, -0.125]); extra.set(m, i * 12); });
    for (let i = 0; i < MAXP; i++) mach.set(this.parts[i] || IDENT, i * 12);
    const { VP, e } = this.matrices(), c = this.cam.target, ya = this.cam.yaw * RAD, cs = Math.cos(ya), sn = Math.sin(ya), turn = v => [v[0] * cs + v[2] * sn, v[1], v[2] * cs - v[0] * sn], key = norm(turn(k.key || [0.62, 1, 0.72]));
    // Stage lights. 0: only the working muscle glows. Then the edge light, then the main light. Above 1: a flash.
    const on = this.on ?? 1, up = (a, b) => { const t = clamp((on - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, kRim = up(0, .32) * (1.7 - .7 * up(.3, 1)), kKey = up(.25, 1), kAmb = .05 + .95 * up(.12, .95), kExp = Math.max(1, on), dimmed = (v, f) => v.map(x => x * f);
    const lc = k.lightAt || [c[0], 0.8, c[2]], R = k.reach || 1.75, lx = norm(cross([0, 1, 0.01], key)), ly = cross(key, lx), LVP = m4(ortho(R, R, 0.1, 9), look(add(lc, mul(key, 4.5)), lc, [0, 1, 0.01]));
    const skin = (P, vp, it) => { gl.useProgram(P.p); gl.uniform1i(P.u.uBone, 0); gl.uniform1i(P.u.uPrim, 1); gl.uniform1i(P.u.uNear, 5); gl.uniform1i(P.u.uIt, it); gl.uniform1f(P.u.uK, K); gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.bindVertexArray(this.vSkin); };
    const rig = (P, vp, g, m) => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.uniform4fv(P.u.uPart, m); gl.bindVertexArray(g.v); if (g !== this.gExtra) return gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); const [h0, h1, end] = this.cut, a = this.closed ? h0 : 0; gl.drawElements(gl.TRIANGLES, a ? h1 - h0 : h0, gl.UNSIGNED_INT, a * 4); gl.drawElements(gl.TRIANGLES, end - h1, gl.UNSIGNED_INT, h1 * 4); };
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fSh); gl.viewport(0, 0, this.SZ, this.SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    if (!k.noBody) { skin(this.dSkin, LVP, (this.passes || 3) > 2 ? 2 : 1); gl.drawElements(gl.TRIANGLES, this.nSkin, gl.UNSIGNED_INT, 0); rig(this.dRig, LVP, this.gExtra, extra); }
    if (this.gMach) rig(this.dRig, LVP, this.gMach, mach);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // main pass
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tSh); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tSh);
    const light = P => { const u = P.u; gl.useProgram(P.p); gl.uniform1i(u.uSh, 2); if (u.uShRaw) gl.uniform1i(u.uShRaw, 3); gl.uniformMatrix4fv(u.uLVP, false, LVP); if (u.uLx) { gl.uniform3fv(u.uLx, mul(lx, 2 * R / 8.9)); gl.uniform3fv(u.uLy, mul(ly, 2 * R / 8.9)); gl.uniform1i(u.uTap, this.taps ?? 14); } if (u.uRig) gl.uniform2f(u.uRig, cs, sn); if (u.uMirror) gl.uniform1f(u.uMirror, seen); const v = (n, x) => u[n] && gl.uniform3fv(u[n], x); v('uKey', key); v('uKeyCol', dimmed(k.keyCol || [1.75, 1.68, 1.58], kKey)); v('uSky', dimmed(k.sky || [.40, .43, .50], kAmb)); v('uGround', dimmed(k.ground || [.13, .12, .13], kAmb)); v('uFill', norm(turn(k.fill || [-0.8, 0.25, 0.5]))); v('uRoomA', dimmed(k.roomA || [.1, .1, .12], kAmb)); v('uRoomB', dimmed(k.roomB || [.3, .3, .34], kAmb)); if (u.uBox) gl.uniform1f(u.uBox, .10 + .90 * kKey); v('uFillCol', dimmed(k.fillCol || [.24, .28, .36], kAmb)); v('uRimCol', dimmed(k.rim || [.35, .37, .42], kRim)); v('uEye', eyeAt); if (u.uExp) gl.uniform1f(u.uExp, (k.exposure || 0.72) * kExp); };
    const pal = new Float32Array(64); (k.pal || []).forEach((p, i) => pal.set(p, i * 4));
    let seen = 0, eyeAt = e; // while the reflection is drawn: 1, and the eye below the floor
    const scene = (vp, passes, flip) => {
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); light(this.pRig); gl.uniform4fv(this.pRig.u.uPal, pal);
      if (!k.noBody) rig(this.pRig, vp, this.gExtra, extra);
      if (this.gMach) rig(this.pRig, vp, this.gMach, mach);
      if (k.noBody) return;
      light(this.pSkin); skin(this.pSkin, vp, passes); const u = this.pSkin.u; gl.uniform4fv(u.uFib, FIB);
      gl.uniform3fv(u.uSkin, k.skin || lin('#e9e4dc')); gl.uniform3fv(u.uHair, k.hair || lin('#3b3632')); gl.uniform3fv(u.uShort, k.short || lin('#2a2c31')); gl.uniform3fv(u.uStripe, k.stripe || lin('#ffffff')); gl.uniform3fv(u.uHot, k.hot || lin('#e5202c')); gl.uniform1f(u.uPulse, this.pulse * (.35 + .65 * kKey) + .26 * (1 - kKey));
      gl.drawElements(gl.TRIANGLES, this.nSkin, gl.UNSIGNED_INT, 0);
    };
    const glass = this.reflect !== false && !k.noFloor ? k.mirror ?? .3 : 0, mirrored = glass > 0 && this.mirrorTarget();
    if (mirrored) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fRef); gl.viewport(0, 0, this.rw, this.rh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      seen = 1; eyeAt = [e[0], -e[1], e[2]]; scene(m4(VP, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), 1, true); seen = 0; eyeAt = e; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    scene(VP, this.passes || 3, false);
    if (!k.noFloor) {
      seen = mirrored ? glass : 0; light(this.pFloor); const u = this.pFloor.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uC, [lc[0], 0, lc[2]]); gl.uniform1f(u.uShade, (k.shade ?? 0.5) * (.25 + .75 * kKey)); gl.uniform2f(u.uRes, this.c.width, this.c.height);
      if (mirrored) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.tRef); } gl.uniform1i(u.uRef, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(this.vFloor); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }
  // Share of the picture that is bright, solid man. Close to zero means this graphics chip draws something wrong.
  lightShare() {
    const gl = this.gl, w = this.c.width, h = this.c.height, a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); let n = 0;
    for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 250 && a[i] > 120 && a[i + 1] > 110 && a[i + 2] > 100) n++; return n / (w * h);
  }
  // Which muscle is under this point (CSS pixels)? 0 when the skin is not hit.
  pick(x, y) {
    const gl = this.gl; if (!this.bones || gl.isContextLost()) return 0;
    const px = Math.round(x * this.dpr), py = this.c.height - Math.round(y * this.dpr), { VP } = this.matrices(), P = this.pPick, out = new Uint8Array(4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); gl.enable(gl.SCISSOR_TEST); gl.scissor(px - 1, py - 1, 3, 3); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tBone); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tPrim); gl.uniform1i(P.u.uBone, 0); gl.uniform1i(P.u.uPrim, 1); gl.uniform1i(P.u.uNear, 5); gl.uniform1i(P.u.uIt, 3); gl.uniform1f(P.u.uK, K); gl.uniformMatrix4fv(P.u.uVP, false, VP);
    gl.enable(gl.CULL_FACE); gl.bindVertexArray(this.vSkin); gl.drawElements(gl.TRIANGLES, this.nSkin, gl.UNSIGNED_INT, 0); gl.disable(gl.CULL_FACE); gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(null);
    this.render(); return out[1] > 200 ? Math.round(out[0] / 255 * 64) : 0;
  }
  project(p) { const { VP } = this.matrices(), x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [(x / w * .5 + .5) * this.c.width / this.dpr, (.5 - y / w * .5) * this.c.height / this.dpr, w]; }
}
