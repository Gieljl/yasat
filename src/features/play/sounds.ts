/**
 * The sounds of the game against the bots: short tones made on the spot, so
 * there is nothing to download.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useAppSelector } from '../../app/hooks';
import type { RootState } from '../../app/store';
import { selectPlayHumanId, selectPlayLastEvents, selectPlayLastRoundResult } from './playSlice';
import type { PerPlayerRoundResult } from './engine/scoring';

export type PlaySound = 'discard' | 'draw' | 'yasat' | 'roundGood' | 'roundBad' | 'win' | 'lose';

/** Frequency in Hz, start and length in seconds. */
type Note = [frequency: number, start: number, length: number];

const NOTES: Record<Exclude<PlaySound, 'discard' | 'draw'>, Note[]> = {
  yasat: [[523, 0, 0.12], [784, 0.1, 0.3]],
  roundGood: [[659, 0, 0.12], [880, 0.1, 0.25]],
  roundBad: [[330, 0, 0.16], [247, 0.14, 0.3]],
  win: [[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.14], [1047, 0.36, 0.5]],
  lose: [[392, 0, 0.18], [330, 0.17, 0.18], [262, 0.34, 0.45]],
};
const VOLUME = 0.16;

let context: AudioContext | null = null;

/** Browsers allow sound only after a tap; iOS stops it again in the background. */
function unlock() {
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') void context.resume().catch(() => {});
  } catch {
    /* no Web Audio: a silent game */
  }
}

/** A short rustle, for a card on the table. */
function rustle(ctx: AudioContext, frequency: number) {
  const length = 0.07;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  const gain = ctx.createGain();
  gain.gain.value = VOLUME * 3;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

function tone(ctx: AudioContext, [frequency, start, length]: Note) {
  const from = ctx.currentTime + start;
  const oscillator = ctx.createOscillator();
  oscillator.type = 'triangle';
  oscillator.frequency.value = frequency;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(VOLUME, from + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, from + length);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(from);
  oscillator.stop(from + length);
}

export function playSound(sound: PlaySound) {
  if (context?.state !== 'running') return;
  if (sound === 'discard') rustle(context, 1400);
  else if (sound === 'draw') rustle(context, 2600);
  else for (const note of NOTES[sound]) tone(context, note);
}

/** How a round went for a player, or null when nothing special happened. */
export function roundSound(result: PerPlayerRoundResult | undefined): PlaySound | null {
  const events = result?.events ?? [];
  if (events.includes('owned') || events.includes('death')) return 'roundBad';
  if (events.includes('yasat') || events.includes('own')) return 'roundGood';
  return null;
}

/** The Sound switch comes with the settings; without it there is sound. */
export const selectSoundOn = (state: RootState): boolean =>
  (state as { settings?: { sound?: boolean } }).settings?.sound !== false;

/** Plays the sounds of the table while it is on screen. */
export function usePlaySounds() {
  const on = useAppSelector(selectSoundOn);
  const events = useAppSelector(selectPlayLastEvents);
  const result = useAppSelector(selectPlayLastRoundResult);
  const humanId = useAppSelector(selectPlayHumanId);
  const heard = useRef(result);

  useEffect(() => {
    unlock(); // the tap that started the game
    window.addEventListener('click', unlock, true);
    return () => window.removeEventListener('click', unlock, true);
  }, []);

  // Before the table clears the events.
  useLayoutEffect(() => {
    if (!on) return;
    for (const event of events) {
      if (event.type === 'discarded') playSound('discard');
      else if (event.type === 'drewFromDeck' || event.type === 'drewFromDiscard') {
        window.setTimeout(() => playSound('draw'), 160);
      } else if (event.type === 'yasatDeclared') playSound('yasat');
    }
  }, [events, on]);

  useEffect(() => {
    if (heard.current === result) return;
    heard.current = result;
    const sound = roundSound(result?.perPlayer.find((p) => p.playerId === humanId));
    if (!sound || !on) return;
    // After the call, which a round without aces ends at once.
    const timer = window.setTimeout(() => playSound(sound), 450);
    return () => window.clearTimeout(timer);
  }, [result, humanId, on]);
}
