/** Pezzi di geometria con cui sono costruiti i personaggi: tubi affusolati e palline, fusi in un'unica forma. */
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  type ColorRepresentation,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';

export const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

type Scale = [x: number, y: number, z: number];

interface BallOptions {
  at?: Vector3;
  scale?: Scale;
  segments?: number;
}

export function ball(
  radius: number,
  { at = vec(), scale = [1, 1, 1], segments = 28 }: BallOptions = {},
): BufferGeometry {
  const geometry = new SphereGeometry(radius, segments, Math.round(segments * 0.7));
  geometry.scale(...scale);
  geometry.translate(at.x, at.y, at.z);
  return geometry;
}

/** Tubo che passa per `points`. `radiusAt` riceve la posizione lungo il tubo, da 0 a 1. */
export function taperedTube(
  points: Vector3[],
  radiusAt: (position: number) => number,
  lengthSegments = 26,
  radialSegments = 10,
): BufferGeometry {
  const curve = new CatmullRomCurve3(points);
  const geometry = new TubeGeometry(curve, lengthSegments, 1, radialSegments, false);
  const positions = geometry.attributes.position;
  const center = vec();
  const vertex = vec();
  for (let ring = 0; ring <= lengthSegments; ring++) {
    const along = ring / lengthSegments;
    const radius = radiusAt(along);
    curve.getPointAt(along, center);
    for (let side = 0; side <= radialSegments; side++) {
      const index = ring * (radialSegments + 1) + side;
      vertex.fromBufferAttribute(positions, index).sub(center).multiplyScalar(radius).add(center);
      positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
    }
  }
  return geometry;
}

/** Dà a un pezzo un colore proprio, che vince su quello scelto in `mergeParts`. */
export function paint<T extends BufferGeometry>(part: T, color: ColorRepresentation): T {
  part.userData.color = new Color(color);
  return part;
}

/** Fonde i pezzi in una sola geometria colorata per vertice: una cellula costa un solo disegno. */
export function mergeParts(parts: BufferGeometry[], colorAt: (vertex: Vector3) => Color): BufferGeometry {
  const vertexCount = parts.reduce((sum, part) => sum + part.attributes.position.count, 0);
  const indexCount = parts.reduce((sum, part) => sum + part.index!.count, 0);
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const indices = new Uint32Array(indexCount);

  let firstVertex = 0;
  let firstIndex = 0;
  const vertex = vec();
  for (const part of parts) {
    const { position, normal } = part.attributes;
    positions.set(position.array, firstVertex * 3);
    normals.set(normal.array, firstVertex * 3);
    for (let i = 0; i < position.count; i++) {
      const color: Color = part.userData.color ?? colorAt(vertex.fromBufferAttribute(position, i));
      color.toArray(colors, (firstVertex + i) * 3);
    }
    for (let i = 0; i < part.index!.count; i++) indices[firstIndex + i] = part.index!.array[i] + firstVertex;
    firstVertex += position.count;
    firstIndex += part.index!.count;
    part.dispose();
  }

  const merged = new BufferGeometry();
  merged.setAttribute('position', new BufferAttribute(positions, 3));
  merged.setAttribute('normal', new BufferAttribute(normals, 3));
  merged.setAttribute('color', new BufferAttribute(colors, 3));
  merged.setIndex(new BufferAttribute(indices, 1));
  return merged;
}

/** Colore di ogni vertice, sfumato da `from` a `to`. `amountAt` dice quanto, da 0 a 1. */
export function gradient(
  from: ColorRepresentation,
  to: ColorRepresentation,
  amountAt: (vertex: Vector3) => number,
): (vertex: Vector3) => Color {
  const start = new Color(from);
  const end = new Color(to);
  const mixed = new Color();
  return (vertex) => mixed.copy(start).lerp(end, clamp01(amountAt(vertex)));
}

/** Tutti i vertici dello stesso colore. */
export function solid(color: ColorRepresentation): () => Color {
  const fixed = new Color(color);
  return () => fixed;
}

const cache = new Map<string, BufferGeometry>();

/** Riusa la geometria già costruita con la stessa chiave. */
export function cachedGeometry(key: string, build: () => BufferGeometry): BufferGeometry {
  const existing = cache.get(key);
  if (existing) return existing;
  const geometry = build();
  cache.set(key, geometry);
  return geometry;
}
