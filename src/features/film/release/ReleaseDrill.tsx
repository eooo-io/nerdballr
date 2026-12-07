import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlayerToken } from '@/components/field/PlayerToken';
import {
  assess,
  flight,
  frame,
  lastRelease,
  targets,
  type Target,
} from './timing';
import '../film.css';
import './release.css';

const roles = { QB: 'QB', H: 'WR', C: 'WR', CB: 'CB', S: 'S' } as const;
const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

export function ReleaseDrill() {
  const [target, setTarget] = useState<Target>('C');
  const [time, seek] = useState(0);
  const [playing, play] = useState(false);
  const [release, setRelease] = useState<number | null>(null);
  const [speed, setSpeed] = useState(() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.5 : 1,
  );
  const anchor = useRef({ time: 0, now: 0 });
  const route = targets[target];
  const end =
    release === null
      ? lastRelease
      : Math.max(route.defenderAt, release + flight);
  const { positions, ball, window } = frame(target, time, release);
  const result =
    release !== null && time >= release + flight
      ? assess(target, release)
      : null;

  useEffect(() => {
    if (!playing) return;
    let id: number;
    function tick(now: number) {
      const elapsed = Math.round(
        anchor.current.time + Math.max(0, now - anchor.current.now) * speed,
      );
      seek(Math.min(elapsed, end));
      if (elapsed >= end) play(false);
      else id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, speed, end]);

  function start() {
    anchor.current = { time, now: performance.now() };
    play(true);
  }
  function reset() {
    play(false);
    setRelease(null);
    seek(0);
  }
  function throwBall() {
    if (release !== null) return;
    setRelease(time);
    start();
  }
  return (
    <article className="film release-drill">
      <Link to="/film-room">← Film Room</Link>
      <header>
        <small>SMASH / COVER 2</small>
        <h1>Time the throw</h1>
        <p>
          Pick a receiver and start the snap. Release when you think the ball
          can reach the marked spot between the receiver and the defender.
        </p>
      </header>
      <section aria-label="Throw setup">
        <label>
          Receiver{' '}
          <select
            value={target}
            disabled={release !== null}
            onChange={(e) => setTarget(e.target.value as Target)}
          >
            <option value="H">H · Outside hitch</option>
            <option value="C">C · Slot corner</option>
          </select>
        </label>
        <label>
          Speed{' '}
          <select
            value={speed}
            onChange={(e) => {
              anchor.current = { time, now: performance.now() };
              setSpeed(Number(e.target.value));
            }}
          >
            <option value={1}>1×</option>
            <option value={0.5}>½×</option>
          </select>
        </label>
      </section>
      <svg
        viewBox="0 0 410 210"
        role="img"
        aria-label={`Smash against a driving flat corner. Target: ${route.route}.`}
      >
        <defs>
          <pattern
            id="release-grid"
            width="60"
            height="210"
            patternUnits="userSpaceOnUse"
          >
            <path d="M46 0V210 M43 185h6" stroke="#456858" fill="none" />
          </pattern>
        </defs>
        <rect width="410" height="210" fill="#122e26" />
        <rect width="410" height="210" fill="url(#release-grid)" />
        <path d="M0 28H410" stroke="#aac4b5" />
        <g stroke="#ebcf7b" strokeDasharray="4 4" fill="none">
          <path d="M106 54H166" />
          <path d="M106 128H220L330 54" />
        </g>
        <circle
          cx={window.x}
          cy={window.y}
          r="22"
          fill="none"
          stroke="#c5fff0"
          strokeWidth="2"
          strokeDasharray="8 3"
        />
        {Object.entries(roles).map(([id, role]) => (
          <PlayerToken
            key={id}
            role={role}
            position={positions[id as keyof typeof roles]}
            label={id}
          />
        ))}
        <ellipse
          data-ball=""
          cx={ball.x}
          cy={ball.y}
          rx="6"
          ry="3.5"
          fill="#8f5438"
          stroke="#fff"
        />
        <text x="12" y="198" fill="#c5fff0" fontSize="10">
          {route.route} catch point · {route.defender} closing
        </text>
      </svg>
      <section aria-label="Throw controls">
        <button
          disabled={time >= end}
          onClick={() => (playing ? play(false) : start())}
        >
          {playing ? 'Pause' : time === 0 ? 'Start snap' : 'Play'}
        </button>
        <button
          className="release-action"
          disabled={release !== null}
          onClick={throwBall}
        >
          Release throw
        </button>
        <button onClick={reset}>Retry</button>
        <span className="release-clock">{seconds(time)}</span>
      </section>
      <label>
        Replay time
        <input
          type="range"
          min="0"
          max={end}
          step="1"
          value={time}
          aria-valuetext={seconds(time)}
          onChange={(e) => {
            play(false);
            seek(Number(e.target.value));
          }}
        />
      </label>
      <div role="status" aria-live="polite">
        {result && release !== null && (
          <div className="release-result">
            <h2>{result}</h2>
            <p>
              {result === 'Early'
                ? 'The ball beat the receiver to the catch point.'
                : result === 'Late'
                  ? `The ${route.defender.toLowerCase()} had already closed the catch window when the ball arrived.`
                  : 'The receiver reached the spot first. The ball arrived before the defender could close.'}
            </p>
            <dl>
              {[
                ['Release', release],
                ['Ball arrival', release + flight],
                ['Receiver ready', route.receiverAt],
                [route.defender, route.defenderAt],
              ].map(([label, ms]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{seconds(Number(ms))}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {time === lastRelease && release === null && (
          <p>
            The snap is paused. Release here, or scrub back to try an earlier
            throw.
          </p>
        )}
      </div>
    </article>
  );
}
