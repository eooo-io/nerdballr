import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlayerToken } from '@/components/field/PlayerToken';
import {
  assessMark,
  firstDifference,
  frameAt,
  frameMs,
  lastFrame,
  pairedPlays,
  type Play,
} from './scenario';
import '../film.css';
import './mesh.css';

function stamp(frame: number) {
  return ((frame * frameMs) / 1000).toFixed(1) + ' s';
}

function MeshField({
  play,
  frame,
  clip,
  reveal,
}: {
  play: Play;
  frame: number;
  clip: string;
  reveal: boolean;
}) {
  const { qb, rb, ball, lineShift } = frameAt(play, frame);
  return (
    <figure>
      <figcaption>
        Clip {clip}
        {reveal && <strong>{play}</strong>}
      </figcaption>
      <svg
        viewBox="0 0 370 235"
        role="img"
        aria-label={`Clip ${clip} at ${stamp(frame)}`}
      >
        <path d="M0 42H370 M0 152H370 M0 206H370" stroke="#446152" />
        <path d="M0 98H370" stroke="#a5c7ac" strokeDasharray="5 5" />
        <text x="8" y="91" fill="#c8dbca" fontSize="10">
          LOS
        </text>
        {[-2, -1, 0, 1, 2].map((offset) => (
          <g
            key={offset}
            transform={`translate(${180 + 31 * offset + lineShift} ${100 - lineShift / 2}) scale(.65)`}
          >
            <PlayerToken
              position={{ x: 0, y: 0 }}
              role="OL"
              label={offset === 0 ? 'C' : undefined}
            />
          </g>
        ))}
        <PlayerToken role="DL" position={{ x: 96, y: 73 }} label="E" />
        <text x="96" y="44" textAnchor="middle" fill="#f9e7a1" fontSize="11">
          YOUR EDGE
        </text>
        <PlayerToken role="QB" position={qb} label="QB" />
        <PlayerToken role="RB" position={rb} label="RB" />
        {ball && (
          <ellipse
            cx={ball.x}
            cy={ball.y}
            rx="6"
            ry="4"
            fill="#934e27"
            stroke="#fff"
            strokeWidth="2"
          />
        )}
      </svg>
    </figure>
  );
}

export function MeshDrill() {
  const [frame, setFrame] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [swapped, setSwapped] = useState(false);
  const [mark, setMark] = useState<number | null>(null);
  const [guess, setGuess] = useState<Play | null>(null);
  const [submitted, submit] = useState(false);
  const [a, b] = pairedPlays(swapped);
  useEffect(() => {
    if (start === null) return;
    const origin = start;
    let id: number;
    function advance(now: number) {
      const next = Math.min(
        lastFrame,
        Math.max(0, Math.floor((now - origin) / frameMs)),
      );
      setFrame(next);
      if (next === lastFrame) setStart(null);
      else id = requestAnimationFrame(advance);
    }
    id = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(id);
  }, [start]);
  function seek(next: number) {
    setStart(null);
    setFrame(next);
  }
  function retry() {
    seek(0);
    setSwapped(!swapped);
    setMark(null);
    setGuess(null);
    submit(false);
  }

  return (
    <article className="film mesh">
      <Link to="/film-room">← Film Room</Link>
      <header>
        <small>FILM ROOM / BACKSIDE EDGE</small>
        <h1>Read the mesh</h1>
        <p>
          Both clips start with the same run action to your right. As the
          backside edge defender, compare the handoff with the fake. When can
          you first tell them apart?
        </p>
      </header>
      <div className="mesh-pair">
        <MeshField play={a} clip="A" frame={frame} reveal={submitted} />
        <MeshField play={b} clip="B" frame={frame} reveal={submitted} />
      </div>
      <section aria-label="Shared replay controls">
        <button
          onClick={() => {
            if (start !== null) {
              setStart(null);
              return;
            }
            const from = frame === lastFrame ? 0 : frame;
            setFrame(from);
            setStart(performance.now() - from * frameMs);
          }}
        >
          {start !== null ? 'Pause' : frame === lastFrame ? 'Replay' : 'Play'}
        </button>
        <button
          disabled={frame === 0}
          onClick={() => seek(frame - 1)}
          aria-label="Previous frame"
        >
          −1 frame
        </button>
        <button
          disabled={frame === lastFrame}
          onClick={() => seek(frame + 1)}
          aria-label="Next frame"
        >
          +1 frame
        </button>
        <output aria-label="Clip time">{stamp(frame)}</output>
        <input
          aria-label="Scrub both clips"
          type="range"
          min="0"
          max={lastFrame}
          value={frame}
          aria-valuetext={stamp(frame)}
          onChange={(e) => seek(Number(e.target.value))}
        />
      </section>
      <section aria-label="Your read">
        <h2>Where do the plays split?</h2>
        <button
          disabled={submitted}
          onClick={() => {
            setMark(frame);
            setStart(null);
          }}
        >
          Mark this frame
        </button>
        {mark !== null && <span>Marked at {stamp(mark)}</span>}
        <fieldset disabled={submitted}>
          <legend>Which play is clip A?</legend>
          {(['Outside zone', 'Play-action boot'] as const).map((play) => (
            <label key={play}>
              <input
                type="radio"
                name="call"
                checked={guess === play}
                onChange={() => setGuess(play)}
              />{' '}
              {play}
            </label>
          ))}
        </fieldset>
        {!submitted && (
          <button
            disabled={mark === null || guess === null}
            onClick={() => {
              setStart(null);
              submit(true);
            }}
          >
            Check read
          </button>
        )}
      </section>
      {submitted && mark !== null && (
        <section aria-label="Coaching feedback" className="mesh-feedback">
          <p role="status">
            <strong>
              {guess === a ? 'Correct call.' : `Clip A is ${a.toLowerCase()}.`}
            </strong>{' '}
            {assessMark(mark)}
          </p>
          <p>
            At {stamp(firstDifference)}, the ball emerges from the mesh. In the
            zone run the back carries it toward the front side. In the boot the
            quarterback keeps it and widens toward your edge. The line and back
            take the same first steps in both clips.
          </p>
          <button onClick={() => seek(firstDifference)}>
            Show first difference
          </button>
          <button onClick={retry}>Try again</button>
        </section>
      )}
    </article>
  );
}
