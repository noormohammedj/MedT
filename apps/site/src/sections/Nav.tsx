import { motion, useScroll, useSpring } from 'motion/react';
import { Menu, PlayCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const LINKS = [
  ['Features', '#features'],
  ['Walkthrough', '#walkthrough'],
  ['Patients', '#patients'],
  ['Hospitals', '#hospitals'],
  ['Roadmap', '#roadmap'],
] as const;

export function Nav() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`nav ${scrolled ? 'nav-solid' : ''}`}>
      <div className="container nav-inner">
        <a href="#top" className="brand" aria-label="MedT home">
          <span className="brand-mark" aria-hidden>✱</span>
          medT
        </a>
        <nav className={`nav-links ${open ? 'open' : ''}`} aria-label="Sections">
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
          <a className="btn btn-cta btn-sm" href="#walkthrough" onClick={() => setOpen(false)}>
            <PlayCircle size={18} aria-hidden /> Watch demo
          </a>
        </nav>
        <button className="nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <motion.div className="progress" style={{ scaleX }} aria-hidden />
    </header>
  );
}
