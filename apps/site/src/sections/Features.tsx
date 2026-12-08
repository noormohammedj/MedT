import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { useEffect, useState, type KeyboardEvent } from 'react';
import { DemoTag } from '../components/DemoTag';
import { Phone } from '../components/Phone';
import { SectionHead } from '../components/Reveal';
import { FEATURES } from '../data/content';

export function Features() {
  const [active, setActive] = useState(0);
  const [shot, setShot] = useState(0);
  const f = FEATURES[active];

  useEffect(() => setShot(0), [active]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setActive((a) => (a + 1) % FEATURES.length); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setActive((a) => (a - 1 + FEATURES.length) % FEATURES.length); }
  };

  const next = () => setShot((s) => (s + 1) % f.screens.length);
  const prev = () => setShot((s) => (s - 1 + f.screens.length) % f.screens.length);

  return (
    <section className="section features" id="features" aria-labelledby="features-title">
      <div className="container">
        <SectionHead
          eyebrow={`${FEATURES.length} features in the pilot`}
          title={<span id="features-title">Everything in the MedT app today</span>}
          lead="Real screens from the pilot app. Tap a feature to see it, and use the arrows to flip through its screens."
          center
        />
        <div className="features-grid">
          <div className="feature-list" role="tablist" aria-orientation="vertical" aria-label="Features" onKeyDown={onKey}>
            {FEATURES.map((ft, n) => (
              <button
                key={ft.id}
                role="tab"
                id={`tab-${ft.id}`}
                aria-selected={n === active}
                aria-controls="feature-panel"
                tabIndex={n === active ? 0 : -1}
                className={`feature-tab ${n === active ? 'on' : ''}`}
                onClick={() => setActive(n)}
              >
                {n === active ? <motion.span layoutId="tab-bg" className="feature-tab-bg" transition={{ type: 'spring', stiffness: 400, damping: 34 }} /> : null}
                <span className="feature-tab-icon"><ft.icon size={20} aria-hidden /></span>
                <span className="feature-tab-text">
                  <b>{ft.name}</b>
                  <small>{ft.tagline}</small>
                </span>
                {ft.audience === 'team' ? <span className="mini-tag">MedT team</span> : null}
              </button>
            ))}
          </div>

          <div className="feature-stage" id="feature-panel" role="tabpanel" aria-labelledby={`tab-${f.id}`}>
            <div className="feature-phone">
              <Phone src={f.screens[shot].src} screenKey={`${f.id}-${shot}`} alt={`${f.screens[shot].caption} (demo data)`} />
              {f.screens.length > 1 ? (
                <div className="shot-nav">
                  <button onClick={prev} aria-label="Previous screen"><ChevronLeft /></button>
                  <span aria-live="polite">{shot + 1} / {f.screens.length}</span>
                  <button onClick={next} aria-label="Next screen"><ChevronRight /></button>
                </div>
              ) : null}
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={f.id}
                className="feature-copy"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.35 }}
              >
                <span className="feature-icon-lg"><f.icon aria-hidden /></span>
                <h3>{f.name}</h3>
                <p className="feature-body">{f.body}</p>
                <ul className="checks">
                  {f.points.map((p) => <li key={p}>{p}</li>)}
                </ul>
                <p className="shot-caption">{f.screens[shot].caption} <DemoTag /></p>
                {f.safety ? (
                  <p className="safety-note"><Info size={16} aria-hidden /> {f.safety}</p>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
