import { createOrgan, type Organ } from './anatomy';

import { createGlassRenderer } from './glassRenderer';

const vertexSource = `
attribute vec3 position, normal;
attribute float tone;
uniform float angle;
varying vec3 n, p, local;
varying float tint;
void main() {
  float c=cos(angle), s=sin(angle);
  mat3 rotation=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  p=tone>2. ? position : rotation*position;
  local=position;
  n=rotation*normal;
  tint=tone;
  gl_Position=vec4(p.xy*1.09,-p.z*.6,1.);
}`;

export function createStudio(canvas: HTMLCanvasElement) {
  const renderer = createGlassRenderer(canvas, vertexSource);
  if (!renderer) return null;
  const meshes = new Map<Organ, Awaited<ReturnType<typeof createOrgan>>>();
  let disposed = false;
  return {
    async select(name: Organ, pixels: number) {
      let mesh = meshes.get(name);
      if (!mesh) {
        mesh = await createOrgan(name);
        if (disposed) return;
        meshes.set(name, mesh);
      }
      renderer.resize(pixels, pixels);
      renderer.setMesh(mesh, { thyroid: 1, skin: 2, eye: 3, brain: 4, stomach: 0, ear: 0 }[name]);
    },
    draw: renderer.draw,
    dispose() {
      disposed = true;
      renderer.dispose();
    },
  };
}
