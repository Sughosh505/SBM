import { clsx } from 'clsx';
import { animate, useMotionValue, useReducedMotion, type AnimationPlaybackControls } from 'motion/react';
import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import { rulerEnd, rulerStart, rulerTick } from '@/native/haptics';
import { TONE, type Tone } from './tone';

/** How a tape is drawn. All counts are in steps. */
export interface Tape {
  step: number;
  /** Pixels between two steps. */
  gap: number;
  tickEvery: number;
  labelEvery: number;
  label: (value: number) => string;
}

interface Props {
  name: string;
  value: number;
  /** The value in words, read aloud. */
  valueText: string;
  min: number;
  max: number;
  tape: Tape;
  tone: Tone;
  onChange: (value: number) => void;
  className?: string;
}

const tidy = (n: number) => Number(n.toFixed(3));

/**
 * A measuring tape: drag it or flick it. A real range input sits inside, so the keyboard and screen
 * readers work it like any other slider.
 */
export function Ruler({ name, value, valueText, min, max, tape, tone, onChange, className }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const position = useMotionValue(value / tape.step);
  const moving = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef<{ x: number; from: number; moved: boolean; trail: { t: number; p: number }[] } | null>(null);
  const last = useRef(value);
  const still = useReducedMotion();
  const lo = min / tape.step;
  const hi = max / tape.step;

  useEffect(() => {
    const el = canvas.current!;
    // Asking the page for sizes and colours is slow, so it is done once and not for every frame.
    let look: Look | null = null;
    const paint = () => look && drawTape(look, position.get(), tape, lo, hi);
    const watch = new ResizeObserver(() => {
      const scale = window.devicePixelRatio || 1;
      el.width = Math.round(el.clientWidth * scale);
      el.height = Math.round(el.clientHeight * scale);
      look = lookOf(el);
      paint();
    });
    watch.observe(el);
    const stop = position.on('change', paint);
    let gone = false;
    document.fonts?.ready.then(() => !gone && paint());
    return () => {
      gone = true;
      watch.disconnect();
      stop();
    };
  }, [position, tape, lo, hi]);

  // A change from outside, such as the plus button, slides the tape to it.
  useEffect(() => {
    if (value === last.current) return;
    last.current = value;
    moving.current?.stop();
    const to = value / tape.step;
    if (still) position.set(to);
    else moving.current = animate(position, to, { type: 'spring', stiffness: 420, damping: 40 });
  }, [value, position, still, tape.step]);

  useEffect(() => () => moving.current?.stop(), []);

  const settle = useCallback(
    (at: number) => {
      const next = tidy(Math.min(hi, Math.max(lo, Math.round(at))) * tape.step);
      if (next === last.current) return;
      last.current = next;
      rulerTick();
      onChange(next);
    },
    [hi, lo, onChange, tape.step],
  );

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    moving.current?.stop();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, from: position.get(), moved: false, trail: [{ t: e.timeStamp, p: position.get() }] };
    rulerStart();
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 3) return;
    d.moved = true;
    let at = d.from - dx / tape.gap;
    // Past either end the tape gives a little and springs back.
    if (at < lo) at = lo - (lo - at) * 0.3;
    if (at > hi) at = hi + (at - hi) * 0.3;
    d.trail = [...d.trail.filter((s) => e.timeStamp - s.t < 90), { t: e.timeStamp, p: at }];
    position.set(at);
    settle(at);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) {
      rulerEnd();
      return;
    }
    const first = d.trail[0]!;
    const end = d.trail.at(-1)!;
    // A finger that stopped before it lifted throws nothing.
    const flicked = e.timeStamp - end.t < 60 && end.t > first.t;
    const velocity = flicked ? ((end.p - first.p) / (end.t - first.t)) * 1000 : 0;
    if (still) {
      position.set(Math.min(hi, Math.max(lo, Math.round(position.get()))));
      rulerEnd();
      return;
    }
    // Motion skips a throw whose end equals its start, so give it any other end. It works out its own.
    moving.current = animate(position, position.get() + 1, {
      type: 'inertia',
      velocity,
      power: 0.28,
      timeConstant: 190,
      restDelta: 0.01,
      min: lo,
      max: hi,
      bounceStiffness: 420,
      bounceDamping: 42,
      modifyTarget: Math.round,
      onUpdate: settle,
      onComplete: rulerEnd,
    });
  };

  return (
    <div
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      style={{ touchAction: 'pan-y' }}
      className={clsx(
        'relative h-20 cursor-grab rounded-field outline-offset-3 active:cursor-grabbing has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-text',
        className,
      )}
    >
      <input
        type="range"
        className="sr-only"
        aria-label={name}
        aria-valuetext={valueText}
        min={min}
        max={max}
        step={tape.step}
        value={value}
        onChange={(e) => onChange(tidy(Number(e.target.value)))}
      />
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full font-mono text-sm" />
      <span aria-hidden className={clsx('absolute top-0 left-1/2 -ml-0.5 h-12 w-1 rounded-full', TONE[tone].fill)} />
    </div>
  );
}

interface Look {
  ctx: CanvasRenderingContext2D;
  scale: number;
  width: number;
  height: number;
  strong: string;
  quiet: string;
  font: string;
}

function lookOf(el: HTMLCanvasElement): Look | null {
  const ctx = el.getContext('2d');
  const { clientWidth: width, clientHeight: height } = el;
  if (!ctx || !width) return null;
  const style = getComputedStyle(el);
  return {
    ctx,
    scale: el.width / width,
    width,
    height,
    strong: style.getPropertyValue('--color-text'),
    quiet: style.getPropertyValue('--color-quiet'),
    font: `500 ${style.fontSize} ${style.fontFamily}`,
  };
}

function drawTape({ ctx, scale, width, height, strong, quiet, font }: Look, at: number, tape: Tape, lo: number, hi: number) {
  const middle = width / 2;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const reach = middle / tape.gap;
  const from = Math.max(lo, Math.ceil((at - reach) / tape.tickEvery) * tape.tickEvery);
  const to = Math.min(hi, at + reach);
  for (let i = from; i <= to; i += tape.tickEvery) {
    const x = middle + (i - at) * tape.gap;
    const away = Math.abs(x - middle);
    const labelled = Math.round(i) % tape.labelEvery === 0;
    // Ticks swell as they pass the marker and fade towards the edges.
    const swell = Math.max(0, 1 - away / 34);
    const length = (labelled ? 22 : 12) + swell * 12;
    ctx.globalAlpha = Math.max(0.08, 1 - (away / middle) ** 2);
    ctx.fillStyle = labelled ? strong : quiet;
    ctx.beginPath();
    ctx.roundRect(x - 1, 46 - length, 2, length, 1);
    ctx.fill();
    if (!labelled) continue;
    const text = tape.label(tidy(i * tape.step));
    // A label that would be cut off at the edge is left out.
    if (away + ctx.measureText(text).width / 2 <= middle) ctx.fillText(text, x, 70);
  }
  ctx.globalAlpha = 1;
}
