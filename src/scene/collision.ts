import * as THREE from 'three';

export interface ColliderBox2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  active?: boolean;
}

export class CollisionWorld {
  public colliders: ColliderBox2D[] = [];
  public readonly playerRadius = 0.34;

  public addBox(id: string, minX: number, maxX: number, minZ: number, maxZ: number): ColliderBox2D {
    const box: ColliderBox2D = {
      id,
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      active: true,
    };
    this.colliders.push(box);
    return box;
  }

  public addCentered(id: string, cx: number, cz: number, width: number, depth: number): ColliderBox2D {
    return this.addBox(id, cx - width / 2, cx + width / 2, cz - depth / 2, cz + depth / 2);
  }

  /**
   * Resolves 2D circle-vs-AABB collisions with smooth wall sliding.
   * Mutates `pos.x` and `pos.z` in place (zero allocations).
   */
  public resolvePosition(pos: THREE.Vector3): void {
    const r = this.playerRadius;
    // Two passes prevent corner wedging between adjacent boxes
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (b.active === false) continue;

        const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));

        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < r * r) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = r - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            // Center is inside box; push out along shortest axis
            const leftPen = pos.x - b.minX;
            const rightPen = b.maxX - pos.x;
            const topPen = pos.z - b.minZ;
            const bottomPen = b.maxZ - pos.z;
            const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
            if (minPen === leftPen) pos.x = b.minX - r;
            else if (minPen === rightPen) pos.x = b.maxX + r;
            else if (minPen === topPen) pos.z = b.minZ - r;
            else pos.z = b.maxZ + r;
          }
        }
      }
    }
  }
}
