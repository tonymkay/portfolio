import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { motion as motionPresets } from '../../theme/motion'
import { siteContent } from '../../data/siteContent'
import NameHero from '../../components/ui/NameHero'
import Reveal from '../../components/ui/Reveal'
import HeroReel from '../../components/ui/HeroReel'
import DotField from '../../components/ui/DotField'
import styles from './Intro.module.css'

const SEEN_KEY = 'navIntroSeen'
const EASE = [0.22, 1, 0.36, 1]
const COLLAPSE_S = 0.9

// Must match the navbar pill (Navbar.module.css: top 1.5rem, 28rem wide, 3.75rem tall)
const PILL_TOP = 24
const PILL_HEIGHT = 60
const PILL_MAX_WIDTH = 384
const PILL_RADIUS = 30
const PILL_SIDE_GAP = 32

const BUTTONS = [
  { label: 'My Work', to: '/' },
]

const OPEN_CLIP = 'inset(0px 0px 0px 0px round 0px)'

const seen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === '1' || sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    try { return sessionStorage.getItem(SEEN_KEY) === '1' } catch { return false }
  }
}

const markSeen = () => {
  try { localStorage.setItem(SEEN_KEY, '1') } catch { /* ignore */ }
  try { sessionStorage.setItem(SEEN_KEY, '1') } catch { /* ignore */ }
}

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Clip-path that shrinks the full screen down to the navbar pill's box. */
const pillClip = () => {
  const w = window.innerWidth
  const h = window.innerHeight
  const pillW = Math.min(PILL_MAX_WIDTH, w - PILL_SIDE_GAP)
  const side = Math.max(0, (w - pillW) / 2)
  const bottom = Math.max(0, h - PILL_TOP - PILL_HEIGHT)
  return `inset(${PILL_TOP}px ${side}px ${bottom}px ${side}px round ${PILL_RADIUS}px)`
}

// How far the page scrolls while the intro collapses, as a share of the screen height,
// so the hero lifts and the first projects show at the bottom.
const SCROLL_FRACTION = 0.35
// Where the projects section's top ends up on screen (0 = top, 1 = bottom). Lower = scrolls further.
// Must be low enough that the section passes its reveal threshold (8% of its height visible).
const SECTION_TOP = 0.08

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

const CANCEL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown']

/** Eased scroll down from the current position, same length as the collapse. */
const nudgeDown = (seconds) => {
  if (reducedMotion()) return
  const start = window.scrollY
  // Aim at the "Selected Projects" section: its top lands near the top of the screen.
  // Recalculated every frame so it still ends exactly on the section if the layout shifts.
  const targetNow = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    const section = document.getElementById('projects')
    const wanted = section
      ? section.getBoundingClientRect().top + window.scrollY - window.innerHeight * SECTION_TOP
      : start + window.innerHeight * SCROLL_FRACTION
    return Math.min(Math.max(wanted, start), max)
  }
  if (targetNow() - start <= 0) return

  const t0 = performance.now()
  let raf = 0
  const stop = () => {
    cancelAnimationFrame(raf)
    CANCEL_EVENTS.forEach((e) => window.removeEventListener(e, stop))
  }
  const step = (now) => {
    const p = Math.min(1, (now - t0) / (seconds * 1000))
    window.scrollTo({ top: start + (targetNow() - start) * easeInOutCubic(p), behavior: 'instant' })
    if (p < 1) raf = requestAnimationFrame(step)
    else stop()
  }
  CANCEL_EVENTS.forEach((e) => window.addEventListener(e, stop, { passive: true }))
  raf = requestAnimationFrame(step)
}

export default function Intro() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(() => pathname === '/' && !seen())
  const [closing, setClosing] = useState(null)
  const [reelSize, setReelSize] = useState(null)
  const introRef = useRef(null)

  // The intro's reel takes the exact size of the Home hero's reel. Both run on the same
  // clock (see HeroReel), so fading the intro out leaves the reel where it is.
  useLayoutEffect(() => {
    if (!open) return undefined
    const home = [...document.querySelectorAll('[data-reel]')]
      .find((el) => !introRef.current?.contains(el))
    if (!home) return undefined   // phones have no reel
    const measure = () => setReelSize({ width: home.offsetWidth, height: home.offsetHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(home)
    return () => observer.disconnect()
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const root = document.documentElement
    const prev = document.body.style.overflow
    root.style.scrollbarGutter = 'stable'   // same page width before and after, so no shift
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
      root.style.scrollbarGutter = ''
    }
  }, [open])

  const choose = useCallback((to) => {
    if (closing) return
    markSeen()
    setClosing({ clip: pillClip() })
    if (to !== '/') navigate(to)
    else nudgeDown(COLLAPSE_S)
  }, [closing, navigate])

  const duration = reducedMotion() ? 0.01 : COLLAPSE_S

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="intro"
          ref={introRef}
          className={styles.intro}
          style={{ pointerEvents: closing ? 'none' : 'auto' }}
          role="dialog"
          aria-label="Welcome"
        >
          {/* Dark screen with the reel; cross-fades into the same reel on Home */}
          <motion.div
            className={styles.backdrop}
            initial={false}
            animate={{ opacity: closing ? 0 : 1 }}
            transition={{ duration: duration * 0.7, delay: closing ? duration * 0.3 : 0, ease: 'easeInOut' }}
          >
            {reelSize && (
              <div className={styles.reelBox} style={reelSize}>
                <HeroReel />
              </div>
            )}
            {/* Phones only: the self-moving dot reveal */}
            <DotField autoOnly />
          </motion.div>

          {/* White shape that shrinks into the navbar pill */}
          {closing && (
            <motion.div
              className={styles.pill}
              initial={{ clipPath: OPEN_CLIP, opacity: 0 }}
              animate={{ clipPath: closing.clip, opacity: 1 }}
              transition={{ duration, ease: EASE, opacity: { duration, ease: 'easeIn' } }}
              onAnimationComplete={() => setOpen(false)}
            />
          )}

          <motion.div
            className={styles.content}
            animate={closing ? { opacity: 0, scale: 0.94, y: -24 } : { opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: reducedMotion() ? 0.01 : 0.4, ease: EASE }}
          >
            <motion.div
              className={styles.stack}
              initial="hidden"
              animate="visible"
              variants={motionPresets.staggerContainer}
            >
              <NameHero videoId={siteContent.designer.introVideoId} />

              <Reveal variant="fadeUp" className={styles.actions}>
                {BUTTONS.map(({ label, to }) => (
                  <button
                    key={label}
                    type="button"
                    className={styles.button}
                    onClick={() => choose(to)}
                  >
                    {label}
                  </button>
                ))}
              </Reveal>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
