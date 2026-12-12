/**
 * A quiet mechanical tick, like a detent on a dial: a few milliseconds of filtered noise.
 * Browsers allow sound only after the visitor has interacted with the page, so until then it is
 * silent; it never starts an AudioContext on its own.
 */
let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null
let last = 0

export function tick(strength = 1) {
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
  if (ua && !ua.hasBeenActive) return
  const now = performance.now()
  if (now - last < 40) return
  last = now
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
    if (!noise) {
      noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.02), ctx.sampleRate)
      const d = noise.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.12))
    }
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 2600 + Math.random() * 500
    band.Q.value = 4
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.05 * strength, t + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03)
    src.connect(band).connect(g).connect(ctx.destination)
    src.start(t)
    src.stop(t + 0.04)
  } catch {
    /* no audio here: stay silent */
  }
}
