export class Tree {
  constructor(n) {
    this.b = Array(n + 1).fill(0);
  }
  add(i, d) {
    if (
      !Number.isInteger(i) ||
      i < 1 ||
      i >= this.b.length ||
      !Number.isSafeInteger(d) ||
      this.range(i, i) + d < 0
    )
      throw Error("Invalid update");
    for (; i < this.b.length; i += i & -i) this.b[i] += d;
  }
  sum(i) {
    if (!Number.isInteger(i) || i < 0 || i >= this.b.length)
      throw Error("Invalid index");
    let s = 0;
    for (; i; i -= i & -i) s += this.b[i];
    return s;
  }
  range(l, r) {
    if (l > r) throw Error("Invalid range");
    return this.sum(r) - this.sum(l - 1);
  }
  pick(w) {
    if (!(w >= 0 && w < this.sum(this.b.length - 1)))
      throw Error("Outside weights");
    let i = 0;
    for (let k = 2 ** Math.floor(Math.log2(this.b.length)); k; k >>= 1) {
      let j = i + k;
      if (j < this.b.length && this.b[j] <= w) {
        i = j;
        w -= this.b[j];
      }
    }
    return i + 1;
  }
}

// Eligibility is determined before weighting. Add one for exploration.
export function recommend(candidates, random = Math.random) {
  if (!candidates.length) return [];
  let tree = new Tree(candidates.length);
  candidates.forEach((c, i) => tree.add(i + 1, c.n + 1));
  let selected = tree.pick(random() * tree.sum(candidates.length)) - 1;
  return [candidates[selected], ...candidates.filter((_, i) => i !== selected)];
}
