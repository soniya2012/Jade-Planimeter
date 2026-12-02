/**
 * Geometry & Polygon Math Utilities
 * Implements the shoelace area formula, segment intersection guards,
 * and collision distance calculations.
 */

export function pointsEqual(a, b) {
  return Boolean(a && b && a.col === b.col && a.row === b.row);
}

/**
 * Calculates exact enclosed area of a polygon using the Shoelace Formula:
 * A = 0.5 * |sum(x_i * y_{i+1} - x_{i+1} * y_i)|
 */
export function calculateShoelaceArea(vertices) {
  if (!vertices || vertices.length < 3) {
    return 0;
  }

  let sum = 0;
  for (let i = 0; i < vertices.length; i++) {
    const curr = vertices[i];
    const next = vertices[(i + 1) % vertices.length];
    sum += curr.col * next.row - next.col * curr.row;
  }

  const area = Math.abs(sum) * 0.5;
  return Math.round(area * 100) / 100;
}

function orientation(p, q, r) {
  const val =
    (q.row - p.row) * (r.col - q.col) - (q.col - p.col) * (r.row - q.row);
  if (Math.abs(val) < 1e-9) return 0; // Collinear
  return val > 0 ? 1 : 2; // Clockwise or Counterclockwise
}

function onSegment(p, q, r) {
  return (
    q.col <= Math.max(p.col, r.col) + 1e-9 &&
    q.col >= Math.min(p.col, r.col) - 1e-9 &&
    q.row <= Math.max(p.row, r.row) + 1e-9 &&
    q.row >= Math.min(p.row, r.row) - 1e-9
  );
}

/**
 * Checks whether closed segment AB intersects closed segment CD.
 */
export function segmentsIntersect(a, b, c, d) {
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);

  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(a, c, b)) return true;
  if (o2 === 0 && onSegment(a, d, b)) return true;
  if (o3 === 0 && onSegment(c, a, d)) return true;
  if (o4 === 0 && onSegment(c, b, d)) return true;

  return false;
}

/**
 * Checks whether adding a new segment from the last vertex to `nextPoint`
 * would intersect or overlap any non-adjacent existing edge.
 */
export function wouldSelfIntersect(vertices, nextPoint, isClosing = false) {
  if (vertices.length < 2) return false;

  const segStart = vertices[vertices.length - 1];
  const segEnd = nextPoint;

  // Reject zero-length segment
  if (pointsEqual(segStart, segEnd)) return true;

  const edgeCount = vertices.length - 1;
  for (let i = 0; i < edgeCount; i++) {
    const edgeA = vertices[i];
    const edgeB = vertices[i + 1];

    // Skip the immediately preceding edge sharing segStart
    if (i === edgeCount - 1) {
      // Still disallow doubling straight back along the last edge
      if (orientation(edgeA, edgeB, segEnd) === 0 && onSegment(edgeA, segEnd, edgeB)) {
        return true;
      }
      continue;
    }

    // When closing back to vertex[0], the first edge shares vertex[0]
    if (isClosing && i === 0) {
      if (orientation(edgeA, edgeB, segStart) === 0 && onSegment(edgeA, segStart, edgeB)) {
        return true;
      }
      continue;
    }

    if (segmentsIntersect(segStart, segEnd, edgeA, edgeB)) {
      return true;
    }
  }

  return false;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function distancePointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    return Math.hypot(px - ax, py - ay);
  }

  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}
