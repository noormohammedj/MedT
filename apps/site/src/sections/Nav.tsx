import { Menu, X } from 'lucide-react';
import { useState } from 'react';

const LINKS = [
  ['Features', '#features'],
  ['Walkthrough', '#walkthrough'],
  ['Patients', '#patients'],
  ['Estimate', '#planner'],
  ['Hospitals', '#hospitals'],
  ['Roadmap', '#roadmap'],
  ['FAQ', '#faq'],
] as const;

/** Compact, translucent global bar. Small type, no loud button. */
export function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <div className="container nav-inner">
        <a href="#top" className="brand" aria-label="MedT home">medT</a>
        <nav className={`nav-links ${open ? 'open' : ''}`} aria-label="Sections">
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
        </nav>
        <a className="nav-cta" href="#walkthrough">Watch demo</a>
        <button className="nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}
