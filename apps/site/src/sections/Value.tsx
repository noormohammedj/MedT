import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, History, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import {
  LISTING_ACTION_LABELS,
  LISTING_STATUS_LABELS,
  LISTING_TRANSITIONS,
  allowedListingActions,
  type ListingStatus,
} from '@medt/shared';
import { Phone } from '../components/Phone';
import { Reveal, SectionHead } from '../components/Reveal';
import { HOSPITAL_VALUE, LISTING_STATUS_COPY, PATIENT_VALUE, screen, type ValueCard } from '../data/content';

function Cards({ items }: { items: ValueCard[] }) {
  return (
    <div className="value-grid">
      {items.map((v, n) => (
        <Reveal key={v.title} delay={(n % 3) * 0.07} className="value-card">
          <span className="value-icon"><v.icon aria-hidden /></span>
          <h3>{v.title}</h3>
          <p>{v.body}</p>
        </Reveal>
      ))}
    </div>
  );
}

export function Patients() {
  return (
    <section className="section patients" id="patients" aria-labelledby="patients-title">
      <div className="container">
        <div className="split">
          <div>
            <SectionHead
              eyebrow="For patients"
              title={<span id="patients-title">Clarity, not pressure</span>}
              lead="Planning care abroad is stressful. MedT puts the facts, the costs and the logistics in one calm place, and leaves medical decisions to you and your clinicians."
            />
            <Cards items={PATIENT_VALUE} />
          </div>
          <Reveal className="split-visual" delay={0.1}>
            <Phone src={screen('05-trip-plan')} alt="Plan your trip card (demo data)" className="tilt-l" />
            <Phone src={screen('11-confirmation')} alt="Inquiry confirmation (demo data)" className="tilt-r back" />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

interface Step { from: ListingStatus; action: string; to: ListingStatus }

/** Interactive listing lifecycle driven by the app's own transition rules (@medt/shared). */
function Lifecycle() {
  const [status, setStatus] = useState<ListingStatus>('pending_review');
  const [log, setLog] = useState<Step[]>([]);
  const actions = allowedListingActions(status);

  const act = (a: (typeof actions)[number]) => {
    const to = LISTING_TRANSITIONS[status][a]!;
    setLog((l) => [{ from: status, action: LISTING_ACTION_LABELS[a], to }, ...l].slice(0, 4));
    setStatus(to);
  };

  return (
    <Reveal className="lifecycle">
      <div className="lc-head">
        <h3>How a listing is managed</h3>
        <p>Try the listings team’s actions. These are the exact rules the app enforces.</p>
      </div>
      <div className="lc-body">
        <div className="lc-states" aria-hidden>
          {(['pending_review', 'listed', 'suspended', 'removed', 'rejected'] as ListingStatus[]).map((s) => (
            <span key={s} className={`lc-state s-${s} ${s === status ? 'on' : ''}`}>{LISTING_STATUS_LABELS[s]}</span>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={status} className={`lc-current s-${status}`} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
            <small>Current status</small>
            <b aria-live="polite">{LISTING_STATUS_LABELS[status]}</b>
            <p>{LISTING_STATUS_COPY[status]}</p>
          </motion.div>
        </AnimatePresence>
        <div className="lc-actions">
          {actions.length ? (
            actions.map((a) => (
              <button key={a} className={`btn ${a === 'remove' || a === 'reject' ? 'btn-danger' : a === 'suspend' ? 'btn-warn' : 'btn-primary'}`} onClick={() => act(a)}>
                {LISTING_ACTION_LABELS[a]} <ArrowRight size={16} aria-hidden />
              </button>
            ))
          ) : (
            <p className="muted">Removed is final. The hospital would need to apply again.</p>
          )}
          <button className="btn btn-ghost" onClick={() => { setStatus('pending_review'); setLog([]); }}>
            <RotateCcw size={16} aria-hidden /> Start over
          </button>
        </div>
        {log.length ? (
          <ol className="lc-log" aria-label="Listing history">
            {log.map((l, n) => (
              <li key={`${n}-${l.action}`}>
                <History size={14} aria-hidden /> {l.action}: {LISTING_STATUS_LABELS[l.from]} → {LISTING_STATUS_LABELS[l.to]} <em>· reason recorded</em>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </Reveal>
  );
}

export function Hospitals() {
  return (
    <section className="section hospitals" id="hospitals" aria-labelledby="hospitals-title">
      <div className="container">
        <SectionHead
          eyebrow="For hospitals"
          title={<span id="hospitals-title">What hospitals get by listing on MedT</span>}
          lead="International patients arrive informed, with clear questions and the trip help they need. Fair, visible standards keep the marketplace trustworthy for everyone."
          center
        />
        <Cards items={HOSPITAL_VALUE} />
        <div className="hospital-split">
          <Lifecycle />
          <Reveal className="admin-shots" delay={0.1}>
            <Phone src={screen('18-admin-queue')} alt="Listings admin queue (demo data)" />
            <Phone src={screen('19-admin-hospital')} alt="Listing performance signals (demo data)" className="offset" />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
