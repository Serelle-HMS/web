// Directional studio radiance in linear space. Soft boxes, the dark flag and a
// warm bounce card remain fixed while the glass turns in front of them.
const fragmentSource = `
precision highp float;
varying vec3 n,p,local;
varying float tint;
uniform sampler2D exitMap;
uniform vec2 resolution;
uniform float footX;
uniform bool captureExit;
uniform int specimen;
const vec3 viewRay=vec3(0.,0.,-1.);
const float glassIor=1.49;
const float glassRoughness=.16;

float panel(vec3 ray, vec3 centre, vec2 size) {
  centre=normalize(centre);
  vec3 right=normalize(cross(vec3(0.,1.,0.),centre));
  vec3 up=cross(centre,right);
  float facing=dot(ray,centre);
  vec2 uv=abs(vec2(dot(ray,right),dot(ray,up)))/max(.001,facing);
  vec2 edge=1.-smoothstep(size*(1.-2.5*glassRoughness),size*(1.+1.125*glassRoughness),uv);
  return edge.x*edge.y*step(.01,facing);
}
vec3 studioLight(vec3 ray) {
  float sky=smoothstep(-.72,.92,ray.y);
  vec3 light=mix(vec3(.013,.039,.023),vec3(.26,.35,.25),sky);
  light+=vec3(.37,.49,.30)*pow(max(0.,dot(ray,normalize(vec3(.42,-.24,-.90)))),4.);
  light+=vec3(4.6,4.8,4.3)*panel(ray,vec3(-.68,.9,.60),vec2(.59,.23));
  light+=vec3(2.1,2.45,2.24)*panel(ray,vec3(.97,.43,-.22),vec2(.12,.86));
  light+=vec3(1.64,1.55,.79)*panel(ray,vec3(-.22,-.76,-.64),vec2(.76,.20));
  light+=vec3(.56,.73,.45)*pow(max(0.,dot(ray,normalize(vec3(-.74,.48,-.88)))),7.);
  return light;
}
// Irregular follicles seen through the polished surface of the thyroid lobes.
vec2 follicles(vec2 uv) {
  vec2 tile=floor(uv), f=fract(uv);
  float first=3.,second=3.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 g=vec2(float(i),float(j)), cell=tile+g;
    vec2 seed=fract(sin(vec2(dot(cell,vec2(12.71,31.17)),dot(cell,vec2(27.19,15.23))))*4598.);
    vec2 delta=g+.22+.56*seed-f;
    float d=dot(delta,delta);
    second=min(second,max(first,d));
    first=min(first,d);
  }
  return vec2(1.-smoothstep(.015,.125,second-first),exp(-first*5.));
}
void main(){
  if(tint>2.){
    if(captureExit)discard;
    vec2 d=(p.xy-vec2(footX,-.79))/vec2(.41,.058);
    float falloff=exp(-dot(d,d)*1.6);
    float core=exp(-dot(d*vec2(2.3,1.8),d*vec2(2.3,1.8)));
    float opacity=.19*falloff+.26*core;
    gl_FragColor=vec4(mix(vec3(.43),vec3(.8),core)*opacity,opacity);
    return;
  }
  vec3 N=normalize(n);
  if(N.z<0.) N=-N;
  if(captureExit){
    gl_FragColor=vec4(.5-.5*N.xy,.5+.5*p.z,1.);
    return;
  }
  vec2 uv=gl_FragCoord.xy/resolution;
  vec4 back=texture2D(exitMap,uv);
  float chord=back.a>.5 ? clamp(p.z-(back.b*2.-1.),.025,1.55) : .06;
  vec3 inside=refract(viewRay,N,1./glassIor);
  // Use the displaced exit interface when the refracted ray still hits glass.
  vec2 travel=inside.xy*chord*.36*vec2(resolution.y/resolution.x,1.);
  vec4 displaced=texture2D(exitMap,clamp(uv+travel,0.,1.));
  vec2 xy=(displaced.a>.96 ? displaced.rg : back.rg)*2.-1.;
  vec3 backN=normalize(vec3(xy,-sqrt(max(.001,1.-dot(xy,xy)))));
  vec3 outRay=refract(inside,-backN,glassIor);
  float trapped=1.-step(.1,dot(outRay,outRay));
  outRay=normalize(mix(outRay,reflect(inside,-backN),trapped));
  float fresnel=.042+.958*pow(1.-max(N.z,0.),5.);
  vec3 reflected=studioLight(reflect(viewRay,N));
  vec3 absorption=mix(vec3(.88),vec3(.21),clamp(tint,0.,1.));
  vec3 transmission=exp(-absorption*chord);
  float wrap=clamp(.51+.49*dot(N,normalize(vec3(-.48,.71,.39))),0.,1.);
  vec3 scatter=vec3(.66,.64,.62)*(.18+.82*wrap*wrap);
  vec3 through=studioLight(outRay)*transmission+(1.-transmission)*scatter;
  float facing=dot(inside,backN);
  float caustic=exp(-abs(facing-.76)*19.)*smoothstep(.05,.55,chord);
  through+=vec3(.47,.57,.19)*(caustic*.33+trapped*.05);
  float edgeLight=pow(max(dot(N,normalize(vec3(.22,-.83,.35))),0.),5.);
  through+=vec3(.45,.53,.19)*edgeLight;
  // A broad transmitted key describes the volume between the narrow reflections.
  float key=max(0.,dot(N,normalize(vec3(-.53,.72,.44))));
  float grazing=pow(1.-N.z,2.);
  float density=clamp(tint,0.,1.);
  vec3 body=mix(vec3(.015,.066,.034),vec3(.17,.32,.13),density)*
            (.20+.80*wrap*wrap);
  vec3 light=mix(.39*through+body,reflected,fresnel);
  vec3 internal=reflect(inside,-backN);
  float internalRibbon=panel(internal,vec3(.48,-.81,-.25),vec2(.48,.14));
  light+=vec3(.78,.84,.43)*internalRibbon*transmission*(.2+.55*chord);
  light+=reflected*(.043+.085*wrap) + vec3(.25,.37,.20)*grazing;
  light+=vec3(.64,.72,.55)*pow(key,7.);
  light+=vec3(.42,.49,.19)*pow(edgeLight,1.6);
  float innerRim=exp(-abs(facing-.73)*28.)*smoothstep(.12,.58,chord);
  light+=vec3(.37,.48,.23)*innerRim*(.2+.8*wrap);
  if(specimen==1 && tint>.48 && tint<.62){
    vec2 cell=follicles((local.xy+.085*inside.xy+.06*local.z)*7.6);
    light=light*(.59+.47*cell.y)+vec3(.26,.35,.17)*cell.x*(.30+.70*wrap);
  }
  if(specimen==2){
    float fleck=fract(sin(dot(floor(local.xy*160.+inside.xy),vec2(25.4,73.1)))*1231.);
    light*=.24+.88*tint+.09*fleck;
    light+=vec3(.72,.66,.28)*pow(tint,5.)*wrap;
    if(abs(tint-.38)<.01){
      vec2 cut=vec2(local.x-.55*local.z,local.y)+inside.xy*.012;
      float fibres=sin(cut.y*99.+3.2*sin(cut.x*9.)+1.4*cos(cut.x*19.+cut.y*11.));
      vec2 section=follicles(cut*23.);
      light=light*(.79+.28*section.y)+vec3(.09,.13,.065)*section.x+
          vec3(.046,.073,.039)*smoothstep(.44,.92,fibres);
    }
  }
  if(specimen==3){
    if(tint<-.3)light=vec3(.012,.032,.020)+reflected*.022;
    else if(tint>1.1)light=mix(light,vec3(.30,.34,.16),.65);
    else if(tint>.9)light=mix(light,vec3(.66,.84,.71)*(.22+.78*wrap),.45);
    else if(tint<.615)light=mix(light,vec3(.20,.32,.12)*(.08+2.7*pow(max(.0,tint),1.45)),.80);
    if(tint<.9)light+=vec3(.78,.90,.82)*panel(reflect(viewRay,N),vec3(-.9,.68,.27),vec2(.37,.22))*.48;
  }
  if(specimen==4){
    float cavity=smoothstep(.20,.74,tint);
    light*=.20+.74*cavity;
    light+=vec3(.075,.14,.067)*cavity*wrap;
  }
  vec3 color=pow(1.-exp(-max(light,vec3(0.))*1.68),vec3(.48));
  color=pow(smoothstep(vec3(.08),vec3(.97),color),vec3(1.19,1.15,1.13));
  float smoke=dot(color,vec3(.2126,.7152,.0722));
  color=mix(vec3(.18,.17,.16),vec3(.99,.98,.97),smoke);
  float alpha=clamp(.78+.18*fresnel+.06*chord+.07*max(max(light.r,light.g),light.b),0.,1.);
  #ifdef RIBBON
  // Clear polished edge, more transmitted background through the broad faces.
  alpha=clamp(.24+.48*grazing+.18*wrap+.12*key,.24,.88);
  #endif
  gl_FragColor=vec4(color*alpha,alpha);
}`;

export interface GlassMesh {
  vertices: Float32Array;
  indices: Uint16Array;
  footX?: number;
}

/** The exit-surface and shading passes share buffers, lighting and optical properties. */
export function createGlassRenderer(
  canvas: HTMLCanvasElement,
  vertexSource: string,
  ribbon = false,
) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    depth: true,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const shaders = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((type, index) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(
      shader,
      [vertexSource, (ribbon ? '#define RIBBON\n' : '') + fragmentSource][index],
    );
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  shaders.forEach((shader) => gl.deleteShader(shader));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const vertex = gl.createBuffer(),
    index = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertex);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  for (const [name, size, offset] of [
    ['position', 3, 0],
    ['normal', 3, 12],
    ['tone', 1, 24],
  ] as const) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 28, offset);
  }
  const angleLocation = gl.getUniformLocation(program, 'angle');
  const captureExit = gl.getUniformLocation(program, 'captureExit');
  const resolution = gl.getUniformLocation(program, 'resolution');
  const footX = gl.getUniformLocation(program, 'footX');
  const specimen = gl.getUniformLocation(program, 'specimen');
  const exitBuffer = gl.createFramebuffer(),
    exitTexture = gl.createTexture(),
    depth = gl.createRenderbuffer();
  if (!exitBuffer || !exitTexture || !depth) {
    gl.deleteFramebuffer(exitBuffer);
    gl.deleteTexture(exitTexture);
    gl.deleteRenderbuffer(depth);
    gl.deleteBuffer(vertex);
    gl.deleteBuffer(index);
    gl.deleteProgram(program);
    return null;
  }
  gl.bindTexture(gl.TEXTURE_2D, exitTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, exitBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, exitTexture, 0);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  let allocatedWidth = 0,
    allocatedHeight = 0;
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  let count = 0;
  return {
    resize(width: number, height: number) {
      if (allocatedWidth !== width || allocatedHeight !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.bindFramebuffer(gl.FRAMEBUFFER, exitBuffer);
        gl.bindTexture(gl.TEXTURE_2D, exitTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
          throw new Error('Jade render target unavailable');
        allocatedWidth = width;
        allocatedHeight = height;
      }
      gl.uniform2f(resolution, width, height);
      gl.viewport(0, 0, width, height);
    },
    setMesh(mesh: GlassMesh, materialId: number) {
      gl.uniform1i(specimen, materialId);
      gl.uniform1f(footX, mesh.footX ?? 0);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
      count = mesh.indices.length;
    },
    draw(angle: number) {
      gl.uniform1f(angleLocation, angle);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, exitBuffer);
      gl.depthFunc(gl.GREATER);
      gl.clearDepth(0);
      gl.uniform1i(captureExit, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, exitTexture);
      gl.depthFunc(gl.LESS);
      gl.clearDepth(1);
      gl.uniform1i(captureExit, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteFramebuffer(exitBuffer);
      gl.deleteTexture(exitTexture);
      gl.deleteRenderbuffer(depth);
      gl.deleteBuffer(vertex);
      gl.deleteBuffer(index);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
