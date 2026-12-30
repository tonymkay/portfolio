
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { clearSheetOrigin, getSheetOrigin, setSheetOrigin } from '../../hooks/sheetOrigin'
import { getPosterBySlug, getRelatedPosters, posterProjects } from '../../data/posters'
import usePageTheme from '../../hooks/usePageTheme'
import PosterGrid from '../../components/ui/PosterGrid'
import ClosingCta from '../../components/ui/ClosingCta'
import styles from './PosterDetail.module.css'

// Images already fetched and decoded, kept by reference so swapping a poster
// paints complete instead of showing a half-decoded image.
const warmed = new Map()
function warm(src) {
  if (!src || warmed.has(src)) return
  const im = new Image()
  im.src = src
  im.decode?.().catch(() => {})
  warmed.set(src, im)
}

// /posters/:slug — the poster on the left; its details and related posters on
// the right; every other poster in a grid below. Opening a poster from the
// related list or the grid swaps this page to that poster (history replaced,
// so Back never walks through every poster that was opened).
export default function PosterDetail() {
  const { slug } = useParams()
  usePageTheme('dark')

  const poster = getPosterBySlug(slug)
  const related = useMemo(() => getRelatedPosters(slug, 4), [slug])
  // Frozen when the page opens: swapping posters from the thumbnails must not
  // change (or reload) the grid below. A fresh visit remounts and recomputes.
  const [rest] = useState(() => posterProjects.filter((p) => p.slug !== slug))
  const imgRef = useRef(null)

  // Warm everything one click away: these four, and each one's own four.
  useEffect(() => {
    related.forEach((p) => {
      warm(p.coverImage)
      getRelatedPosters(p.slug, 4).forEach((q) => warm(q.coverImage))
    })
  }, [related])

  // The poster flies from the clicked tile to its place at the top.
  useLayoutEffect(() => {
    const img = imgRef.current
    const origin = getSheetOrigin()
    clearSheetOrigin()
    if (!img || !origin || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined

    let cancelled = false
    let anim = null
    img.style.visibility = 'hidden'

    const run = () => {
      if (cancelled) return
      img.style.visibility = ''
      const r = img.getBoundingClientRect()
      if (!r.width || !r.height) return
      anim = img.animate(
        [
          {
            transformOrigin: 'top left',
            transform: `translate(${origin.left - r.left}px, ${origin.top - r.top}px) scale(${
              origin.width / r.width
            }, ${origin.height / r.height})`,
          },
          { transformOrigin: 'top left', transform: 'translate(0, 0) scale(1, 1)' },
        ],
        { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      )
    }

    const ready = img.decode ? img.decode() : Promise.resolve()
    ready.then(run, run)

    return () => {
      cancelled = true
      anim?.cancel()
      img.style.visibility = ''
    }
  }, [slug])

  if (!poster) return <Navigate to="/posters" replace />

  return (
    <div className={styles.page}>
      <section className={`container ${styles.top}`}>
        <div className={styles.frame}>
          <div className={styles.posterCell}>
            <img
              ref={imgRef}
              className={styles.poster}
              src={poster.coverImage}
              alt={poster.title}
              decoding="sync"
            />
          </div>

          <aside className={styles.side}>
            <h1 className={styles.title} data-nav-title={poster.title}>
              {poster.title}
            </h1>
            <p className={styles.meta}>
              {poster.category} · {poster.year}
            </p>
            {poster.description && <p className={styles.desc}>{poster.description}</p>}

            {related.length > 0 && (
              <ul className={styles.related}>
                {related.map((p) => (
                  <li key={p.id} className={styles.relatedItem}>
                    <Link
                      to={`/posters/${p.slug}`}
                      replace
                      state={{ fromRelated: true }}
                      data-nav-hover={p.title}
                      aria-label={p.title}
                    >
                      <img className={styles.relatedImg} src={p.coverImage} alt={p.title} decoding="sync" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      </section>

      <div className={`container ${styles.rest}`}>
        <PosterGrid projects={rest} replace />
      </div>

      <ClosingCta />
    </div>
  )
}
