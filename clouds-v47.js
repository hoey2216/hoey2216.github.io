/* v47 — 코드로 그리는 하늘 (v48: 행성 색과 빛을 차분하게 낮춤) (WebGL 한 장)
   이미지를 오려 붙인 구름 대신, 노이즈로 피어오르고 흘러가는 구름을 직접 그림.
   한 캔버스가 그릴 수 있는 것(모두 투명 배경 위에 그려서 다른 층과 겹칠 수 있음):
     sea     발아래 구름 바다. seaTop = 화면 위에서부터 구름 바다 윗면의 높이(0 위 · 1 아래).
             윗면이 화면 위에 있으면(음수) 화면 전체가 구름 속 → 구름층을 통과하는 순간
     wisp    중간 높이를 떠다니는 조각구름. rise 가 커질수록 아래로 흘러감(=내가 위로 오름)
     cirrus  높은 하늘의 가는 새털구름
     planet  [중심 x, 중심 y, 반지름](CSS px) 의 밝은 행성 표면 + 가장자리 빛 + 오로라 안개
   사용: const s = SkyGL(canvas, { scale: .5 }); s.set({ sea: 1, seaTop: .8 }); s.draw();
   WebGL 이 없으면 s.ok === false 이고 아무것도 그리지 않음. */
(() => {
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 uRes; uniform float uS, uTime, uRise, uMx;
uniform float uSea, uSeaTop, uWisp, uCirrus, uWhite;
uniform vec3 uTint, uShadow;
uniform vec4 uPlanet; uniform float uGlow, uAur;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
const mat2 M=mat2(1.6,1.2,-1.2,1.6);
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*noise(p);p=M*p;a*=.5;}return v;}
float fbm4(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=M*p;a*=.5;}return v;}
vec4 over(vec4 dst, vec3 c, float a){return vec4(c*a+dst.rgb*(1.-a), a+dst.a*(1.-a));}
void main(){
  vec2 fc=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);      // 위에서부터
  float H=uRes.y; float x=fc.x/H, y=fc.y/H, t=uTime;
  vec4 col=vec4(0.);

  /* 행성 */
  if(uPlanet.z>0.){
    vec2 c=uPlanet.xy*uS; float R=uPlanet.z*uS; vec2 d=fc-c; float dist=length(d);
    float aa=max(1.2,uS*1.6);                                          // v55: 경계를 화면 크기에 맞춰 부드럽게(계단 현상 방지)
    float edge=smoothstep(R+aa,R-aa,dist);
    if(edge>0.){
      vec2 l=d/R; float z=sqrt(max(0.,1.-dot(l,l)));
      vec2 sp=l*1.5/(z+.55)+vec2(t*.004,0.);                         // v49: 가장자리에서 무늬가 지나치게 촘촘해져 깨지던 문제
      float lod=smoothstep(.02,.4,z);                                   //      가장자리로 갈수록 결을 부드럽게
      float n=mix(.55,fbm(sp+fbm4(sp*1.7+t*.01)*1.2),.35+.65*lod);
      float n2=mix(.5,fbm(sp*2.6+n*1.5+5.3),lod);
      float rim=pow(1.-z,3.);
      vec3 base=mix(vec3(.24,.31,.40),vec3(.58,.65,.71),smoothstep(.3,.78,n));
      base=mix(base,vec3(.74,.8,.84),smoothstep(.6,.8,n2)*.3);        // 얇은 구름 결
      base+=vec3(.03,-.01,.03)*smoothstep(.62,.72,fbm4(sp*2.3+3.1));   // 옅은 분홍 결
      base+=vec3(-.02,.02,.02)*smoothstep(.6,.7,fbm4(sp*1.9-7.4));    // 옅은 청록 결
      base=mix(base,vec3(.72,.82,.86),rim*.55);
      base*=mix(1.,.55,smoothstep(.05,.6,l.y));                          // 아래로 갈수록 살짝 어둡게
      col=over(col,base,edge);
    }
    // 가장자리 빛과 청록 안개(더하기 빛: 알파 0)
    float s=max(0.,dist-R)/H;
    float g1=exp(-s*90.)*smoothstep(R-aa*1.5,R+aa,dist), g2=exp(-s*9.)*step(R,dist), g3=exp(-s*3.2)*step(R,dist);
    col.rgb+=uGlow*(vec3(.72,.86,.88)*g1*.45+vec3(.14,.42,.46)*g2*.24+vec3(.06,.16,.26)*g3*.18);
    // 오로라: 가장자리 위로 세로 결이 천천히 일렁임
    if(uAur>0. && dist>R){
      float ang=atan(d.x,-d.y);
      vec2 aq=vec2(ang*6.+t*.02,s*3.-t*.03);
      float smoke=fbm(aq+fbm4(aq*1.6+t*.02)*.9);                 // 연기처럼 번지는 안개
      float streak=noise(vec2(ang*26.+sin(t*.15+ang*3.)*.8,t*.04));
      float a=smoothstep(0.,.025,s)*exp(-s*5.)*smoothstep(.38,.8,smoke)*(.6+.4*streak);
      vec3 ac=mix(vec3(.3,.95,.82),vec3(.14,.5,.72),smoothstep(.03,.2,s));
      col.rgb+=uAur*ac*a*.26;
    }
  }

  /* 높은 하늘의 새털구름 */
  if(uCirrus>0.){
    vec2 q=vec2(x*.55-y*.28+t*.0025+uMx*.004, y*6.5-uRise*.7);
    float n=fbm(vec2(q.x*1.2,q.y)+fbm4(q*.6)*.8);
    float a=smoothstep(.55,.85,n)*smoothstep(.95,.2,y)*uCirrus*.55;
    col=over(col,uTint,a);
  }
  /* 떠다니는 조각구름 */
  if(uWisp>0.){
    vec2 q=vec2(x*1.1+t*.006+uMx*.012+3.7, y*2.4-uRise*1.4+1.9);
    vec2 w=q+vec2(fbm4(q*.9+t*.01),fbm4(q*.9+4.2))*.45;
    float n=fbm(w)*(.82+.28*smoothstep(.15,.75,y));          // 아래쪽일수록 구름이 조금 많게
    float n2=fbm(w+vec2(-.03,.05));                          // 빛이 오는 쪽(왼쪽 위)을 한 번 더 보고 그늘 계산
    float a=smoothstep(.45,.62,n)*uWisp;
    float lit=clamp(.66+(n-n2)*4.,0.,1.);
    vec3 c=mix(uShadow,vec3(1.),lit)*uTint;
    col=over(col,c,a);
  }
  /* 구름 바다 */
  if(uSea>0.){
    float top=uSeaTop-fbm4(vec2(x*1.7+t*.004,1.3))*.16-fbm4(vec2(x*4.5+t*.006,7.7))*.07-fbm4(vec2(x*11.+t*.008,2.2))*.025;
    float d=y-top;                                             // 윗면 아래로 들어간 깊이
    vec2 q=vec2(x*2.2+t*.006, d*3.2);
    vec2 wq=q+fbm4(q*.8+t*.006)*.35;
    float b=fbm(wq);
    float b2=fbm(wq+vec2(-.05,-.08));
    float a=smoothstep(-.015,.05,d+(b-.5)*.18)*uSea;
    float lit=clamp(1.-smoothstep(0.,.42,d)*.45+(b-b2)*4.,0.,1.);
    vec3 c=mix(uShadow,vec3(1.),lit)*uTint;
    c=mix(c,vec3(.93,.96,1.)*uTint,smoothstep(.25,.9,d)*.55);  // 깊은 곳은 옅은 안개처럼
    col=over(col,c,a);
  }
  if(uWhite>0.) col=over(col,vec3(.97,.985,1.),uWhite);
  gl_FragColor=col;
}`;
  const T0 = performance.now();
  window.SkyGL = (canvas, opt = {}) => {
    const scale = opt.scale || .5;
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: false });
    const P = { sea: 0, seaTop: 2, wisp: 0, cirrus: 0, white: 0, rise: 0, mx: 0, tint: [1, 1, 1], shadow: [.72, .79, .9], planet: [0, 0, 0, 0], glow: 0, aur: 0 };
    if (!gl) return { ok: false, set() {}, draw() {}, resize() {}, P };
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['uRes', 'uS', 'uTime', 'uRise', 'uMx', 'uSea', 'uSeaTop', 'uWisp', 'uCirrus', 'uWhite', 'uTint', 'uShadow', 'uPlanet', 'uGlow', 'uAur'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
    let s = scale;
    const resize = () => {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
      s = Math.min(opt.max || 2, scale * Math.min(2, devicePixelRatio || 1));
      canvas.width = Math.max(2, Math.round(w * s)); canvas.height = Math.max(2, Math.round(h * s));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    return {
      ok: true, P, resize,
      set(o) { Object.assign(P, o); },
      draw() {
        gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform1f(U.uS, s);
        gl.uniform1f(U.uTime, (performance.now() - T0) / 1000);
        gl.uniform1f(U.uRise, P.rise); gl.uniform1f(U.uMx, P.mx);
        gl.uniform1f(U.uSea, P.sea); gl.uniform1f(U.uSeaTop, P.seaTop); gl.uniform1f(U.uWisp, P.wisp); gl.uniform1f(U.uCirrus, P.cirrus); gl.uniform1f(U.uWhite, P.white);
        gl.uniform3fv(U.uTint, P.tint); gl.uniform3fv(U.uShadow, P.shadow);
        gl.uniform4fv(U.uPlanet, P.planet); gl.uniform1f(U.uGlow, P.glow); gl.uniform1f(U.uAur, P.aur);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  };
})();
