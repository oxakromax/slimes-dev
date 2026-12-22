/** Where the reader is, in chapters: 3.25 is a quarter of the way from the fourth chapter to the fifth. */
export class Chapters {
  readonly ids: string[];
  private centres: number[] = [];
  /** Height of the picture. Unlike innerHeight, it stays the same when a phone hides its address bar. */
  height = 1;

  constructor(public els: HTMLElement[]) {
    this.ids = els.map((e) => e.dataset.act!);
  }
  measure(height: number) {
    this.height = height;
    this.centres = this.els.map((e) => { const r = e.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
  }
  /** Where the page has to be scrolled for `at()` to give this. */
  scrollFor(at: number) {
    const { centres: c } = this, i = Math.min(c.length - 2, Math.floor(at));
    return c[i] + (c[i + 1] - c[i]) * (at - i) - this.height / 2;
  }
  at() {
    const { centres: c } = this, y = scrollY + this.height / 2;
    if (y <= c[0]) return 0;
    for (let i = 1; i < c.length; i++) if (y < c[i]) return i - 1 + (y - c[i - 1]) / (c[i] - c[i - 1]);
    return c.length - 1;
  }
}
