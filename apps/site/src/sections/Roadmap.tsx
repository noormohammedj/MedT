import { motion, useReducedMotion } from 'motion/react';
import { Mic, Pause, Play, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { RoadmapTag } from '../components/DemoTag';
import { Reveal, SectionHead } from '../components/Reveal';
import { ROADMAP } from '../data/content';
import sample from '../../media-src/assistant-sample.json';

const words = sample.text.split(' ');

function VoiceAssistantConcept() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const tick = () => setProgress(a.duration ? a.currentTime / a.duration : 0);
    const end = () => { setPlaying(false); setProgress(1); };
    a.addEventListener('timeupdate', tick);
    a.addEventListener('ended', end);
    return () => { a.removeEventListener('timeupdate', tick); a.removeEventListener('ended', end); };
  }, []);

  const toggle = () => {
    const a = audio.current!;
    if (playing) { a.pause(); setPlaying(false); return; }
    if (a.ended || progress >= 1) a.currentTime = 0;
    void a.play();
    setPlaying(true);
  };

  const shown = progress === 0 && !playing ? words.length : Math.ceil(words.length * progress);

  return (
    <Reveal className="voice-card">
      <div className="voice-top">
        <span className="voice-badge"><Mic size={16} aria-hidden /> AI voice assistant</span>
        <RoadmapTag>Concept preview · not in the app yet</RoadmapTag>
      </div>
      <div className="bubble patient">“{sample.patient}”</div>
      <div className="voice-row">
        <button className={`voice-orb ${playing ? 'on' : ''}`} onClick={toggle} aria-label={playing ? 'Pause sample' : 'Play voice assistant sample'}>
          {playing ? <Pause aria-hidden /> : <Play aria-hidden fill="currentColor" />}
        </button>
        <div className="wave" aria-hidden>
          {Array.from({ length: 28 }, (_, n) => (
            <motion.i
              key={n}
              animate={playing && !reduce ? { scaleY: [0.25, 0.4 + ((n * 37) % 60) / 100, 0.25] } : { scaleY: 0.25 }}
              transition={{ repeat: playing ? Infinity : 0, duration: 0.6 + ((n * 13) % 5) / 10, delay: (n % 7) * 0.05 }}
            />
          ))}
        </div>
      </div>
      <p className="bubble assistant" aria-live="off">
        {words.map((w, n) => (
          <span key={n} className={n < shown ? 'said' : ''}>{w} </span>
        ))}
      </p>
      <p className="voice-guard">
        <ShieldAlert size={16} aria-hidden /> Designed for travel and scheduling help only. It won’t diagnose or recommend treatment, and it hands health questions to clinicians.
      </p>
      <audio ref={audio} src={`${import.meta.env.BASE_URL}media/assistant-sample.mp3`} preload="none" />
      <p className="fineprint">Sample voice generated with open-source text-to-speech. Names and times are fictional.</p>
    </Reveal>
  );
}

export function Roadmap() {
  return (
    <section className="section roadmap" id="roadmap" aria-labelledby="roadmap-title">
      <div className="container">
        <SectionHead
          eyebrow="Roadmap"
          title={<span id="roadmap-title">Where MedT is heading</span>}
          lead="What’s in the pilot today, and what we plan next. Everything marked Next or Later is a plan, not a feature you can use yet."
          center
        />
        <div className="road-grid">
          <ol className="timeline">
            {ROADMAP.map((r, n) => (
              <Reveal key={r.title} delay={n * 0.06} className={`road-item phase-${r.phase.toLowerCase()}`}>
                <span className="road-dot" aria-hidden><r.icon size={18} /></span>
                <div className="road-card">
                  <div className="road-meta">
                    <span className={`phase phase-${r.phase.toLowerCase()}`}>{r.phase}</span>
                    {r.phase !== 'Now' ? <RoadmapTag /> : <span className="tag tag-live">In the pilot</span>}
                  </div>
                  <h3>{r.title}</h3>
                  <p>{r.body}</p>
                  <ul>{r.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
                </div>
              </Reveal>
            ))}
          </ol>
          <div className="road-side">
            <VoiceAssistantConcept />
          </div>
        </div>
      </div>
    </section>
  );
}
