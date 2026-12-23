'use client';

import { Loader2, Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const MAX_SECONDS = 120;
const MIN_MS = 600;
const TOO_SHORT = 'That recording was too short. Tap the mic, speak, then tap again to stop.';
// First format the browser can record wins (Chrome/Firefox: webm/opus, Safari: mp4).
const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

const supported = () =>
  typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined';

const pickMimeType = () => MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || '';

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * Tap-to-talk button: the first tap starts recording, the second tap stops it and hands the
 * audio Blob to onRecorded. Recording also stops by itself after MAX_SECONDS. `busy` shows the
 * transcribing state; errors go to onError.
 * `compact` renders a 44px mic button (for chat composers) that only shows the timer while recording.
 */
export default function VoiceButton({ onRecorded, onError, busy = false, disabled = false, compact = false, className }) {
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false); // waiting for the mic (or the permission prompt)
  const [seconds, setSeconds] = useState(0);
  const rec = useRef(null); // { recorder, stream, chunks, startedAt, timer }
  const alive = useRef(true);
  // Checked after mount: the server can't know, and rendering differently there breaks hydration.
  const [canRecord, setCanRecord] = useState(false);
  useEffect(() => setCanRecord(supported()), []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stop(true);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!canRecord) return null;

  async function start() {
    setStarting(true);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setStarting(false);
      onError?.('Microphone access was blocked. Allow it in your browser, or type your notes instead.');
      return;
    }
    // Left the page while the permission prompt was open.
    if (!alive.current) return stream.getTracks().forEach((t) => t.stop());

    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.start();
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(elapsed);
      if (elapsed >= MAX_SECONDS) stop();
    }, 250);
    rec.current = { recorder, stream, chunks, startedAt, timer };
    onError?.(null);
    setSeconds(0);
    setStarting(false);
    setRecording(true);
  }

  function stop(discard = false) {
    const r = rec.current;
    if (!r) return;
    rec.current = null;
    clearInterval(r.timer);
    if (alive.current) setRecording(false);
    const tooShort = Date.now() - r.startedAt < MIN_MS;
    r.recorder.onstop = () => {
      r.stream.getTracks().forEach((t) => t.stop());
      if (discard) return;
      if (tooShort) return onError?.(TOO_SHORT);
      const type = (r.recorder.mimeType || 'audio/webm').split(';')[0];
      onRecorded(new Blob(r.chunks, { type }));
    };
    if (r.recorder.state !== 'inactive') r.recorder.stop();
  }

  const toggle = () => {
    if (recording) return stop();
    if (disabled || busy || starting) return;
    start();
  };

  const label = busy
    ? 'Transcribing…'
    : recording
      ? `Recording ${clock(seconds)} · tap to stop`
      : starting
        ? 'Starting mic…'
        : 'Tap to record';
  const compactLabel = recording ? clock(seconds) : null;

  return (
    <Button
      type="button"
      size={compact ? 'default' : 'lg'}
      variant="outline"
      // Stays enabled while recording so the second tap can always stop it.
      disabled={!recording && (disabled || busy || starting)}
      aria-pressed={recording}
      aria-label={recording ? `Recording ${clock(seconds)}, tap to stop` : 'Tap to record your notes by voice'}
      onClick={toggle}
      title={compact && !recording && !busy ? 'Tap to record' : undefined}
      className={cn(
        'select-none',
        compact && 'h-11 min-w-11 shrink-0 gap-1.5 px-3 has-[>svg]:px-3',
        recording && 'border-destructive bg-destructive/10 text-destructive hover:bg-destructive/10',
        className
      )}
    >
      {busy || starting ? (
        <Loader2 className="animate-spin" />
      ) : recording ? (
        <span className="relative flex">
          <span className="absolute inset-0 animate-ping rounded-full bg-destructive/40" />
          <Square className="relative fill-current" />
        </span>
      ) : (
        <Mic />
      )}
      {compact ? (
        compactLabel && <span className="tabular-nums">{compactLabel}</span>
      ) : (
        <span className="tabular-nums">{label}</span>
      )}
    </Button>
  );
}
