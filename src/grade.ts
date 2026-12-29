import * as T from "three";
// High presets extract just the brightest pixels and blur at quarter resolution.
const vertexShader = `varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
function pass(source: T.Texture, code: string) {
  return new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      source: { value: source },
      stepUV: { value: new T.Vector2() },
      blurred: { value: null },
      strength: { value: 0 },
    },
    vertexShader,
    fragmentShader: `varying vec2 st;uniform sampler2D source,blurred;uniform vec2 stepUV;uniform float strength;
 void main(){${code}}`,
  });
}
const kernel = `vec3 c=texture2D(source,st).rgb*.23;
 for(int i=1;i<=4;i++){float x=float(i);vec2 d=stepUV*x;
 c+=(texture2D(source,st-d).rgb+texture2D(source,st+d).rgb)*(.21-.045*x);}
 gl_FragColor=vec4(c,1.);`;
export class Grade {
  frame = new T.WebGLRenderTarget(1, 1, { samples: 2 });
  a = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  b = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  camera = new T.Camera();
  extract = pass(
    this.frame.texture,
    `
 vec3 c=texture2D(source,st).rgb;
 float bright=max(max(c.r,c.g),c.b);
 gl_FragColor=vec4(c*smoothstep(.56,.96,bright),1.);
 `,
  );
  horizontal = pass(this.a.texture, kernel);
  vertical = pass(this.b.texture, kernel);
  composite = pass(
    this.frame.texture,
    `
 vec3 col=texture2D(source,st).rgb;
 vec3 aura=texture2D(blurred,st).rgb;
 vec2 dist=st-.5;
 col=col*(1.08-.62*dot(dist,dist))+aura*strength;
 col=pow(max(col,vec3(0.)),vec3(1.06,1.045,1.035));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 `,
  );
  quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.extract);
  constructor() {
    this.quad.frustumCulled = false;
    this.composite.uniforms.blurred.value = this.a.texture;
  }
  release() {
    this.frame.dispose();
    this.a.dispose();
    this.b.dispose();
  }
  render(
    gl: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.Camera,
    quality: number,
  ) {
    const { width: w, height: h } = gl.domElement;
    this.frame.setSize(w, h);
    const sw = Math.ceil(w / 4),
      sh = Math.ceil(h / 4);
    this.a.setSize(sw, sh);
    this.b.setSize(sw, sh);
    this.horizontal.uniforms.stepUV.value.set(1 / sw, 0);
    this.vertical.uniforms.stepUV.value.set(0, 1 / sh);
    this.composite.uniforms.strength.value = quality === 3 ? 0.57 : 0.36;
    gl.setRenderTarget(this.frame);
    gl.render(scene, camera);
    gl.info.autoReset = false;
    const run = (mat: T.ShaderMaterial, target: T.WebGLRenderTarget | null) => {
      this.quad.material = mat;
      gl.setRenderTarget(target);
      gl.render(this.quad, this.camera);
    };
    run(this.extract, this.a);
    run(this.horizontal, this.b);
    run(this.vertical, this.a);
    run(this.composite, null);
    gl.info.autoReset = true;
  }
}
