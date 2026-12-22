export class StreamPipe {
  private buf = ''
  private raf = 0

  constructor(private readonly emit: (text: string) => void) {}

  push(text: string): void {
    this.buf += text
    if (this.raf) return
    const schedule = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (cb: FrameRequestCallback) => setTimeout(() => cb(0), 16) as unknown as number
    this.raf = schedule(() => {
      this.raf = 0
      const out = this.buf
      this.buf = ''
      if (out) this.emit(out)
    })
  }

  flush(): void {
    if (this.raf) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.raf)
      else clearTimeout(this.raf)
    }
    this.raf = 0
    if (this.buf) {
      const out = this.buf
      this.buf = ''
      this.emit(out)
    }
  }
}
