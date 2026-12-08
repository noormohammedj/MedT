import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { BedDouble, Car, FileText, Stethoscope } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  CITIES,
  DEMO_HOSPITALS,
  DEMO_RATES,
  convertFromInr,
  formatMoney,
  tripEstimateFor,
  type SupportedCurrency,
} from '@medt/shared';
import { DemoTag } from '../components/DemoTag';
import { Reveal, SectionHead } from '../components/Reveal';

const CURRENCIES: SupportedCurrency[] = ['SGD', 'MYR', 'IDR', 'USD', 'INR'];
const cityName = (id: string) => CITIES.find((c) => c.id === id)?.name ?? id;

/** Animated money value: tweens between amounts when inputs change. */
function Money({ inr, currency }: { inr: number; currency: SupportedCurrency }) {
  const mv = useMotionValue(inr);
  const text = useTransform(mv, (v) => formatMoney(convertFromInr(v, currency), currency));
  useEffect(() => {
    const c = animate(mv, inr, { duration: 0.5, ease: 'easeOut' });
    return () => c.stop();
  }, [inr, mv]);
  return <motion.span>{text}</motion.span>;
}

function Range({ min, max, currency }: { min: number; max: number; currency: SupportedCurrency }) {
  return (
    <>
      <Money inr={min} currency={currency} /> – <Money inr={max} currency={currency} />
    </>
  );
}

export function Planner() {
  const hospitals = useMemo(() => DEMO_HOSPITALS.filter((h) => h.priceRanges.length > 0 && tripEstimateFor(h.cityId)), []);
  const [hId, setHId] = useState(hospitals[0].id);
  const hospital = hospitals.find((h) => h.id === hId)!;
  const [pId, setPId] = useState(hospital.priceRanges[0].id);
  const [nights, setNights] = useState(5);
  const [rooms, setRooms] = useState(1);
  const [transfers, setTransfers] = useState(2);
  const [currency, setCurrency] = useState<SupportedCurrency>('SGD');

  useEffect(() => setPId(hospital.priceRanges[0].id), [hospital]);
  const price = hospital.priceRanges.find((p) => p.id === pId) ?? hospital.priceRanges[0];
  const est = tripEstimateFor(hospital.cityId)!;

  const stay = { min: est.stayPerNightInr.min * nights * rooms, max: est.stayPerNightInr.max * nights * rooms };
  const pickup = { min: est.airportPickupInr.min * transfers, max: est.airportPickupInr.max * transfers };
  const total = { min: price.min + stay.min + pickup.min, max: price.max + stay.max + pickup.max };
  const pct = (v: number) => `${Math.max(4, (v / total.max) * 100)}%`;

  return (
    <section className="section planner" id="planner" aria-labelledby="planner-title">
      <div className="container">
        <SectionHead
          eyebrow="Try it"
          title={<span id="planner-title">Play with a trip estimate</span>}
          lead="The same planning maths as the app’s Plan your trip card, on fictional demo hospitals. Change anything and watch the ranges update."
          center
        />
        <Reveal className="planner-card">
          <div className="planner-form">
            <label>
              <span>Hospital <DemoTag>Fictional</DemoTag></span>
              <select value={hId} onChange={(e) => setHId(e.target.value)}>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>{h.name} · {cityName(h.cityId)}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Care (hospital’s indicative range)</span>
              <select value={price.id} onChange={(e) => setPId(e.target.value)}>
                {hospital.priceRanges.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
            <label>
              <span>Nights near the hospital: <b>{nights}</b></span>
              <input type="range" min={1} max={21} value={nights} onChange={(e) => setNights(+e.target.value)} />
            </label>
            <div className="seg-row">
              <fieldset className="seg">
                <legend>Rooms</legend>
                {[1, 2].map((r) => (
                  <button type="button" key={r} aria-pressed={rooms === r} className={rooms === r ? 'on' : ''} onClick={() => setRooms(r)}>{r}</button>
                ))}
              </fieldset>
              <fieldset className="seg">
                <legend>Airport transfers</legend>
                {[0, 1, 2].map((t) => (
                  <button type="button" key={t} aria-pressed={transfers === t} className={transfers === t ? 'on' : ''} onClick={() => setTransfers(t)}>
                    {t === 0 ? 'None' : t === 1 ? 'Arrival' : 'Both ways'}
                  </button>
                ))}
              </fieldset>
            </div>
            <fieldset className="seg">
              <legend>Show in</legend>
              {CURRENCIES.map((c) => (
                <button type="button" key={c} aria-pressed={currency === c} className={currency === c ? 'on' : ''} onClick={() => setCurrency(c)}>{c}</button>
              ))}
            </fieldset>
          </div>

          <div className="planner-out" aria-live="polite">
            <p className="out-label">Planning estimate</p>
            <p className="out-total"><Range min={total.min} max={total.max} currency={currency} /></p>
            <ul className="out-rows">
              <li>
                <Stethoscope aria-hidden /> <span>Care<small>{price.label}</small></span>
                <b><Range min={price.min} max={price.max} currency={currency} /></b>
                <i style={{ width: pct(price.max) }} />
              </li>
              <li>
                <BedDouble aria-hidden /> <span>Stay<small>{nights} night{nights > 1 ? 's' : ''} · {rooms} room{rooms > 1 ? 's' : ''} in {cityName(hospital.cityId)}</small></span>
                <b><Range min={stay.min} max={stay.max} currency={currency} /></b>
                <i style={{ width: pct(stay.max) }} />
              </li>
              <li>
                <Car aria-hidden /> <span>Airport transfers<small>{est.nearestAirport}</small></span>
                <b>{transfers ? <Range min={pickup.min} max={pickup.max} currency={currency} /> : '—'}</b>
                <i style={{ width: transfers ? pct(pickup.max) : '0%' }} />
              </li>
              <li>
                <FileText aria-hidden /> <span>Medical visa letter<small>Issued by the hospital after a consultation is proposed</small></span>
                <b>Hospital</b>
              </li>
            </ul>
            <p className="fineprint">
              Fictional demo data. Ranges, not quotes: final costs come only from the hospital after clinicians review a case. Excludes flights,
              visa fees, further tests and medicines. Converted with demo rates as of {DEMO_RATES.asOf}; hospitals bill in INR.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
