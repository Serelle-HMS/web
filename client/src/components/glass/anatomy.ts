/** Parametric display sculptures. Coordinates are in a common, front-facing studio space. */
type Point = [number, number, number];
type Surface = (u: number, v: number) => Point;
type Transform = (point: Point) => Point;
type Section = [number, number, number, number]; // centre x/y/z, radius
const tau = Math.PI * 2;
const { sin, cos, abs, hypot } = Math;
const identity: Transform = (p) => p;

function spline(a: number, b: number, c: number, d: number, t: number) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - 3 * c + d - a)));
}

function along(points: Section[], t: number): Section {
  const f = Math.min(points.length - 1.00001, Math.max(0, t) * (points.length - 1));
  const i = Math.floor(f);
  return points[i].map((b, j) =>
    spline(
      points[Math.max(0, i - 1)][j],
      b,
      points[i + 1][j],
      points[Math.min(i + 2, points.length - 1)][j],
      f - i,
    ),
  ) as Section;
}

class Sculpture {
  data: number[] = [];
  indices: number[] = [];

  surface(
    fn: Surface,
    tone: number | ((u: number, v: number) => number),
    columns = 48,
    rows = 32,
    transform = identity,
  ) {
    const start = this.data.length / 7;
    // Sample each vertex once. Neighbours on the closed ring supply smooth normals.
    const rings = Array.from({ length: rows + 1 }, (_, j) =>
      Array.from({ length: columns }, (_, i) =>
        transform(fn(i / columns, Math.min(0.99999, Math.max(0.00001, j / rows)))),
      ),
    );
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        const k = i % columns;
        const p = rings[j][k],
          l = rings[j][(k + columns - 1) % columns],
          r = rings[j][(k + 1) % columns];
        const b = rings[Math.max(0, j - 1)][k],
          a = rings[Math.min(rows, j + 1)][k];
        const dx = r[0] - l[0],
          dy = r[1] - l[1],
          dz = r[2] - l[2];
        const ex = a[0] - b[0],
          ey = a[1] - b[1],
          ez = a[2] - b[2];
        const nx = dy * ez - dz * ey,
          ny = dz * ex - dx * ez,
          nz = dx * ey - dy * ex,
          len = hypot(nx, ny, nz) || 1;
        this.data.push(
          ...p,
          nx / len,
          ny / len,
          nz / len,
          typeof tone === 'number' ? tone : tone(k / columns, j / rows),
        );
        if (i && j) {
          const end = start + j * (columns + 1) + i;
          this.indices.push(
            end - columns - 2,
            end - columns - 1,
            end,
            end - columns - 2,
            end,
            end - 1,
          );
        }
      }
    }
  }

  ellipsoid(center: Point, radii: Point, tone: number, transform = identity, segments = 40) {
    this.surface(
      (u, v) => {
        const lat = (v - 0.5) * Math.PI,
          lon = u * tau;
        return [
          center[0] + radii[0] * cos(lat) * cos(lon),
          center[1] + radii[1] * sin(lat),
          center[2] + radii[2] * cos(lat) * sin(lon),
        ];
      },
      tone,
      segments,
      Math.ceil(segments * 0.65),
      transform,
    );
  }

  tube(points: Section[], depth: number, tone: number, transform = identity) {
    this.surface(
      (u, v) => {
        const [x, y, z, r] = along(points, v),
          before = along(points, v - 0.001),
          after = along(points, v + 0.001);
        const dx = after[0] - before[0],
          dy = after[1] - before[1],
          len = hypot(dx, dy) || 1;
        return [
          x - (dy / len) * r * cos(u * tau),
          y + (dx / len) * r * cos(u * tau),
          z + r * depth * sin(u * tau),
        ];
      },
      tone,
      32,
      Math.max(24, points.length * 6),
      transform,
    );
  }
}

function stomach(s: Sculpture) {
  // Both lips turn back into the lumen, so the cut ends retain a glass wall.
  const walls: Section[] = [
    [-0.29, 0.84, -0.06, 0.84],
    [-0.28, 0.69, -0.06, 0.68],
    [-0.24, 0.53, 0.04, 0.5],
    [-0.14, 0.38, 0.28, 0.57],
    [-0.09, 0.2, 0.54, 0.51],
    [-0.11, 0.01, 0.68, 0.29],
    [-0.2, -0.13, 0.73, -0.02],
    [-0.35, -0.2, 0.64, -0.34],
    [-0.52, -0.18, 0.4, -0.56],
    [-0.67, -0.2, 0.09, -0.65],
    [-0.78, -0.32, -0.25, -0.6],
    [-0.81, -0.48, -0.53, -0.45],
    [-0.81, -0.69, -0.6, -0.68],
  ];
  const wall = (u: number, v: number, scale: number): Point => {
    const [ax, ay, bx, by] = along(walls, v),
      c = cos(tau * u) * scale * 0.5;
    return [
      (ax + bx) * 0.5 + (bx - ax) * c,
      (ay + by) * 0.5 + (by - ay) * c,
      0.41 * hypot(bx - ax, by - ay) * sin(tau * u) * scale + 0.17 * ay,
    ];
  };
  s.surface((u, v) => wall(u, v, 1), 0.59, 64, 72);
  for (const end of [0, 1]) {
    const inward = end ? -1 : 1;
    s.surface((u, v) => wall(u, end + inward * v * 0.09, 0.78), 0.38, 40, 10);
    s.surface((u, v) => wall(u, end, 0.78 + 0.22 * v), 0.82, 40, 3);
  }
}

function thyroid(s: Sculpture) {
  // Cartilage rings follow the lumen of a single continuous tracheal mesh.
  s.surface(
    (u, v) => {
      const y = -0.76 + 1.54 * v,
        head = Math.exp(-((y - 0.6) ** 2) / 0.013);
      const collar = 0.5 + 0.5 * cos((y + 0.75) * 37);
      const r =
        0.137 + 0.053 * head + 0.026 * collar ** 3 * Math.min(1, Math.max(0, (0.5 - y) * 12));
      return [r * cos(tau * u), y, -0.18 + r * 0.9 * sin(tau * u)];
    },
    0.63,
    48,
    108,
  );
  // Cross-sections of the two lobes merge through a narrow anterior isthmus.
  const lobe: Section[] = [
    [0, 0.065, -0.17, 0.128],
    [0.13, 0.085, -0.165, 0.13],
    [0.23, 0.21, -0.28, 0.18],
    [0.32, 0.45, -0.42, 0.21],
    [0.42, 0.61, -0.46, 0.23],
    [0.49, 0.62, -0.43, 0.22],
    [0.57, 0.5, -0.34, 0.19],
    [0.625, 0.31, -0.19, 0.13],
    [0.648, 0.15, -0.045, 0.058],
    [0.65, 0.065, 0.065, 0.002],
  ];
  s.surface(
    (u, v) => {
      const [x, top, bottom, depth] = along(lobe, abs(2 * v - 1)),
        a = tau * u;
      return [
        Math.sign(v - 0.5) * x,
        (top + bottom) * 0.5 + (top - bottom) * 0.5 * cos(a),
        0.075 + depth * sin(a) * (1 + 0.046 * sin(a * 7 + cos(v * 29)) * cos(v * 41)),
      ];
    },
    (u, v) => 0.56 + 0.045 * cos(u * tau * 7 + Math.sin(v * 32)) * cos(v * 34),
    64,
    112,
  );
}

function skin(s: Sculpture) {
  const view: Transform = ([x, y, z]) => [
    0.86 * x - 0.51 * z,
    0.985 * y - 0.17 * (0.51 * x + 0.86 * z),
    0.17 * y + 0.985 * (0.51 * x + 0.86 * z),
  ];
  // Wavy tissue interfaces meet exactly along both visible cut faces.
  const junction = (layer: number, x: number, z: number) => {
    const wave = sin(5.6 * x - 2.8 * z) + 0.36 * cos(10 * x + 3 * z);
    return (
      [-0.6, -0.34, -0.25, 0.247, 0.304, 0.42][layer] +
      [0, 0.105, 0.096, 0.06, 0.046, 0.052][layer] * wave
    );
  };
  const edge = (u: number): [number, number] => {
    const x = cos(tau * u),
      z = sin(tau * u),
      r = (x ** 16 + z ** 16) ** (-1 / 16);
    return [0.64 * x * r, 0.405 * z * r];
  };
  const tones = [0.18, 0.82, 0.38, 0.86, 0.61];
  tones.forEach((tone, layer) => {
    s.surface(
      (u, v) => {
        const [x, z] = edge(u),
          lo = junction(layer, x, z),
          hi = junction(layer + 1, x, z);
        const bevel = 1 - 0.008 * (1 - sin(Math.PI * v)) ** 4;
        return [x * bevel, lo + (hi - lo) * v, z * bevel];
      },
      tone,
      112,
      10,
      view,
    );
  });
  s.surface(
    (u, v) => {
      const [ex, ez] = edge(u),
        x = ex * v * 0.993,
        z = ez * v * 0.993;
      return [x, junction(5, x, z), z];
    },
    0.77,
    112,
    18,
    view,
  );
  // Hypodermal lobules follow the undulating border on the cutaway.
  for (let i = 0; i < 8; i++) {
    const x = -0.53 + i * 0.15,
      r = 0.094 + 0.009 * cos(i * 2.4);
    s.ellipsoid(
      [x, -0.455 + 0.056 * sin(x * 5), 0.395],
      [r, r * (1.19 + 0.18 * sin(i * 2)), 0.082],
      0.53 + 0.07 * sin(i * 3),
      view,
      22,
    );
  }
  for (let i = 0; i < 5; i++) {
    const z = -0.29 + i * 0.138;
    s.ellipsoid([0.632, -0.46 + 0.023 * cos(i), z], [0.077, 0.121, 0.086], 0.56, view, 22);
  }
  // Transparent papillary layer with small papillae exposed along the dermis.
  for (let i = 0; i < 12; i++) {
    const x = -0.55 + i * 0.1 + 0.013 * sin(i * 2.3),
      y = junction(3, x, 0.402) - 0.048 + 0.016 * sin(i);
    s.ellipsoid([x, y, 0.396], [0.055, 0.068 + 0.018 * sin(2 * i), 0.032], 0.57, view, 14);
  }
  // Two follicles with a bulb, root sheath and continuous tapering shaft.
  for (const [x, z, h] of [
    [0.025, 0.45, 0.47],
    [0.3, 0.045, 0.33],
  ]) {
    const shaft: Section[] = [
      [x - 0.065, -0.22, z, 0.007],
      [x - 0.072, -0.17, z, 0.085],
      [x - 0.062, -0.06, z, 0.103],
      [x - 0.035, 0.12, z, 0.064],
      [x, 0.36, z, 0.036],
      [x + 0.05, 0.49 + h * 0.32, z, 0.023],
      [x + 0.14, 0.49 + h * 0.75, z, 0.012],
      [x + 0.25, 0.46 + h, z, 0.001],
    ];
    s.tube(shaft, 0.94, 0.43, view);
  }
}

function eye(s: Sculpture) {
  const view: Transform = ([x, y, z]) => [
    -0.16 + 0.79 * x - 0.614 * z,
    y + 0.01,
    0.614 * x + 0.79 * z,
  ];
  s.tube(
    [
      [0.36, -0.14, -0.19, 0.153],
      [0.49, -0.16, -0.22, 0.12],
      [0.61, -0.21, -0.24, 0.084],
      [0.72, -0.3, -0.27, 0.052],
      [0.82, -0.33, -0.29, 0.018],
    ],
    0.88,
    0.47,
  );
  s.ellipsoid([0, 0, 0], [0.65, 0.635, 0.65], 0.96, view, 80);
  // Fine branching scleral vessels wrap around the globe, under the corneal edge.
  const limbus = 0.406;
  for (let i = 0; i < 8; i++) {
    const meridian = (i * tau) / 8 + 0.12 * sin(i);
    for (const branch of [0, 1]) {
      s.surface(
        (u, v) => {
          const t = branch ? 0.44 + 0.56 * v : v;
          const polar = 0.72 + t * 1.15,
            a =
              meridian +
              0.08 * sin(t * 9 + i) +
              0.035 * sin(19 * t + i) +
              branch * v * 0.29 +
              0.008 * cos(tau * u) * (0.4 + t);
          const r = 0.652 + 0.002 * sin(tau * u);
          return [r * sin(polar) * cos(a), 0.978 * r * sin(polar) * sin(a), r * cos(polar)];
        },
        1.25,
        6,
        22,
        view,
      );
    }
  }
  const pupil = 0.117;
  const cornealDome = (r: number) =>
    Math.sqrt(0.65 ** 2 - r * r) + 0.009 + 0.047 * (1 - (r / limbus) ** 2) ** 2;
  // Radial stromal fibres are sculpted in relief and pigmented independently.
  s.surface(
    (u, v) => {
      const a = tau * u,
        r = pupil + (limbus - pupil) * v;
      const fibre = sin(51 * a + 1.8 * sin(17 * a) + 3 * v) * sin(Math.PI * v);
      return [r * cos(a), r * sin(a), cornealDome(r) + 0.002 * fibre];
    },
    (u, v) => {
      const a = tau * u,
        fibre = sin(51 * a + 1.8 * sin(17 * a) + 3 * v);
      return (
        0.35 + 0.19 * fibre + 0.08 * sin(29 * a - v * 10) + 0.13 * sin(Math.PI * v) - 0.16 * v ** 6
      );
    },
    200,
    20,
    view,
  );
  s.surface(
    (u, v) => {
      const r = pupil * v;
      return [r * cos(tau * u), r * sin(tau * u), cornealDome(r)];
    },
    -0.6,
    48,
    10,
    view,
  );
}

function brain(s: Sculpture) {
  s.tube(
    [
      [0.07, -0.24, -0.09, 0.165],
      [0.14, -0.39, -0.1, 0.17],
      [0.19, -0.53, -0.08, 0.12],
      [0.27, -0.76, -0.07, 0.076],
    ],
    0.9,
    0.56,
  );
  s.surface(
    (u, v) => {
      const a = u * tau,
        t = (v - 0.5) * Math.PI;
      const x = cos(t) * cos(a),
        y = sin(t),
        z = cos(t) * sin(a);
      const folium = 1 + 0.045 * cos(v * 19 * Math.PI + 1.7 * x + 0.7 * z);
      return [0.39 + 0.298 * x * folium, -0.36 + 0.23 * y - 0.036 * x, -0.01 + 0.285 * z * folium];
    },
    0.6,
    68,
    76,
  );

  // Raised gyral banks wrap around the lateral mantle, with a separate sweep
  // for the temporal lobe below the Sylvian fissure.
  const gyri = [
    [
      [-0.77, 0.12],
      [-0.65, 0.24],
      [-0.58, 0.21],
      [-0.57, 0.06],
      [-0.66, -0.015],
    ],
    [
      [-0.62, 0.43],
      [-0.48, 0.49],
      [-0.38, 0.4],
      [-0.43, 0.27],
      [-0.36, 0.18],
      [-0.27, 0.17],
    ],
    [
      [-0.36, 0.59],
      [-0.23, 0.56],
      [-0.16, 0.44],
      [-0.24, 0.34],
      [-0.18, 0.24],
    ],
    [
      [-0.09, 0.65],
      [0.01, 0.57],
      [-0.04, 0.43],
      [0.045, 0.34],
      [0.018, 0.24],
    ],
    [
      [0.18, 0.64],
      [0.24, 0.52],
      [0.18, 0.4],
      [0.25, 0.32],
      [0.35, 0.34],
    ],
    [
      [0.4, 0.57],
      [0.48, 0.48],
      [0.43, 0.38],
      [0.51, 0.3],
      [0.61, 0.32],
    ],
    [
      [0.61, 0.45],
      [0.69, 0.33],
      [0.67, 0.2],
      [0.75, 0.13],
    ],
    [
      [-0.68, -0.115],
      [-0.52, 0.005],
      [-0.34, 0.036],
      [-0.15, 0.022],
      [0.06, 0.12],
      [0.25, 0.17],
      [0.43, 0.13],
      [0.61, 0.17],
    ],
    [
      [-0.52, -0.23],
      [-0.43, -0.11],
      [-0.29, -0.15],
      [-0.22, -0.23],
      [-0.08, -0.16],
      [0.04, -0.08],
      [0.18, -0.09],
    ],
    [
      [0.24, -0.17],
      [0.32, -0.068],
      [0.46, -0.105],
      [0.58, 0.004],
      [0.7, -0.012],
    ],
  ];
  const samples = gyri.flatMap((path) => {
    const pts = path.map(([x, y]): Section => [x, y, 0, 0]);
    return Array.from({ length: path.length * 5 }, (_, i) => along(pts, i / (path.length * 5 - 1)));
  });
  const columns = 112,
    rows = 74;
  const pigment = new Float32Array(columns * (rows + 1));
  const offset = (u: number, v: number) => Math.round(v * rows) * columns + Math.round(u * columns);
  s.surface(
    (u, v) => {
      const a = tau * u,
        t = (v - 0.5) * Math.PI;
      const nx = cos(t) * cos(a),
        ny = sin(t),
        nz = cos(t) * sin(a);
      const x = 0.74 * nx,
        y = 0.16 + 0.455 * ny - 0.024 * nx + 0.026 * cos(nx * 5);
      let d2 = 1;
      for (const [px, py] of samples) d2 = Math.min(d2, (x - px) ** 2 + (y - py) ** 2);
      const bank = Math.exp(-d2 / 0.0082),
        edge = 0.32 + 0.68 * Math.min(1, abs(nz) * 1.25);
      const relief = 0.125 * bank;
      pigment[offset(u, v)] = 0.2 + 0.55 * bank;
      return [x + nx * relief * edge, y + ny * relief * edge, 0.438 * nz + nz * relief];
    },
    (u, v) => pigment[offset(u, v)],
    columns,
    rows,
  );
}

const models = { stomach, thyroid, skin, eye, brain };
export type Organ = keyof typeof models | 'ear';

// The supplied ENT sculpture is packed in the studio's interleaved vertex format.
async function loadEar() {
  const response = await fetch(new URL('./ear.mesh', import.meta.url));
  if (!response.ok) throw new Error('Cannot load ENT sculpture');
  const buffer = await response.arrayBuffer();
  const vertexCount = new DataView(buffer).getUint32(0, true);
  const vertices = new Float32Array(buffer, 8, vertexCount * 7);
  return {
    vertices,
    indices: new Uint16Array(buffer, 8 + vertices.byteLength),
    footX: new DataView(buffer).getFloat32(4, true),
  };
}
export function createOrgan(name: Organ) {
  if (name === 'ear') return loadEar();
  const sculpture = new Sculpture();
  models[name](sculpture);
  // Frame each sculpture on the same tabletop and fit slender and wide pieces
  // optically. The geometry and its fallback share this camera framing.
  let left = Infinity,
    right = -Infinity,
    bottom = Infinity,
    top = -Infinity;
  for (let i = 0; i < sculpture.data.length; i += 7) {
    // Look slightly down across the cut rims and the crown of each organ.
    for (const offset of [1, 4]) {
      const y = sculpture.data[i + offset],
        z = sculpture.data[i + offset + 1];
      sculpture.data[i + offset] = 0.9962 * y - 0.0872 * z;
      sculpture.data[i + offset + 1] = 0.0872 * y + 0.9962 * z;
    }
    left = Math.min(left, sculpture.data[i]);
    right = Math.max(right, sculpture.data[i]);
    bottom = Math.min(bottom, sculpture.data[i + 1]);
    top = Math.max(top, sculpture.data[i + 1]);
  }
  const scale = Math.min(1.64 / (right - left), 1.57 / (top - bottom));
  let footSum = 0,
    footSamples = 0;
  for (let i = 0; i < sculpture.data.length; i += 7) {
    sculpture.data[i] = (sculpture.data[i] - (left + right) * 0.5) * scale;
    sculpture.data[i + 1] = (sculpture.data[i + 1] - bottom) * scale - 0.765;
    sculpture.data[i + 2] *= scale;
    if (sculpture.data[i + 1] < -0.735) {
      footSum += sculpture.data[i];
      footSamples++;
    }
  }
  const base = sculpture.data.length / 7;
  for (const [x, y] of [
    [-0.76, -0.91],
    [0.76, -0.91],
    [0.76, -0.67],
    [-0.76, -0.67],
  ]) {
    sculpture.data.push(x, y, -0.98, 0, 0, 1, 3);
  }
  sculpture.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  return {
    footX: footSum / Math.max(1, footSamples),
    vertices: new Float32Array(sculpture.data),
    indices: new Uint16Array(sculpture.indices),
  };
}
