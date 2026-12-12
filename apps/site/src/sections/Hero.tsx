import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Phone } from '../components/Phone';
import { HERO_SCREENS } from '../data/content';

const CAPTIONS = ['Search', 'Compare', 'Hospital profile', 'Plan your trip', 'Inquiry sent', 'My journey'];
const EASE = [0.25, 0.1, 0.25, 1] as const;

/**
 * Quiet, centred hero: one headline, one line of support, one primary action.
 * The phone rises and settles as you scroll (scroll-linked, skipped for reduced motion).
 */
export function Hero() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start end', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 0.45], [0.92, 1]);
  const y = useTransform(scrollYProgress, [0, 0.45], [60, 0]);

  useEffect(() => {
    if (paused || reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % HERO_SCREENS.length), 3600);
    return () => clearInterval(t);
  }, [paused, reduce]);

  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.9, ease: EASE },
  });

  return (
    <section className="hero" id="top">
      <div className="container hero-copy">
        <motion.p className="hero-eyebrow" {...rise(0)}>MedT · Pilot preview</motion.p>
        <motion.h1 {...rise(0.06)}>
          Care abroad.
          <br />
          Planned with clarity.
        </motion.h1>
        <motion.p className="hero-lead" {...rise(0.14)}>
          Compare hospitals in India, see honest price ranges, plan your stay and airport pickup, and ask for free.
          Every medical decision stays yours.
        </motion.p>
        <motion.div className="hero-ctas" {...rise(0.22)}>
          <a className="btn btn-primary btn-lg" href="#walkthrough">Watch the walkthrough</a>
          <a className="link-more" href="#features">
            Explore features <ChevronRight size={18} aria-hidden />
          </a>
        </motion.div>
      </div>

      <div className="hero-stage" ref={stage} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <motion.div style={reduce ? undefined : { scale, y }} className="hero-phone-wrap">
          <Phone src={HERO_SCREENS[i]} alt={`MedT app: ${CAPTIONS[i]} screen (demo data)`} className="phone-hero" />
        </motion.div>
        <div className="hero-dots" role="tablist" aria-label="App screens">
          {CAPTIONS.map((c, n) => (
            <button key={c} role="tab" aria-selected={n === i} className={n === i ? 'on' : ''} onClick={() => setI(n)}>
              {c}
            </button>
          ))}
        </div>
        <p className="hero-note">Screens show fictional demo data.</p>
      </div>
    </section>
  );
}
