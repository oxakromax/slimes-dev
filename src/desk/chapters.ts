/** Where the reader is, in chapters: 3.25 is a quarter of the way from the fourth chapter to the fifth. */
export class Chapters {
  readonly ids: string[];
  /** The middle of each section. One with an entry open has a stretch instead of a point: reading it is still the same chapter. */
  private stops: { from: number; to: number }[] = [];
  /** A place, from the top of its section, that also counts as the middle: opening an entry must not take the reader out of the chapter. */
  private held?: { i: number; y: number };
  /** Height of the picture. Unlike innerHeight, it stays the same when a phone hides its address bar. */
  height = 1;

  constructor(public els: HTMLElement[]) {
    this.ids = els.map((e) => e.dataset.act!);
  }
  measure(height: number) {
    this.height = height;
    this.stops = this.els.map((e, i) => {
      const r = e.getBoundingClientRect(), half = (r.height - (parseFloat(e.style.getPropertyValue("--grown")) || 0)) / 2;
      const from = r.top + scrollY + half, to = r.bottom + scrollY - half, y = this.held?.i === i ? r.top + scrollY + this.held.y : from;
      return { from: Math.min(from, y), to: Math.max(to, y) };
    });
  }
  /** What is in the middle of the screen now belongs to chapter `i`. Without `i`, forget it. */
  hold(i?: number) {
    this.held = i === undefined ? i : { i, y: this.height / 2 - this.els[i].getBoundingClientRect().top };
    this.measure(this.height);
  }
  /** Where the page has to be scrolled for `at()` to give this. */
  scrollFor(at: number) {
    const { stops: s } = this, i = Math.floor(at), y = at > i ? s[i].to + (s[i + 1].from - s[i].to) * (at - i) : s[i].from;
    return y - this.height / 2;
  }
  at() {
    const { stops: s } = this, y = scrollY + this.height / 2;
    for (let i = 0; i < s.length; i++) {
      if (y < s[i].from) return i ? i - 1 + (y - s[i - 1].to) / (s[i].from - s[i - 1].to) : 0;
      if (y <= s[i].to) return i;
    }
    return s.length - 1;
  }
}
