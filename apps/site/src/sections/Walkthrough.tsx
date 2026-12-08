import { Captions, CaptionsOff, Play, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SectionHead } from '../components/Reveal';
import chapters from '../data/chapters.json';

const media = (f: string) => `${import.meta.env.BASE_URL}media/${f}`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function Walkthrough() {
  const ref = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [captions, setCaptions] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const track = ref.current?.textTracks[0];
    if (track) track.mode = captions ? 'showing' : 'hidden';
  }, [captions]);

  const current = chapters.chapters.reduce((acc, c, n) => (time >= c.start ? n : acc), 0);

  const jump = (start: number) => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = start + 0.05;
    void v.play();
  };

  return (
    <section className="section walkthrough" id="walkthrough" aria-labelledby="walk-title">
      <div className="container">
        <SectionHead
          eyebrow="Narrated walkthrough"
          title={<span id="walk-title">See the whole patient journey in {mmss(chapters.duration)}</span>}
          lead="A voiced tour of the pilot app, from search to My journey and the listings admin. Jump to any chapter."
          center
        />
        <div className="walk-grid">
          <div className="video-shell">
            <video
              ref={ref}
              controls
              preload="metadata"
              playsInline
              poster={media('walkthrough-poster.jpg')}
              onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              onPlay={() => setStarted(true)}
            >
              <source src={media('walkthrough.mp4')} type="video/mp4" />
              <track kind="captions" src={media('walkthrough.en.vtt')} srcLang="en" label="English" />
              Your browser can’t play this video.
            </video>
            {!started ? (
              <button className="video-play" onClick={() => jump(0)} aria-label="Play walkthrough with sound">
                <span><Play size={34} fill="currentColor" aria-hidden /></span>
                <b>Play with sound</b>
              </button>
            ) : null}
            <div className="video-meta">
              <span><Volume2 size={16} aria-hidden /> AI voiceover</span>
              <button className="link-btn" onClick={() => setCaptions((c) => !c)} aria-pressed={captions}>
                {captions ? <CaptionsOff size={16} aria-hidden /> : <Captions size={16} aria-hidden />}
                {captions ? 'Hide captions' : 'Show captions'}
              </button>
            </div>
          </div>
          <ol className="chapters" aria-label="Chapters">
            {chapters.chapters.map((c, n) => (
              <li key={c.id}>
                <button className={n === current && started ? 'on' : ''} onClick={() => jump(c.start)}>
                  <span className="ch-time">{mmss(c.start)}</span>
                  <span className="ch-title">{c.title}</span>
                  {n === current && started ? <span className="eq" aria-hidden><i /><i /><i /></span> : null}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <p className="fineprint center">
          Narration generated with an open-source text-to-speech voice (Kokoro). Hospitals, prices and reviews in the video are fictional demo data.
        </p>
      </div>
    </section>
  );
}
