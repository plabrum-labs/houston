import { BufferAttribute, BufferGeometry, Vector2, Vector3 } from "three";
import { DOME, DOME_FALL, HALF_DEPTH, INSET, ROUNDING, TRIANGLE } from "./model";

const CORNERS = TRIANGLE.map(([x, y]) => new Vector2(x, y));
const INRADIUS = 0.3845;

const EDGE_STEPS = 28;
const CORNER_STEPS = 10;
const FACE_RINGS = 10;
const ROUND_RINGS = 10;

interface OutlinePoint {
  corner: Vector2;
  /** Which way the outline faces here. */
  outward: Vector2;
  /** How the point moves for each unit the outline shrinks. */
  inward: Vector2;
}

const normalOf = (from: Vector2, to: Vector2): Vector2 => new Vector2(to.y - from.y, from.x - to.x).normalize();

/** Walks once around the triangle. The points on an edge share its normal, and those at a corner fan between two. */
function traceOutline(): OutlinePoint[] {
  return CORNERS.flatMap((corner, i) => {
    const next = CORNERS[(i + 1) % 3];
    const before = normalOf(CORNERS[(i + 2) % 3], corner);
    const after = normalOf(corner, next);
    const afterNext = normalOf(next, CORNERS[(i + 2) % 3]);
    const miter = (a: Vector2, b: Vector2): Vector2 => a.clone().add(b).divideScalar(1 + a.dot(b));
    const here = miter(before, after);
    const there = miter(after, afterNext);
    const turn = before.angleTo(after);
    const fan = Array.from({ length: CORNER_STEPS + 1 }, (_, k) => ({
      corner,
      outward: before.clone().rotateAround(new Vector2(), (turn * k) / CORNER_STEPS),
      inward: here,
    }));
    const edge = Array.from({ length: EDGE_STEPS - 1 }, (_, k) => ({
      corner: corner.clone().lerp(next, (k + 1) / EDGE_STEPS),
      outward: after,
      inward: here.clone().lerp(there, (k + 1) / EDGE_STEPS),
    }));
    return [...fan, ...edge];
  });
}

interface Ring {
  /** Distance outside the logo's outline, negative inside it. */
  offset: number;
  z: number;
  /** 0 where the surface faces sideways, 1 where it faces the front. */
  tilt: number;
}

/** `form` runs from 0, the logo's flat triangle with sharp edges, to 1, the full rounded solid. */
function profile(form: number): Ring[] {
  const inset = INSET * form;
  const face = Array.from({ length: FACE_RINGS }, (_, k) => ({
    offset: -INRADIUS + ((INRADIUS - inset) * k) / FACE_RINGS,
    z: HALF_DEPTH + ROUNDING * form,
    tilt: 1,
  }));
  const round = Array.from({ length: ROUND_RINGS + 1 }, (_, k) => {
    const angle = (Math.PI / 2) * (1 - k / ROUND_RINGS);
    return {
      offset: ROUNDING * form * Math.cos(angle) - inset,
      z: HALF_DEPTH + ROUNDING * form * Math.sin(angle),
      tilt: Math.sin(angle),
    };
  });
  const front = [...face, ...round];
  const back = front.toReversed().map((ring) => ({ ...ring, z: -ring.z, tilt: -ring.tilt }));
  return [...front, ...back];
}

function place(rings: Ring[], outline: OutlinePoint[], form: number) {
  const points = rings.flatMap(({ offset, z, tilt }) =>
    outline.map(({ corner, outward, inward }) => {
      const direction = offset > 0 ? outward : inward;
      const x = corner.x + direction.x * offset;
      const y = corner.y + direction.y * offset;
      const dome = form * (DOME - DOME_FALL * (x * x + y * y)) * (z / (HALF_DEPTH + ROUNDING));
      const side = Math.sqrt(1 - tilt * tilt);
      const bend = 0.1 * form * Math.abs(tilt);
      const normal = new Vector3(outward.x * side + bend * x, outward.y * side + bend * y, tilt).normalize();
      return { position: [x, y, z + dome], normal: normal.toArray() };
    }),
  );
  return {
    positions: new Float32Array(points.flatMap(({ position }) => position)),
    normals: new Float32Array(points.flatMap(({ normal }) => normal)),
  };
}

function createBody(): BufferGeometry {
  const outline = traceOutline();
  const rings = profile(1);
  const { positions, normals } = place(rings, outline, 1);
  const flat = place(profile(0), outline, 0);

  const at = (ring: number, k: number): number => ring * outline.length + (k % outline.length);
  const faces = rings.slice(1).flatMap((_, ring) =>
    outline.flatMap((_, k) => [
      [at(ring, k), at(ring + 1, k), at(ring + 1, k + 1)],
      [at(ring, k), at(ring + 1, k + 1), at(ring, k + 1)],
    ]),
  );

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.morphAttributes.position = [new BufferAttribute(flat.positions, 3)];
  geometry.morphAttributes.normal = [new BufferAttribute(flat.normals, 3)];
  geometry.setIndex(faces.flat());
  return geometry;
}

/**
 * The logo's triangle as a solid with rounded edges and slightly domed faces, so highlights bend across them.
 * Its one morph target is the flat triangle in the logo.
 */
export const BODY = createBody();
