import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlayerToken } from '@/components/field/PlayerToken';
import { decision, players, type Reaction } from '../replay';
import '../film.css';
import './compare.css';

const roster = [
  { id: 'QB', role: 'QB', name: 'Quarterback' },
  { id: 'H', role: 'WR', name: 'Hitch receiver' },
  { id: 'C', role: 'WR', name: 'Corner receiver' },
  { id: 'CB', role: 'CB', name: 'Cornerback' },
  { id: 'S', role: 'S', name: 'Safety' },
] as const;
type Player = (typeof roster)[number]['id'];
const end = decision(false);
const clips = ['Drive', 'Sink'] as const;

function Clip({
  time,
  reaction,
  reveal,
  mark,
}: {
  time: number;
  reaction: Reaction;
  reveal: boolean;
  mark: (id: Player) => void;
}) {
  const positions = players(time, reaction);
  const start = players(0, reaction).CB;
  return (
    <svg viewBox="0 0 410 210" aria-label="Smash sideline view">
      <rect width="410" height="210" fill="#122e26" />
      {[46, 106, 166, 226, 286, 346, 406].map((x) => (
        <path key={x} d={`M${x} 0v210 m-3 -25h6`} stroke="#476655" />
      ))}
      <path d="M0 28H410" stroke="#aac4b5" />
      <path
        d="M106 54H166 M106 128H220L330 54"
        fill="none"
        stroke="#ebcf7b"
        strokeDasharray="4 4"
      />
      {reveal &&
        clips.map((variant) => {
          const { CB } = players(time, variant);
          return (
            <line
              key={variant}
              x1={start.x}
              y1={start.y}
              x2={CB.x}
              y2={CB.y}
              stroke={variant === 'Drive' ? '#ffffff' : '#9be5ee'}
              strokeWidth="4"
              strokeDasharray={variant === 'Drive' ? undefined : '4 3'}
            />
          );
        })}
      {roster.map(({ id, role }) => (
        <g
          key={id}
          data-player={id}
          onClick={() => mark(id)}
          style={{ cursor: reveal ? 'default' : 'pointer' }}
        >
          <circle
            cx={positions[id].x}
            cy={positions[id].y}
            r="20"
            fill="transparent"
          />
          <PlayerToken position={positions[id]} role={role} label={id} />
        </g>
      ))}
      <ellipse
        cx={positions.QB.x + 5}
        cy={positions.QB.y + 7}
        rx="5"
        ry="3"
        fill="#874d30"
        stroke="#fff"
      />
    </svg>
  );
}

export function CompareReads() {
  const [time, setTime] = useState(0);
  const [runningFrom, setRunningFrom] = useState<number | null>(null);
  const [answer, setAnswer] = useState<Player | null>(null);
  const [early, setEarly] = useState(false);
  const [showB, setShowB] = useState(false);
  const [holding, setHolding] = useState(false);
  useEffect(() => {
    if (runningFrom === null) return;
    const from = runningFrom;
    const start = performance.now();
    const speed = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0.5
      : 1;
    let frame: number;
    function advance(now: number) {
      const t = Math.min(end, from + Math.max(0, now - start) * speed);
      setTime(Math.round(t));
      if (t === end) setRunningFrom(null);
      else frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [runningFrom]);

  function mark(id: Player) {
    if (answer) return;
    setRunningFrom(null);
    const drive = players(time, 'Drive').CB;
    const sink = players(time, 'Sink').CB;
    if (drive.x === sink.x && drive.y === sink.y) setEarly(true);
    else {
      setEarly(false);
      setAnswer(id);
    }
  }
  function retry() {
    setRunningFrom(null);
    setTime(0);
    setAnswer(null);
    setEarly(false);
    setShowB(false);
    setHolding(false);
  }
  const visibleB = showB !== holding;
  return (
    <article className="film compare-reads">
      <Link to="/film-room">← Film Room</Link>
      <header>
        <h1>Find the first difference</h1>
        <p>
          Two Smash replays start from the same look. Scrub from the snap and
          mark the first player who moves differently.
        </p>
      </header>
      <div className="reads-pair">
        {clips.map((reaction, i) => (
          <figure
            key={reaction}
            className={visibleB === Boolean(i) ? 'reads-visible' : ''}
          >
            <figcaption>
              Replay {i === 0 ? 'A' : 'B'}
              {answer && ` · ${reaction}`}
            </figcaption>
            <Clip
              time={time}
              reaction={reaction}
              reveal={answer !== null}
              mark={mark}
            />
          </figure>
        ))}
      </div>
      <div className="reads-phone">
        <button
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setRunningFrom(null);
            setHolding(true);
          }}
          onLostPointerCapture={() => setHolding(false)}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if ([' ', 'Enter'].includes(e.key)) {
              e.preventDefault();
              setRunningFrom(null);
              setHolding(true);
            }
          }}
          onKeyUp={() => setHolding(false)}
          onBlur={() => setHolding(false)}
        >
          Hold to compare
        </button>
        <button
          onClick={() => {
            setRunningFrom(null);
            setShowB(!showB);
          }}
        >
          Show replay {showB ? 'A' : 'B'}
        </button>
      </div>
      <section aria-label="Shared clock">
        <button
          disabled={time === end}
          onClick={() => {
            setEarly(false);
            setRunningFrom(runningFrom === null ? time : null);
          }}
        >
          {runningFrom === null ? 'Play' : 'Pause'}
        </button>
        <span aria-label="Elapsed time">{(time / 1000).toFixed(2)} s</span>
        <input
          type="range"
          aria-label="Scrub both replays"
          min="0"
          max={end}
          step="1"
          value={time}
          onChange={(e) => {
            setRunningFrom(null);
            setTime(Number(e.target.value));
            setEarly(false);
          }}
        />
      </section>
      <section aria-label="Mark a player">
        <h2>Who moved differently first?</h2>
        {roster.map(({ id, name }) => (
          <button key={id} disabled={!!answer} onClick={() => mark(id)}>
            {id} · {name}
          </button>
        ))}
      </section>
      <div role="status">
        {early && (
          <p>
            Both replays still match here. Move forward until you see a
            difference.
          </p>
        )}
        {answer && (
          <>
            <h2>
              {answer === 'CB'
                ? 'Correct · flat corner'
                : `You marked ${answer}. Watch the flat corner.`}
            </h2>
            <p>
              Just after 0.70 s, the corner in A drives toward the hitch (solid
              trail). In B he sinks under the corner route (dashed trail). The
              receivers and deep safety follow the same tracks in both.
            </p>
          </>
        )}
      </div>
      <button onClick={retry}>{answer ? 'Try again' : 'Restart'}</button>
    </article>
  );
}
