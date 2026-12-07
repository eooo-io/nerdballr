import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlayerToken } from '@/components/field/PlayerToken';
import { QuarterbackView } from './QuarterbackView';
import {
  ball,
  choices,
  decision,
  players,
  read,
  type Reaction,
} from './replay';
import { defenders, evidenceFeedback, type Defender } from './defenderEvidence';
import './film.css';

const roles = { QB: 'QB', H: 'WR', C: 'WR', CB: 'CB', S: 'S' } as const;
const assignments = {
  QB: 'Quarterback · read the flat corner',
  H: 'Outside receiver · hitch',
  C: 'Slot receiver · corner',
  CB: 'Cornerback · defend the flat',
  S: 'Safety · defend the deep half',
};
type Player = keyof typeof roles;
export function FilmRoom() {
  const [t, seek] = useState(0);
  const [playing, play] = useState(false);
  const [speed, rate] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.5 : 1);
  const [reaction, react] = useState<Reaction>('Drive');
  const [late, delay] = useState(false);
  const [mark, setMark] = useState<Defender | null>(null);
  const [answer, choose] = useState('');
  const [focus, select] = useState<Player>('CB');
  const freeze = decision(late);
  const end = freeze + 500;
  const limit = answer ? end : freeze;
  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    let frame: number;
    function tick(now: number) {
      const delta = (now - previous) * speed;
      previous = now;
      seek((value) => Math.min(limit, value + delta));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, limit]);
  useEffect(() => {
    if (t >= limit) play(false);
  }, [limit, t]);
  const positions = players(t, reaction);
  const result = read(reaction, late);
  const football = ball(t, reaction, late);
  const reveal = !!answer && t >= freeze;
  function reset(time = 0) {
    play(false);
    choose('');
    setMark(null);
    seek(time);
  }
  return (
    <article className="film">
      <Link to="/">← Concept library</Link>
      <p><Link to="/film-room/compare-reads">Compare Smash replays →</Link></p>
      <header>
        <small>NERDBALLR / FILM ROOM</small>
        <h1>Smash vs. Cover 2</h1>
        <p>Watch the flat corner. At the freeze, choose your throw.</p>
      </header>
      <section aria-label="Counter Lab">
        <strong>Counter Lab</strong>{' '}
        <label>
          Flat corner{' '}
          <select
            value={reaction}
            onChange={(e) => {
              react(e.target.value as Reaction);
              reset(Math.min(t, freeze));
            }}
          >
            <option>Drive</option>
            <option>Sink</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={late}
            onChange={(e) => {
              delay(e.target.checked);
              reset();
            }}
          />{' '}
          Late read
        </label>
      </section>
      <svg
        viewBox="0 0 410 210"
        aria-label="Smash routes, overhead sideline detail"
      >
        <defs>
          <pattern
            id="yard"
            width="60"
            height="210"
            patternUnits="userSpaceOnUse"
          >
            <path d="M46 0V210 M43 185h6" stroke="#476655" fill="none" />
          </pattern>
        </defs>
        <rect width="410" height="210" fill="#122e26" />
        <rect width="410" height="210" fill="url(#yard)" />
        <path d="M0 28H410" stroke="#aac4b5" />
        <g fill="none" stroke="#ebcf7b" strokeDasharray="4 4">
          <path d="M106 54H166" strokeWidth={focus === 'H' ? 3 : 1} />
          <path d="M106 128H220L330 54" strokeWidth={focus === 'C' ? 3 : 1} />
        </g>
        {Object.entries(roles).map(([key, role]) => {
          const id = key as Player;
          return (
            <g key={id} onClick={() => {
              select(id);
              if (t === freeze && !answer && (id === 'CB' || id === 'S')) setMark(id);
            }}>
              {[3, 2, 1].map((i) => {
                const p = players(Math.max(0, t - i * 100), reaction)[id];
                return (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r="3"
                    fill="white"
                    opacity={(4 - i) * 0.13}
                  />
                );
              })}
              {focus === id && (
                <circle
                  cx={positions[id].x}
                  cy={positions[id].y}
                  r="20"
                  fill="none"
                  stroke="white"
                  strokeDasharray="2 3"
                />
              )}
              <PlayerToken role={role} position={positions[id]} label={id} />
            </g>
          );
        })}
        {t >= freeze && mark && (
          <g pointerEvents="none" aria-label={`Marked defender: ${defenders[mark]}`}>
            <rect x={positions[mark].x - 18} y={positions[mark].y - 17}
              width="36" height="34" rx="3" fill="none" stroke="#fff1bc" strokeWidth="2" />
            <text x={positions[mark].x} y={positions[mark].y - 21} textAnchor="middle"
              fontSize="10" fontWeight="bold" fill="#fff1bc">MARK</text>
          </g>
        )}
        <ellipse
          cx={football.x + 5}
          cy={football.y + 7}
          rx="5"
          ry="3"
          fill="#874d30"
          stroke="#fff"
        />
        {reveal && (
          <g fill="#fff1bc">
            <circle
              cx={result.pick === choices[0] ? 166 : 330}
              cy="54"
              r="21"
              fill="none"
              stroke="currentColor"
              strokeDasharray="3 3"
            />
            <text x="12" y="201" fontSize="11">
              {result.pick} ·{' '}
              {reaction === 'Sink'
                ? 'Under the flat corner'
                : late
                  ? 'Safety closed the window'
                  : 'Over the flat corner'}
            </text>
          </g>
        )}
      </svg>
      <label>
        Focus{' '}
        <select
          value={focus}
          onChange={(e) => select(e.target.value as Player)}
        >
          {Object.entries(assignments).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {t === freeze && <QuarterbackView positions={positions} />}
      <section aria-label="Replay controls">
        <button disabled={t >= limit} onClick={() => play(!playing)}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button onClick={() => reset()}>Restart</button>
        <label>
          Speed{' '}
          <select value={speed} onChange={(e) => rate(Number(e.target.value))}>
            <option value="1">1×</option>
            <option value=".5">½×</option>
          </select>
        </label>
        <output>{(t / 1000).toFixed(2)} s</output>
      </section>
      <input
        aria-label="Replay time"
        type="range"
        min="0"
        max={end}
        step="1"
        value={t}
        onChange={(e) => {
          play(false);
          seek(Math.min(limit, Number(e.target.value)));
        }}
      />
      <Link to="/film-room/release">Practice throw timing →</Link>
      <div className="markers">
        {[
          [0, 'Snap'],
          [1400, 'Break'],
          [freeze, 'Decision'],
          ...(answer && result.pick !== choices[2] ? [[end, 'Arrival']] : []),
        ].map(([time, label]) => (
          <button
            key={label}
            onClick={() => {
              play(false);
              seek(Number(time));
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {t >= freeze && (
        <section aria-label="Decision">
          <h2>Make the read</h2>
          <fieldset className="w-full" disabled={!!answer}>
            <legend>Which defender informed your read? (optional)</legend>
            {(Object.entries(defenders) as [Defender, string][]).map(([id, name]) => (
              <label key={id} className="inline-flex min-h-11 items-center gap-2 pr-4">
                <input type="radio" name="evidence" checked={mark === id}
                  onChange={() => { setMark(id); select(id); }} />
                {name}
              </label>
            ))}
          </fieldset>
          {choices.map((p) => (
            <button disabled={!!answer} key={p} onClick={() => choose(p)}>
              {p}
            </button>
          ))}
          {reveal && (
            <p role="status">
              {answer === result.pick ? 'Correct.' : `You chose “${answer}”.`}{' '}
              {result.why}
              {mark && <span className="block">{evidenceFeedback(mark, reaction, late)}</span>}
            </p>
          )}
        </section>
      )}
      <Link to="/film-room/mesh">Read outside zone vs. play-action boot →</Link>
      </article>
  );
}
