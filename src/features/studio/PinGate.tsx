import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Delete, LockKeyhole } from 'lucide-react';
import { repo } from '../../data';
import { verifyPin } from '../../services/pin';
import { useApp } from '../../services/appStore';
import { useDocumentTheme } from '../app/useDocumentTheme';
import { BrandMark } from '../../ui/BrandMark';
import { DEMO_PIN } from '../../data/seed/seed';

const MAX_TRIES = 5;
const LOCKOUT_MS = 30_000;

/** Studio is for support workers. A 4-digit PIN (PBKDF2-hashed) keeps settings safe from accidental taps. */
export function PinGate({ children }: { children: ReactNode }) {
  const unlocked = useApp((s) => s.studioUnlocked);
  const unlock = useApp((s) => s.unlockStudio);
  const theme = useApp((s) => s.studioTheme);
  useDocumentTheme({ mode: 'studio', theme });
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [checking, setChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!unlocked) document.title = 'Support worker sign-in, StepWise';
  }, [unlocked]);

  if (unlocked) return <>{children}</>;

  const submit = async (value: string, e?: FormEvent) => {
    e?.preventDefault();
    if (Date.now() < lockedUntil) return;
    if (!/^\d{4}$/.test(value)) {
      setError('Enter all 4 numbers.');
      return;
    }
    setChecking(true);
    const worker = await repo.getWorker();
    const ok = worker ? await verifyPin(value, worker.pinSalt, worker.pinHash) : false;
    setChecking(false);
    if (ok) {
      unlock();
      return;
    }
    const n = tries + 1;
    setTries(n);
    setPin('');
    if (n >= MAX_TRIES) {
      setLockedUntil(Date.now() + LOCKOUT_MS);
      setTries(0);
      setError('That PIN was wrong 5 times. Wait 30 seconds, then try again.');
      setTimeout(() => setError(''), LOCKOUT_MS);
    } else {
      setError(`That PIN did not match. ${MAX_TRIES - n} tries left.`);
    }
    inputRef.current?.focus();
  };

  const press = (d: string) => {
    const next = (pin + d).slice(0, 4);
    setPin(next);
    setError('');
    if (next.length === 4) void submit(next);
  };

  const locked = Date.now() < lockedUntil;

  return (
    <div className="gate">
      <Link to="/" className="btn btn-quiet btn-sm gate-back">
        <ArrowLeft aria-hidden="true" />
        Back to Today
      </Link>
      <main id="main" className="gate-card card">
        <BrandMark className="gate-mark" />
        <h1>Studio</h1>
        <p className="gate-lead">For support workers. Enter your 4-number PIN.</p>
        <form onSubmit={(e) => void submit(pin, e)} className="gate-form">
          <label htmlFor="pin" className="visually-hidden">PIN</label>
          <div className="pin-dots" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={i < pin.length ? 'pin-dot filled' : 'pin-dot'} />
            ))}
          </div>
          <input
            ref={inputRef}
            id="pin"
            className="pin-input"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            pattern="\d{4}"
            maxLength={4}
            value={pin}
            disabled={locked || checking}
            aria-invalid={error ? true : undefined}
            aria-describedby="pin-error pin-demo"
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '').slice(0, 4);
              setPin(v);
              setError('');
              if (v.length === 4) void submit(v);
            }}
            autoFocus
          />
          <p id="pin-error" className="field-error gate-error" role="alert">
            {error}
          </p>
          <div className="keypad" role="group" aria-label="Number pad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button type="button" key={d} className="btn btn-secondary key" onClick={() => press(d)} disabled={locked || checking}>
                {d}
              </button>
            ))}
            <button type="button" className="btn btn-quiet key" onClick={() => setPin(pin.slice(0, -1))} disabled={locked || checking || !pin} aria-label="Delete last number">
              <Delete aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-secondary key" onClick={() => press('0')} disabled={locked || checking}>
              0
            </button>
            <button type="submit" className="btn btn-primary key" disabled={locked || checking || pin.length < 4} aria-label="Unlock">
              <LockKeyhole aria-hidden="true" />
            </button>
          </div>
        </form>
        <p id="pin-demo" className="gate-demo">
          Demo PIN: <strong>{DEMO_PIN}</strong>
        </p>
      </main>
    </div>
  );
}
