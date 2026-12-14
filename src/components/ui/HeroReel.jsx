// HeroReel - three rows of project covers drifting right to left (decorative).
import { useLayoutEffect, useRef } from 'react'
import images from '../../data/reelImages.json'
import styles from './HeroReel.module.css'

const URLS = import.meta.glob('../../assets/images/reel/*.webp', { eager: true, import: 'default' })
// Seconds to travel one row-height. Shared by all rows so they move at the same speed;
// raise it to slow the reel down.
const PACE = 36
// Each row shows every cover, starting two further along, so the rows never line up.
const ROWS = [0, 2, 4].map((start) => [...images.slice(start), ...images.slice(0, start)])

export default function HeroReel({ className = '' }) {
  const ref = useRef(null)
  // Every reel counts from the same moment, so two of them (Intro over Home) line up exactly.
  useLayoutEffect(() => {
    ref.current.getAnimations({ subtree: true }).forEach((animation) => { animation.startTime = 0 })
  }, [])

  return (
    <div ref={ref} className={`${styles.reel} ${className}`} aria-hidden="true" data-reel>
      {ROWS.map((row, r) => (
        <div
          key={r}
          className={styles.track}
          style={{ animationDuration: `${row.reduce((sum, img) => sum + img.ratio, 0) * PACE}s` }}
        >
          {/* Two identical groups: sliding by one group's width loops with no jump */}
          {[0, 1].map((copy) => (
            <div key={copy} className={styles.group}>
              {row.map((img) => (
                <img
                  key={img.file}
                  className={styles.image}
                  src={URLS[`../../assets/images/reel/${img.file}`]}
                  style={{ '--ratio': img.ratio }}
                  alt=""
                  decoding="async"
                />
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
