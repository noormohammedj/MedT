import { AnimatePresence, motion } from 'motion/react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Reveal, SectionHead } from '../components/Reveal';
import { FAQ } from '../data/content';

const IS = ['A way to compare hospitals, prices and travel help', 'A free inquiry to up to three hospitals', 'A coordinator for logistics and scheduling', 'Clear labels for what’s verified, estimated or demo'];
const IS_NOT = ['A doctor, diagnosis or treatment recommendation', 'A promise about medical outcomes', 'A booking or payment service in the pilot', 'A ranking of clinical quality'];

export function Safety() {
  return (
    <section className="section safety" aria-labelledby="safety-title">
      <div className="container">
        <SectionHead eyebrow="Our promise" title={<span id="safety-title">What MedT is, and what it isn’t</span>} center />
        <div className="isnot">
          <Reveal className="is-card yes">
            <h3>MedT is</h3>
            <ul>{IS.map((t) => <li key={t}><Check aria-hidden /> {t}</li>)}</ul>
          </Reveal>
          <Reveal className="is-card no" delay={0.08}>
            <h3>MedT is not</h3>
            <ul>{IS_NOT.map((t) => <li key={t}><X aria-hidden /> {t}</li>)}</ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="section faq" id="faq" aria-labelledby="faq-title">
      <div className="container narrow">
        <SectionHead eyebrow="FAQ" title={<span id="faq-title">Questions, answered plainly</span>} center />
        <div className="faq-list">
          {FAQ.map((f, n) => (
            <div key={f.q} className={`faq-item ${open === n ? 'open' : ''}`}>
              <button aria-expanded={open === n} aria-controls={`faq-${n}`} onClick={() => setOpen(open === n ? null : n)}>
                <span>{f.q}</span>
                {open === n ? <Minus aria-hidden /> : <Plus aria-hidden />}
              </button>
              <AnimatePresence initial={false}>
                {open === n ? (
                  <motion.div id={`faq-${n}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
                    <p>{f.a}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <>
      <section className="closing" aria-labelledby="closing-title">
        <Reveal className="container closing-inner">
          <h2 id="closing-title">Planning care in India?</h2>
          <p>MedT is in pilot. Watch the walkthrough to see the patient journey end to end.</p>
          <a className="btn btn-primary btn-lg" href="#walkthrough">Watch the walkthrough</a>
        </Reveal>
      </section>
      <footer className="footer">
        <div className="container">
          <p className="footer-legal">
            MedT shares information to help you compare and ask questions. It does not diagnose, recommend treatment or promise outcomes.
            Always discuss medical decisions with a licensed clinician. All hospitals, doctors, prices and reviews shown are fictional pilot data.
          </p>
          <div className="footer-row">
            <span>© {new Date().getFullYear()} MedT · Pilot preview</span>
            <nav aria-label="Footer">
              <a href="#features">Features</a>
              <a href="#patients">Patients</a>
              <a href="#hospitals">Hospitals</a>
              <a href="#faq">FAQ</a>
            </nav>
          </div>
        </div>
      </footer>
    </>
  );
}
