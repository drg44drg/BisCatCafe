// Einfache Wegsuche auf einem Raster (A*), damit niemand durch Tische läuft.
import * as THREE from './vendor/three.module.min.js';

export class Grid {
  constructor(x0, z0, x1, z1, cell = 0.5) {
    this.x0 = x0; this.z0 = z0; this.cell = cell;
    this.w = Math.ceil((x1 - x0) / cell); this.h = Math.ceil((z1 - z0) / cell);
    this.block = new Uint8Array(this.w * this.h);
  }
  ix(x) { return Math.floor((x - this.x0) / this.cell); }
  iz(z) { return Math.floor((z - this.z0) / this.cell); }
  cx(i) { return this.x0 + (i + 0.5) * this.cell; }
  cz(j) { return this.z0 + (j + 0.5) * this.cell; }
  inside(i, j) { return i >= 0 && j >= 0 && i < this.w && j < this.h; }
  blocked(i, j) { return !this.inside(i, j) || this.block[j * this.w + i] === 1; }
  blockRect(xa, za, xb, zb, pad = 0.3) {
    for (let j = this.iz(za - pad); j <= this.iz(zb + pad); j++)
      for (let i = this.ix(xa - pad); i <= this.ix(xb + pad); i++)
        if (this.inside(i, j)) this.block[j * this.w + i] = 1;
  }
  blockCircle(x, z, r) { this.blockRect(x - r, z - r, x + r, z + r, 0); }
  free(x, z) { return !this.blocked(this.ix(x), this.iz(z)); }

  nearestFree(x, z) {
    let i = this.ix(x), j = this.iz(z);
    if (!this.blocked(i, j)) return [i, j];
    for (let r = 1; r < 20; r++)
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        if (!this.blocked(i + di, j + dj)) return [i + di, j + dj];
      }
    return [i, j];
  }

  line(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.cell * 0.4));
    for (let k = 0; k <= n; k++) { const t = k / n; if (!this.free(ax + (bx - ax) * t, az + (bz - az) * t)) return false; }
    return true;
  }

  // Liefert Wegpunkte (Vector3). Endpunkt ist das genaue Ziel, falls frei.
  find(from, to) {
    if (this.line(from.x, from.z, to.x, to.z)) return [new THREE.Vector3(to.x, 0, to.z)];
    const [si, sj] = this.nearestFree(from.x, from.z);
    const [gi, gj] = this.nearestFree(to.x, to.z);
    const W = this.w, N = W * this.h;
    const g = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const open = [];
    const s = sj * W + si, goal = gj * W + gi;
    g[s] = 0; open.push([this.hdist(si, sj, gi, gj), s]);
    while (open.length) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
      const [, cur] = open.splice(bi, 1)[0];
      if (cur === goal) break;
      if (closed[cur]) continue; closed[cur] = 1;
      const ci = cur % W, cj = (cur / W) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (this.blocked(ni, nj)) continue;
        if (di && dj && (this.blocked(ci + di, cj) || this.blocked(ci, cj + dj))) continue;
        const n = nj * W + ni, cost = g[cur] + (di && dj ? 1.414 : 1);
        if (cost < g[n]) { g[n] = cost; came[n] = cur; open.push([cost + this.hdist(ni, nj, gi, gj), n]); }
      }
    }
    if (came[goal] === -1 && goal !== s) return [new THREE.Vector3(to.x, 0, to.z)];
    const cells = [];
    for (let c = goal; c !== -1; c = came[c]) cells.push(c);
    cells.reverse();
    let pts = cells.map(c => new THREE.Vector3(this.cx(c % W), 0, this.cz((c / W) | 0)));
    const end = this.free(to.x, to.z) ? new THREE.Vector3(to.x, 0, to.z) : pts[pts.length - 1];
    pts[pts.length - 1] = end;
    // Glätten
    const out = []; let a = new THREE.Vector3(from.x, 0, from.z);
    let k = 0;
    while (k < pts.length) {
      let far = k;
      for (let m = pts.length - 1; m > k; m--) if (this.line(a.x, a.z, pts[m].x, pts[m].z)) { far = m; break; }
      out.push(pts[far]); a = pts[far]; k = far + 1;
    }
    return out;
  }
  hdist(a, b, c, d) { return Math.hypot(a - c, b - d); }
}
