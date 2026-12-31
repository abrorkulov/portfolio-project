/**
 * A line of water: a row of springs, each pulled back to level and tied to its neighbours.
 * Push one and the push travels. Everything is in CSS pixels, positions in 0..1 along the line.
 */
export class Water {
  readonly n: number
  private h: Float32Array
  private v: Float32Array
  private time = 0

  constructor(n = 90) {
    this.n = n
    this.h = new Float32Array(n)
    this.v = new Float32Array(n)
  }

  push(at: number, force: number, reach = 3) {
    const mid = at * (this.n - 1)
    for (
      let i = Math.max(0, Math.floor(mid - reach * 2));
      i < Math.min(this.n, mid + reach * 2);
      i++
    ) {
      this.v[i] += force * Math.exp(-((i - mid) ** 2) / (reach * reach))
    }
  }

  step(dt: number) {
    this.time += dt
    // Fixed small steps keep the springs stable whatever the frame rate is.
    const rounds = Math.min(6, Math.max(1, Math.round(dt * 120)))
    const { h, v, n } = this
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < n; i++) {
        const left = h[i === 0 ? 0 : i - 1]
        const right = h[i === n - 1 ? n - 1 : i + 1]
        v[i] += (left + right - 2 * h[i]) * 0.22 - h[i] * 0.006
        v[i] *= 0.985
      }
      for (let i = 0; i < n; i++) h[i] = Math.max(-120, Math.min(120, h[i] + v[i]))
    }
  }

  /** Height of the line at point `i`, with a slow swell under the ripples. */
  at(i: number, swell = 5) {
    const x = i / (this.n - 1)
    return (
      this.h[i] +
      Math.sin(x * 7 + this.time * 1.1) * swell +
      Math.sin(x * 17 - this.time * 1.7) * swell * 0.4
    )
  }

  /** A polygon() covering everything below the line. */
  below(level: number, width: number, height: number, swell = 5) {
    let points = ''
    for (let i = 0; i < this.n; i++) {
      points += `${((i / (this.n - 1)) * width).toFixed(1)}px ${(level + this.at(i, swell)).toFixed(1)}px,`
    }
    return `polygon(${points}${width}px ${height}px,0px ${height}px)`
  }
}
