import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Bell, KeyRound, RotateCcw, Tablet, Volume2 } from 'lucide-react';
import { repo } from '../../data';
import { useRepoQuery } from '../../data/hooks';
import type { ClientSettings, TextSize, ThemeName } from '../../data/types';
import { useApp } from '../../services/appStore';
import { hashPin, isValidPin, newSalt, verifyPin } from '../../services/pin';
import { notificationPermission, requestNotifications, type NotifyPermission } from '../../services/notifications';
import { speak } from '../../services/speech';
import { seedDemo, DEMO_PIN } from '../../data/seed/seed';
import { Segmented, Switch } from '../../ui/Controls';
import { Dialog } from '../../ui/Dialog';
import { LivePreview } from './LivePreview';

export function SettingsPage() {
  const { clientId = '' } = useParams();
  const navigate = useNavigate();
  const toast = useApp((s) => s.toast);
  const data = useRepoQuery(async () => {
    const client = await repo.getClient(clientId);
    const activities = await repo.listActivities(clientId);
    const steps = activities[0] ? await repo.listSteps(activities[0].id) : [];
    const activeId = await repo.getMeta<string>('activeClientId');
    return { client, sample: activities[0], steps, activeId };
  }, [clientId]);
  const [perm, setPerm] = useState<NotifyPermission>(notificationPermission());
  const [resetOpen, setResetOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);

  useEffect(() => {
    document.title = 'Settings, StepWise Studio';
  }, []);

  if (!data?.client) return <div className="studio-pad" aria-busy="true" />;
  const { client } = data;
  const s = client.settings;
  const set = (patch: Partial<ClientSettings>) => void repo.updateClientSettings(client.id, { ...s, ...patch });

  return (
    <div className="studio-pad settings">
      <div className="page-head">
        <div>
          <h1>Settings for {client.name}</h1>
          <p className="section-sub">Changes save at once and show in the preview.</p>
        </div>
      </div>

      <div className="settings-grid">
        <div className="settings-col">
          <section className="card settings-card" aria-labelledby="see-h">
            <h2 id="see-h">Seeing</h2>
            <Segmented<TextSize> legend="Text size" value={s.textSize} onChange={(textSize) => set({ textSize })} options={[
              { value: 'L', label: 'Large' }, { value: 'XL', label: 'Extra large' }, { value: 'XXL', label: 'Huge' },
            ]} />
            <Segmented<ThemeName> legend="Colours" value={s.theme} onChange={(theme) => set({ theme })} options={[
              { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'contrast', label: 'High contrast' },
            ]} />
            <Switch label="Reduce motion" hint="Turns off all movement, even small fades." checked={s.reduceMotion} onChange={(reduceMotion) => set({ reduceMotion })} />
          </section>

          <section className="card settings-card" aria-labelledby="hear-h">
            <h2 id="hear-h">Hearing</h2>
            <Switch label="Read each step aloud" hint="Plays the voice note, or the device voice if there is none." checked={s.autoPlayAudio} onChange={(autoPlayAudio) => set({ autoPlayAudio })} />
            <div className="field">
              <label htmlFor="rate">Voice speed: {s.speechRate <= 0.75 ? 'slow' : s.speechRate >= 1.05 ? 'quick' : 'calm'}</label>
              <div className="rate-row">
                <input id="rate" type="range" min={0.6} max={1.2} step={0.05} value={s.speechRate} onChange={(e) => set({ speechRate: Number(e.target.value) })} aria-valuetext={`${Math.round(s.speechRate * 100)} percent`} />
                <button className="btn btn-secondary btn-sm" onClick={() => void speak('Put the bread in the toaster.', s.speechRate)}>
                  <Volume2 aria-hidden="true" />
                  Test voice
                </button>
              </div>
            </div>
            <Switch label="Chime when a timer ends" hint="Off by default. No alarms unless chosen." checked={s.timerSound} onChange={(timerSound) => set({ timerSound })} />
          </section>

          <section className="card settings-card" aria-labelledby="steps-h">
            <h2 id="steps-h">Steps</h2>
            <Switch label="Show timers" hint="Hide them if a countdown causes worry." checked={s.showTimer} onChange={(showTimer) => set({ showTimer })} />
            <Switch label="Simple mode" hint="Hides the Back button, for people who find two choices confusing." checked={s.simpleMode} onChange={(simpleMode) => set({ simpleMode })} />
          </section>

          <section className="card settings-card" aria-labelledby="device-h">
            <h2 id="device-h">This device</h2>
            <div className="setting-line">
              <p>
                <Tablet aria-hidden="true" className="inline-icon" />
                {data.activeId === client.id ? <>Today on this device shows <strong>{client.name}</strong>’s day.</> : <>Today on this device shows someone else’s day.</>}
              </p>
              {data.activeId !== client.id ? (
                <button className="btn btn-secondary btn-sm" onClick={async () => { await repo.setMeta('activeClientId', client.id); toast({ message: `This device now shows ${client.name}’s day.` }); }}>
                  Use for {client.name}
                </button>
              ) : null}
            </div>
            <div className="setting-line">
              <div>
                <p><Bell aria-hidden="true" className="inline-icon" /><strong>Reminders when StepWise is closed</strong></p>
                <p className="field-hint">
                  {perm === 'granted' ? 'On. A small message will show on this device when an activity is due.'
                    : perm === 'denied' ? 'Blocked in this browser. Allow notifications for this site in the browser settings to turn them on.'
                    : perm === 'unsupported' ? 'This browser cannot show notifications. Reminders still show inside StepWise.'
                    : 'The browser will ask if StepWise may show notifications. Choose Allow. Reminders always show inside StepWise too.'}
                </p>
              </div>
              {perm === 'default' ? (
                <button className="btn btn-primary btn-sm" onClick={async () => setPerm(await requestNotifications())}>
                  Turn on reminders
                </button>
              ) : null}
            </div>
          </section>

          <ChangePin />

          <section className="card settings-card" aria-labelledby="demo-h">
            <h2 id="demo-h">Demo mode</h2>
            <p className="field-hint">Puts back the three sample activities, sample clients and two weeks of history. Everything else on this device is removed. The PIN goes back to {DEMO_PIN}.</p>
            <div>
              <button className="btn btn-danger btn-sm" onClick={() => setResetOpen(true)}>
                <RotateCcw aria-hidden="true" />
                Reset demo data
              </button>
            </div>
          </section>
        </div>

        {data.sample && data.steps.length ? (
          <aside className="settings-preview" aria-label="Preview">
            <LivePreview activityTitle={data.sample.title} steps={data.steps} index={Math.min(previewIndex, data.steps.length - 1)} onIndex={setPreviewIndex} settings={s} />
          </aside>
        ) : null}
      </div>

      <Dialog open={resetOpen} onClose={() => setResetOpen(false)} labelledBy="reset-h" describedBy="reset-d">
        <div className="dialog-body">
          <h2 id="reset-h">Reset demo data?</h2>
          <p id="reset-d">All clients, activities, photos, voice notes and history on this device will be replaced with the demo set. This cannot be undone.</p>
          <div className="dialog-actions">
            <button className="btn btn-quiet" onClick={() => setResetOpen(false)} autoFocus>Keep my data</button>
            <button
              className="btn btn-danger"
              onClick={async () => {
                const { clientId: id } = await seedDemo(repo);
                setResetOpen(false);
                toast({ message: 'Demo data is back.' });
                navigate(`/studio/c/${id}`);
              }}
            >
              <RotateCcw aria-hidden="true" />
              Reset demo data
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function ChangePin() {
  const toast = useApp((s) => s.toast);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const save = async () => {
    const worker = await repo.getWorker();
    if (!worker) return;
    if (!(await verifyPin(current, worker.pinSalt, worker.pinHash))) return setError('The current PIN is not right.');
    if (!isValidPin(next)) return setError('The new PIN must be 4 numbers.');
    if (next !== again) return setError('The two new PINs are different.');
    const salt = newSalt();
    await repo.saveWorker({ ...worker, pinSalt: salt, pinHash: await hashPin(next, salt) });
    setCurrent(''); setNext(''); setAgain(''); setError('');
    toast({ message: 'PIN changed.' });
  };
  const pinInput = (id: string, label: string, value: string, set: (v: string) => void) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="input" type="password" inputMode="numeric" maxLength={4} autoComplete="off" value={value} onChange={(e) => { set(e.target.value.replace(/\D/g, '')); setError(''); }} />
    </div>
  );
  return (
    <form className="card settings-card" aria-labelledby="pin-h" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2 id="pin-h">Studio PIN</h2>
      <div className="field-row three">
        {pinInput('pin-cur', 'Current PIN', current, setCurrent)}
        {pinInput('pin-new', 'New PIN', next, setNext)}
        {pinInput('pin-again', 'New PIN again', again, setAgain)}
      </div>
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      <div>
        <button className="btn btn-secondary btn-sm" disabled={!current || !next || !again}>
          <KeyRound aria-hidden="true" />
          Change PIN
        </button>
      </div>
    </form>
  );
}
