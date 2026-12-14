// DotField - EXPERIMENT. Wave lines of evenly spaced dots that the cursor uncovers, outside the video.
// To remove: set SHOW_DOTS to false in Home.jsx (or delete this file and its two lines there).
import { useEffect, useRef } from 'react'

const GAP_X = 14      // space between dots along a line
const GAP_Y = 18      // space between lines
const SIZE = 1        // dot radius
const OPACITY = 0.5   // strongest a dot gets
const REACH = 100     // how far above and below the cursor the lines appear
const STRETCH = 2.2   // how much further they run sideways
const WAVE = 16       // height of the wave
const LENGTH = 90     // width of the wave (bigger is lazier)
const TRAIL = 0.94    // closer to 1 lingers longer behind the cursor
const EDGE = 90       // distance below the video over which dots fade in

// Phones / no hover: a virtual cursor swings along a shallow U (a hanging rope) at the
// screen centre, since there is no real cursor to reveal the dots.
const AUTO_QUERY = '(hover: none), (max-width: 767px)'
const AUTO_CENTER = 0.66  // where the U sits, as a share of the screen height (0.5 = middle)
const AUTO_SPAN = 0.36    // how far it swings left and right, as a share of the screen width
const AUTO_SAG = 110      // depth of the U in px (capped to 14% of the screen height)
const AUTO_SPEED = 0.0006 // swing speed (lower is lazier)

// Behind the page content (.projects sits above it in Home.module.css)
const STYLE = { position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: 0, pointerEvents: 'none' }

// autoOnly: draw just the phone animation, over the whole screen (used by the intro).
export default function DotField({ autoOnly = false }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const auto = window.matchMedia(AUTO_QUERY)
    const mouse = { x: 0, y: 0, inside: false }
    let width = 0, height = 0, cols = 0, rows = 0, frame = 0, lit = false
    let shown = new Float32Array(0)   // how revealed each dot currently is
    let kick = 0, lastScroll = window.scrollY   // scrolling shakes the virtual cursor; it settles back

    const draw = (time) => {
      frame = requestAnimationFrame(draw)
      if (autoOnly && !auto.matches) return
      const reel = autoOnly ? null : document.querySelector('[data-reel]')
      const top = reel ? reel.getBoundingClientRect().bottom : 0   // nothing is drawn above this
      if (auto.matches) {
        // swing left and right (easing at both ends) along a shallow U: lowest in the middle
        const sag = Math.min(AUTO_SAG, height * 0.14)
        const u = still ? 0 : Math.sin(time * AUTO_SPEED)
        mouse.x = width / 2 + u * width * AUTO_SPAN
        mouse.y = height * AUTO_CENTER + sag / 2 - sag * u * u
        if (!still) {
          // scroll wobble: shakes the path a little, then settles
          kick *= 0.93
          mouse.x += Math.sin(time * 0.011) * kick * 0.7
          mouse.y += Math.cos(time * 0.013) * kick
        }
        mouse.inside = true
      }
      const active = mouse.inside && mouse.y > top
      if (!active && !lit) return

      const t = still ? 0 : time * 0.0004
      lit = false
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = 'rgb(175, 175, 188)'

      for (let row = 0, i = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++, i++) {
          const x = col * GAP_X
          const y = (row - 1) * GAP_Y + Math.sin(x / LENGTH + row * 0.35 + t) * WAVE
          let target = 0
          if (active) {
            const near = 1 - Math.hypot((x - mouse.x) / STRETCH, y - mouse.y) / REACH
            if (near > 0) target = near * near * (3 - 2 * near)
          }
          const was = shown[i]
          const now = target > was ? was + (target - was) * 0.2 : Math.max(target, was * TRAIL)
          shown[i] = now
          if (now < 0.01) continue
          lit = true
          if (y < top) continue
          ctx.globalAlpha = OPACITY * now * Math.min(1, (y - top) / EDGE)
          ctx.beginPath()
          ctx.arc(x, y, SIZE, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      cols = Math.ceil(width / GAP_X) + 1
      rows = Math.ceil(height / GAP_Y) + 3
      shown = new Float32Array(cols * rows)
    }
    const move = (e) => {
      if (e.pointerType !== 'mouse') return
      Object.assign(mouse, { x: e.clientX, y: e.clientY, inside: true })
    }
    const leave = () => { mouse.inside = false }
    const scroll = () => {
      kick = Math.min(30, kick + Math.abs(window.scrollY - lastScroll) * 0.4)
      lastScroll = window.scrollY
    }

    resize()
    frame = requestAnimationFrame(draw)
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [autoOnly])

  return <canvas ref={ref} style={STYLE} aria-hidden="true" />
}
