// The pond itself: sandy floor, pebbles, sunlight caustics, tree shadows and
// mossy rocks on the banks, drawn by one WebGL shader. It renders at a fraction
// of screen resolution (the CSS scales it up), which keeps it cheap.
//
// On top of that runs a small wave simulation: a height field the size of a
// quarter of the screen, stepped on the GPU. The cursor, clicks, falling
// leaves and feeding koi push into it, and the floor is drawn bent through the
// moving surface, with light catching the wave crests.
//
// Once the painted pond (public/pond/pond.jpg) has loaded it replaces the
// code-drawn floor and rocks: the picture fills the screen width and repeats
// down the page, mirrored so the seams match. Before it loads, or if it fails,
// the code-drawn pond shows instead.

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R;     // canvas size in pixels
uniform float SC;   // canvas pixels per CSS pixel
uniform float T;    // time, seconds
uniform float S;    // how far down the pond we are, CSS pixels
uniform float N;    // 0 = day, 1 = night
uniform vec3 L;     // light color for the time of day
uniform sampler2D HT; // wave heights (r)
uniform vec2 HX;    // one texel of the wave texture
uniform float HON;  // 1 when the wave simulation is running
uniform sampler2D BG; // painted pond, day
uniform sampler2D BGN; // painted pond, night
uniform float TON;  // 1 once the day picture is loaded
uniform float TN;   // 1 once the night picture is loaded
uniform float IA;   // picture height / width

float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*nz(p);p*=2.03;a*=.5;}return s;}
// x: distance to nearest cell point, y: gap to second nearest (0 on cell edges), z: cell id
vec3 vor(vec2 p){vec2 i=floor(p),f=fract(p);float d1=9.,d2=9.;vec2 id=i;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 r=g+h2(i+g)-f;float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;id=i+g;}else if(d<d2)d2=d;}
  return vec3(sqrt(d1),sqrt(d2)-sqrt(d1),h1(id));}

// light on the wave crests: shade by the surface normal, plus a sharp highlight
vec3 waveLight(vec2 g,float hh){
  vec3 n=normalize(vec3(-g*9.,1.));
  vec3 ld=normalize(vec3(-.35,.55,1.));
  float lit=dot(n,ld)-dot(vec3(0.,0.,1.),ld);
  float spec=pow(max(dot(reflect(-ld,n),vec3(0.,0.,1.)),0.),60.)-pow(dot(reflect(-ld,vec3(0.,0.,1.)),vec3(0.,0.,1.)),60.);
  vec3 sheen=mix(vec3(1.,.98,.92),vec3(.7,.8,1.),N);
  return sheen*(max(spec,0.)*.65+max(lit,0.)*.55+min(lit,0.)*.3+hh*.12)*(1.-N*.4);
}

void main(){
  vec2 css0=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/SC;
  float W=R.x/SC;
  float t=T;

  // the moving surface: slope of the wave field bends what we see below it
  vec2 sv=gl_FragCoord.xy/R;
  vec2 g=vec2(0.);float hh=0.;
  if(HON>.5){
    hh=texture2D(HT,sv).r;
    g=vec2(texture2D(HT,sv+vec2(HX.x,0.)).r-texture2D(HT,sv-vec2(HX.x,0.)).r,
           texture2D(HT,sv+vec2(0.,HX.y)).r-texture2D(HT,sv-vec2(0.,HX.y)).r);
  }
  vec2 css=css0+vec2(g.x,-g.y)*70.;
  vec2 uv=(css+vec2(0.,S))/700.;
  vec2 uv0=(css0+vec2(0.,S))/700.;
  vec2 q=gl_FragCoord.xy/R;
  float vig=.9+.1*smoothstep(1.,.3,length(q-.5)*1.3);

  if(TON>.5){
    // the painted pond, repeated down the page and mirrored at each seam
    float th=W*IA;
    vec2 p0=vec2(css0.x/W,(css0.y+S)/th);
    p0.y=abs(mod(p0.y+1.,2.)-1.);
    // teal pixels are water; rocks, moss and leaves bend much less
    vec3 a0=texture2D(BG,p0).rgb;
    float wm=smoothstep(-.05,.07,min(a0.g,a0.b)-a0.r);
    // the surface is never still: a slow flowing wobble on top of the waves
    vec2 fa=uv*2.6+vec2(t*.09,t*.05),fb=uv*2.6+vec2(5.2,1.3)-vec2(t*.06,t*.08);
    vec2 fw=vec2(nz(fa)*.67+nz(fa*2.03)*.33,nz(fb)*.67+nz(fb*2.03)*.33)-.5;
    vec2 p1=vec2((css.x+fw.x*14.)/W,(css.y+fw.y*14.+S)/th);
    p1.y=abs(mod(p1.y+1.,2.)-1.);
    vec2 pr=mix(p0,p1,mix(.25,1.,wm));
    vec3 col=texture2D(BG,pr).rgb;
    if(TN>.5)col=mix(col,texture2D(BGN,pr).rgb,N);
    // sunlight caustics: two drifting cell networks, bent by the flow
    vec3 ca=vor(uv*5.+vec2(t*.06,t*.035)+fw*.9);
    vec3 cb=vor(uv*6.8+vec2(-t*.045,t*.055)+fw*1.1+3.1);
    float cs=(exp(-ca.y*10.)*.7+exp(-cb.y*13.)*.5)*(.45+.8*nz(uv*2.2+t*.04));
    col+=vec3(1.,.98,.88)*cs*.19*wm*(1.-N*.75);
    // cloud and tree shadows sliding across the pond
    vec2 sp=uv*1.2+vec2(t*.018,t*.011);
    float sh=smoothstep(.3,.75,nz(sp)*.67+nz(sp*2.03)*.33);
    col*=1.-.16*sh;
    // small ripples catching the light everywhere, plus the real waves
    vec2 ga=(vec2(nz(uv*9.+vec2(t*.35,t*.2)),nz(uv*9.+vec2(3.7,8.1)-vec2(t*.25,t*.32)))-.5)*.05*wm;
    col+=waveLight(g+ga,hh)*mix(.5,1.,wm);
    col*=L;
    col=mix(col,col*vec3(.30,.40,.70)*.6,N*(1.-TN));
    gl_FragColor=vec4(col*vig,1.);
    return;
  }

  // the surface moves, so the floor wobbles a little
  vec2 w=vec2(fbm(uv*3.+t*.08),fbm(uv*3.+vec2(5.2,1.3)-t*.07))-.5;
  vec2 fu=uv+w*.018;

  // sandy floor with scattered pebbles
  vec3 sand=mix(vec3(.80,.76,.64),vec3(.91,.87,.75),fbm(fu*7.));
  vec3 v=vor(fu*18.);
  float peb=smoothstep(.30+.12*v.z,.18,v.x)*step(.72,fract(v.z*7.3));
  vec3 pc=mix(vec3(.70,.66,.58),vec3(.93,.89,.81),fract(v.z*3.1))*(.82+.3*smoothstep(.36,0.,v.x));
  vec3 floorc=mix(sand,pc,peb);

  // clear water, deeper in patches and deeper the further down the page you go
  float depth=clamp(.12+.45*fbm(fu*1.1+vec2(0.,.4))+min(S/9000.,.25),0.,1.);
  vec3 tint=mix(vec3(.70,.93,.90),vec3(.14,.52,.57),depth);
  vec3 col=floorc*tint*1.12;

  // sunlight caustics: two drifting cell networks
  vec3 ca=vor(fu*5.5+vec2(t*.05,t*.03)+w*.6);
  vec3 cb=vor(fu*7.+vec2(-t*.04,t*.05)+w*.8+3.1);
  float c=(exp(-ca.y*11.)*.7+exp(-cb.y*14.)*.5)*(.45+.8*fbm(uv*2.+t*.03));
  col+=vec3(1.,.98,.88)*c*(1.-depth*.5)*.42*(1.-N*.85);

  // mossy boulders along the banks
  float edge=min(css0.x,W-css0.x)/700.;
  vec3 bv=vor(uv0*vec2(2.2,2.6)+vec2(.3,0.));
  float rf=bv.x+edge*3.2-.25+.12*fbm(uv0*6.);
  float rock=smoothstep(.62,.5,rf);
  float rh=clamp(1.-bv.x*1.6,0.,1.);
  float rd=fbm(uv0*24.+bv.z*5.);
  float shade=.5+.65*smoothstep(0.,1.,rh)+.3*(fbm(uv0*9.)-.5)+.3*(rd-.5);
  vec3 moss=mix(vec3(.27,.39,.20),vec3(.57,.67,.36),rd);
  vec3 granite=mix(vec3(.55,.55,.5),vec3(.73,.71,.65),fbm(uv0*20.));
  vec3 rockc=mix(granite,moss,smoothstep(.35,.7,fbm(uv0*5.+bv.z*3.)+rh*.3))*shade;
  col*=1.-.35*smoothstep(.75,.5,rf-.06)*(1.-rock);

  // shadows from trees overhead, drifting slowly
  float sh=smoothstep(.5,.66,fbm(uv*1.4+vec2(t*.012,t*.008))+.1*fbm(uv*9.+t*.04));
  col*=1.-.3*sh;

  // glints on the surface (moonlight at night)
  float gl=pow(max(0.,fbm(uv*12.+t*.22)-.56)*2.3,3.);
  col+=mix(vec3(1.),vec3(.75,.85,1.),N)*gl*(.3+N*.5)*(1.-sh);

  col+=waveLight(g,hh);

  col=mix(col,rockc*(1.-.25*sh),rock);
  col*=L;
  col=mix(col,col*vec3(.30,.40,.70)*.6,N);
  gl_FragColor=vec4(col*vig,1.);
}`;

// One step of the wave equation. r = height now, g = height a step ago.
const SIM = `
precision highp float;
uniform sampler2D ST;
uniform vec2 TX;      // one texel
uniform vec2 SH;      // how far the pond scrolled since last frame, in texture units
uniform float AS;     // width / height
uniform vec4 D[16];   // drops: x, y (0..1, y up), radius (in heights), strength
uniform int DN;
float at(vec2 q){return (q.x<0.||q.y<0.||q.x>1.||q.y>1.)?0.:texture2D(ST,q).r;}
void main(){
  vec2 v=gl_FragCoord.xy*TX;
  vec2 q=v+SH;
  float prev=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?0.:texture2D(ST,q).g;
  float now=at(q);
  float nb=at(q+vec2(TX.x,0.))+at(q-vec2(TX.x,0.))+at(q+vec2(0.,TX.y))+at(q-vec2(0.,TX.y));
  float h=(nb*.5-prev)*.986;
  for(int i=0;i<16;i++){
    if(i>=DN)break;
    vec2 d=v-D[i].xy;d.x*=AS;
    h+=D[i].w*exp(-dot(d,d)/(D[i].z*D[i].z));
  }
  gl_FragColor=vec4(h,now,0.,1.);
}`;

export type Water = {
  draw(t: number, scroll: number, night: number, light: [number, number, number]): void;
  resize(w: number, h: number): void;
  /** Push the surface at a screen point (CSS px). r is the radius in CSS px. */
  drop(x: number, y: number, r: number, strength: number): void;
  /** False when the browser can't run the wave simulation. */
  waves: boolean;
  /** Use the painted pond picture (and its night version, once loaded). */
  setPicture(img: TexImageSource & { width: number; height: number }, night?: boolean): void;
};

/**
 * How much of the screen resolution the water renders at: half while it is the
 * soft code-drawn pond. Once the painted pond is in, it matches the painting's
 * own detail (one canvas pixel per picture pixel, up to the screen's density):
 * drawing more pixels than the picture has costs speed and adds nothing.
 */
const SCALE_DRAWN = 0.5;
/** The wave field is this fraction of the screen size, in CSS pixels. */
const SIM_SCALE = 0.25;
/** Wave steps per frame: more steps, faster waves. */
const STEPS = 2;
const MAX_DROPS = 16;

type GL = WebGLRenderingContext | WebGL2RenderingContext;

export function makeWater(canvas: HTMLCanvasElement, simulate = true): Water | null {
  const opts: WebGLContextAttributes = { antialias: false, depth: false, stencil: false, powerPreference: "low-power" };
  const gl2 = canvas.getContext("webgl2", opts) as WebGL2RenderingContext | null;
  const gl: GL | null = gl2 ?? (canvas.getContext("webgl", opts) as WebGLRenderingContext | null);
  if (!gl) return null;

  const program = (frag: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
    }
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  };
  const prog = program(FRAG);
  if (!prog) return null;

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const uR = u(prog, "R"), uSC = u(prog, "SC"), uT = u(prog, "T"), uS = u(prog, "S"), uN = u(prog, "N"), uL = u(prog, "L");
  const uHT = u(prog, "HT"), uHX = u(prog, "HX"), uHON = u(prog, "HON");
  const uBG = u(prog, "BG"), uBGN = u(prog, "BGN"), uTON = u(prog, "TON"), uTN = u(prog, "TN"), uIA = u(prog, "IA");
  let dayTex: WebGLTexture | null = null, nightTex: WebGLTexture | null = null, aspect = 1.78, picW = 1;

  // The wave field needs half-float render targets (WebGL 2 with
  // EXT_color_buffer_float). Without them the water still draws, just still.
  const canWave =
    simulate && !!gl2 && !!(gl2.getExtension("EXT_color_buffer_float") || gl2.getExtension("EXT_color_buffer_half_float"));
  const simProg = canWave ? program(SIM) : null;
  const waves = !!simProg;
  const sST = simProg && u(simProg, "ST"), sTX = simProg && u(simProg, "TX"), sSH = simProg && u(simProg, "SH");
  const sAS = simProg && u(simProg, "AS"), sD = simProg && u(simProg, "D"), sDN = simProg && u(simProg, "DN");

  type Target = { tex: WebGLTexture; fb: WebGLFramebuffer };
  let a: Target | null = null, b: Target | null = null;
  let simW = 0, simH = 0;
  const makeTarget = (w: number, h: number): Target | null => {
    if (!gl2) return null;
    const tex = gl2.createTexture()!;
    gl2.bindTexture(gl2.TEXTURE_2D, tex);
    gl2.texImage2D(gl2.TEXTURE_2D, 0, gl2.RGBA16F, w, h, 0, gl2.RGBA, gl2.HALF_FLOAT, null);
    gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_MIN_FILTER, gl2.LINEAR);
    gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_MAG_FILTER, gl2.LINEAR);
    gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_WRAP_S, gl2.CLAMP_TO_EDGE);
    gl2.texParameteri(gl2.TEXTURE_2D, gl2.TEXTURE_WRAP_T, gl2.CLAMP_TO_EDGE);
    const fb = gl2.createFramebuffer()!;
    gl2.bindFramebuffer(gl2.FRAMEBUFFER, fb);
    gl2.framebufferTexture2D(gl2.FRAMEBUFFER, gl2.COLOR_ATTACHMENT0, gl2.TEXTURE_2D, tex, 0);
    const ok = gl2.checkFramebufferStatus(gl2.FRAMEBUFFER) === gl2.FRAMEBUFFER_COMPLETE;
    gl2.bindFramebuffer(gl2.FRAMEBUFFER, null);
    return ok ? { tex, fb } : null;
  };

  let scale = SCALE_DRAWN;
  const sizeCanvas = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    scale = dayTex ? Math.min(dpr, Math.max(0.75, picW / Math.max(cssW, 1))) : SCALE_DRAWN * dpr;
    canvas.width = Math.round(cssW * scale);
    canvas.height = Math.round(cssH * scale);
  };
  let cssW = 1, cssH = 1;
  let lastScroll: number | null = null;
  const drops = new Float32Array(MAX_DROPS * 4);
  let dropN = 0;

  const step = (shiftY: number, withDrops: boolean) => {
    if (!simProg || !a || !b) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb);
    gl.viewport(0, 0, simW, simH);
    gl.useProgram(simProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.uniform1i(sST, 0);
    gl.uniform2f(sTX, 1 / simW, 1 / simH);
    gl.uniform2f(sSH, 0, shiftY);
    gl.uniform1f(sAS, cssW / cssH);
    gl.uniform4fv(sD, drops);
    gl.uniform1i(sDN, withDrops ? dropN : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    [a, b] = [b, a];
  };

  return {
    waves,
    setPicture(img, night = false) {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (night) nightTex = tex;
      else { dayTex = tex; aspect = img.height / img.width; picW = img.width; sizeCanvas(); }
    },
    resize(w, h) {
      cssW = w;
      cssH = h;
      sizeCanvas();
      if (waves) {
        simW = Math.max(16, Math.round(w * SIM_SCALE));
        simH = Math.max(16, Math.round(h * SIM_SCALE));
        a = makeTarget(simW, simH);
        b = makeTarget(simW, simH);
      }
      lastScroll = null;
    },
    drop(x, y, r, strength) {
      if (!waves || dropN >= MAX_DROPS) return;
      const i = dropN++ * 4;
      drops[i] = x / cssW;
      drops[i + 1] = 1 - y / cssH;
      drops[i + 2] = r / cssH;
      drops[i + 3] = strength;
    },
    draw(t, scroll, night, light) {
      const live = waves && !!a && !!b;
      if (live) {
        // the waves ride along with the pond when the page scrolls
        const shift = lastScroll === null ? 0 : -(scroll - lastScroll) / cssH;
        for (let s = 0; s < STEPS; s++) step(s === 0 ? shift : 0, s === 0);
      }
      lastScroll = scroll;
      dropN = 0;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      if (live) gl.bindTexture(gl.TEXTURE_2D, a!.tex);
      gl.uniform1i(uHT, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, dayTex);
      gl.uniform1i(uBG, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, nightTex);
      gl.uniform1i(uBGN, 2);
      gl.uniform1f(uTON, dayTex ? 1 : 0);
      gl.uniform1f(uTN, nightTex ? 1 : 0);
      gl.uniform1f(uIA, aspect);
      gl.uniform2f(uHX, 1 / Math.max(simW, 1), 1 / Math.max(simH, 1));
      gl.uniform1f(uHON, live ? 1 : 0);
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uSC, scale);
      gl.uniform1f(uT, t);
      gl.uniform1f(uS, scroll);
      gl.uniform1f(uN, night);
      gl.uniform3f(uL, light[0], light[1], light[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
