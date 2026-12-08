import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { BadgeCheck, CheckCircle2, HandCoins, Lock, PlayCircle, Send } from 'lucide-react';
import { useEffect, useState, type PointerEvent } from 'react';
import { Phone } from '../components/Phone';
import { HERO_SCREENS } from '../data/content';

const CAPTIONS = ['Search', 'Compare', 'Hospital profile', 'Plan your trip', 'Inquiry sent', 'My journey'];

export function Hero() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotY = useSpring(useTransform(mx, [-1, 1], [-10, 10]), { stiffness: 80, damping: 15 });
  const rotX = useSpring(useTransform(my, [-1, 1], [8, -8]), { stiffness: 80, damping: 15 });

  useEffect(() => {
    if (paused || reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % HERO_SCREENS.length), 3200);
    return () => clearInterval(t);
  }, [paused, reduce]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };

  return (
    <section className="hero" id="top">
      <div className="hero-bg" aria-hidden>
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="grid-lines" />
      </div>
      <div className="container hero-inner">
        <div className="hero-copy">
          <motion.span className="pill" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <span className="pulse" aria-hidden /> Pilot preview · demo data
          </motion.span>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.7 }}>
            Your medical trip to India, <span className="hl">planned in one place.</span>
          </motion.h1>
          <motion.p className="hero-lead" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16, duration: 0.7 }}>
            MedT helps international patients compare hospitals, see indicative prices, plan a stay and airport pickup, and ask
            hospitals for free. You stay in charge of every medical decision.
          </motion.p>
          <motion.div className="hero-ctas" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24, duration: 0.7 }}>
            <a className="btn btn-cta btn-lg" href="#walkthrough">
              <PlayCircle aria-hidden /> Watch the 2‑min walkthrough
            </a>
            <a className="btn btn-ghost-light btn-lg" href="#features">
              Explore features
            </a>
          </motion.div>
          <ul className="hero-trust">
            <li><BadgeCheck size={18} aria-hidden /> Dated verification labels</li>
            <li><HandCoins size={18} aria-hidden /> Prices as honest ranges</li>
            <li><Lock size={18} aria-hidden /> Consent before sharing</li>
          </ul>
        </div>

        <div
          className="hero-stage"
          onPointerMove={onMove}
          onPointerLeave={() => { mx.set(0); my.set(0); }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <motion.div style={{ rotateX: rotX, rotateY: rotY }} className="hero-phone-wrap">
            <Phone src={HERO_SCREENS[i]} alt={`MedT app: ${CAPTIONS[i]} screen (demo data)`} className="phone-hero" />
            <motion.div className="float-chip chip-a" animate={reduce ? {} : { y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 4 }}>
              <BadgeCheck size={18} className="ok" aria-hidden /> Verified by MedT <em>(demo)</em>
            </motion.div>
            <motion.div className="float-chip chip-b" animate={reduce ? {} : { y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 5 }}>
              <span className="chip-price">₹3,000</span> indicative from <em>≈ S$48</em>
            </motion.div>
            <motion.div className="float-chip chip-c" animate={reduce ? {} : { y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 4.5 }}>
              <Send size={16} aria-hidden /> Inquiry sent · <b>MT‑00038O</b>
            </motion.div>
          </motion.div>
          <div className="hero-dots" role="tablist" aria-label="App screens">
            {CAPTIONS.map((c, n) => (
              <button key={c} role="tab" aria-selected={n === i} className={n === i ? 'on' : ''} onClick={() => setI(n)}>
                {n === i ? <CheckCircle2 size={14} aria-hidden /> : null}
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
