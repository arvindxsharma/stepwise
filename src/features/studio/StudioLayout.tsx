import { NavLink, Outlet, useNavigate, useParams, Link } from 'react-router';
import { Suspense, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  BarChart3, CalendarDays, Contrast, FileUp, Info, LayoutList, LockKeyhole, Moon, Plus, Settings2, Sun, Tablet, UserRound,
} from 'lucide-react';
import { repo } from '../../data';
import { useRepoQuery } from '../../data/hooks';
import { newId, nowIso } from '../../data/ids';
import { useApp } from '../../services/appStore';
import { ImportError, importActivity, parseActivityExport } from '../../services/exportImport';
import { useDocumentTheme } from '../app/useDocumentTheme';
import { BrandMark } from '../../ui/BrandMark';
import { Segmented } from '../../ui/Controls';
import { MediaImage } from '../../ui/MediaImage';
import { Dialog } from '../../ui/Dialog';
import type { ThemeName } from '../../data/types';

export function StudioLayout() {
  const { clientId = '', activityId } = useParams();
  const navigate = useNavigate();
  const theme = useApp((s) => s.studioTheme);
  const setTheme = useApp((s) => s.setStudioTheme);
  const lock = useApp((s) => s.lockStudio);
  const toast = useApp((s) => s.toast);
  useDocumentTheme({ mode: 'studio', theme });

  const clients = useRepoQuery(() => repo.listClients(), []);
  const activities = useRepoQuery(() => repo.listActivities(clientId), [clientId]);
  const activeClientId = useRepoQuery(() => repo.getMeta<string>('activeClientId'), []);
  const client = clients?.find((c) => c.id === clientId);
  const fileRef = useRef<HTMLInputElement>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (clients && clients.length && !client) navigate(`/studio/c/${clients[0].id}`, { replace: true });
  }, [clients, client, navigate]);

  const createActivity = async () => {
    const id = newId();
    await repo.saveActivity({ id, clientId, title: 'New activity', coverImageId: null, category: 'Home', estMinutes: 5, createdAt: nowIso(), updatedAt: nowIso() });
    await repo.saveStep({ id: newId(), activityId: id, position: 0, title: '', instruction: '', imageId: null, altText: '', audioId: null, timerSeconds: null, safetyNote: null });
    navigate(`/studio/c/${clientId}/a/${id}?new=1`);
  };

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = parseActivityExport(JSON.parse(await file.text()));
      const a = await importActivity(repo, data, clientId);
      toast({ message: `Imported "${a.title}".` });
      navigate(`/studio/c/${clientId}/a/${a.id}`);
    } catch (err) {
      toast({ message: err instanceof ImportError ? err.message : 'This file could not be read. Choose a .json file exported from StepWise.' }, 9000);
    }
  };

  const addClient = async () => {
    const name = newName.trim();
    if (!name) return;
    const worker = await repo.getWorker();
    const c = await repo.createClient(name, worker!.id);
    setAddOpen(false);
    setNewName('');
    navigate(`/studio/c/${c.id}`);
  };

  const tabs = [
    { to: `/studio/c/${clientId}`, label: 'Activities', icon: LayoutList, end: true },
    { to: `/studio/c/${clientId}/schedule`, label: 'Schedule', icon: CalendarDays },
    { to: `/studio/c/${clientId}/insights`, label: 'Insights', icon: BarChart3 },
    { to: `/studio/c/${clientId}/settings`, label: 'Settings', icon: Settings2 },
  ];

  return (
    <div className="studio">
      <a className="skip-link" href="#studio-main">Skip to content</a>
      <header className="studio-top">
        <Link to={`/studio/c/${clientId}`} className="brand">
          <BrandMark />
          <span>StepWise <span className="brand-sub">Studio</span></span>
        </Link>
        <nav aria-label="Client sections" className="studio-tabs">
          {tabs.map((t) => (
            <NavLink key={t.label} to={t.to} end={t.end} className={({ isActive }) => `studio-tab${isActive || (t.end && activityId) ? ' active' : ''}`}>
              <t.icon aria-hidden="true" />
              {t.label}
            </NavLink>
          ))}
        </nav>
        <div className="studio-top-actions">
          <Segmented<ThemeName>
            legend="Studio theme"
            hideLegend
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: <Sun aria-hidden="true" />, ariaLabel: 'Light theme' },
              { value: 'dark', label: <Moon aria-hidden="true" />, ariaLabel: 'Dark theme' },
              { value: 'contrast', label: <Contrast aria-hidden="true" />, ariaLabel: 'High contrast theme' },
            ]}
          />
          <Link to="/about" className="btn btn-quiet btn-sm">
            <Info aria-hidden="true" />
            About
          </Link>
          <Link to="/" className="btn btn-secondary btn-sm">
            <Tablet aria-hidden="true" />
            Open Today
          </Link>
          <button
            className="btn btn-quiet btn-sm"
            onClick={() => {
              lock();
              navigate('/');
            }}
          >
            <LockKeyhole aria-hidden="true" />
            Lock
          </button>
        </div>
      </header>

      <div className="studio-body">
        <aside className="studio-side" aria-label="Clients and activities">
          <section aria-labelledby="clients-h">
            <div className="side-head">
              <h2 id="clients-h">Clients</h2>
              <button className="btn btn-quiet btn-sm btn-icon" onClick={() => setAddOpen(true)} aria-label="Add a client">
                <Plus aria-hidden="true" />
              </button>
            </div>
            <ul role="list" className="side-list">
              {clients?.map((c) => (
                <li key={c.id}>
                  <NavLink to={`/studio/c/${c.id}`} className={() => `side-item${c.id === clientId ? ' active' : ''}`} aria-current={c.id === clientId ? 'page' : undefined}>
                    <span className="avatar" aria-hidden="true">{c.name.slice(0, 1)}</span>
                    <span className="side-item-text">{c.name}</span>
                    {c.id === activeClientId ? <span className="side-badge" title="Shown on this device"><Tablet aria-hidden="true" /><span className="visually-hidden">, on this device</span></span> : null}
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="acts-h" className="side-acts">
            <div className="side-head">
              <h2 id="acts-h">{client ? `${client.name}’s activities` : 'Activities'}</h2>
            </div>
            <ul role="list" className="side-list">
              {activities?.map((a) => (
                <li key={a.id}>
                  <NavLink to={`/studio/c/${clientId}/a/${a.id}`} className={({ isActive }) => `side-item${isActive ? ' active' : ''}`}>
                    <MediaImage id={a.coverImageId} alt="" decorative className="side-thumb" />
                    <span className="side-item-text">{a.title}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="side-actions">
              <button className="btn btn-primary btn-sm" onClick={() => void createActivity()}>
                <Plus aria-hidden="true" />
                New activity
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
                <FileUp aria-hidden="true" />
                Import
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void onImport(e)} aria-label="Import activity file" />
            </div>
          </section>
        </aside>

        <main id="studio-main" className="studio-main" tabIndex={-1}>
          <Suspense fallback={<div className="studio-pad" aria-busy="true" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} labelledBy="add-client-title">
        <form
          className="dialog-body"
          onSubmit={(e) => {
            e.preventDefault();
            void addClient();
          }}
        >
          <h2 id="add-client-title">
            <UserRound aria-hidden="true" className="inline-icon" /> Add a client
          </h2>
          <div className="field">
            <label htmlFor="client-name">First name</label>
            <input id="client-name" className="input" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus required maxLength={40} />
          </div>
          <div className="dialog-actions">
            <button type="button" className="btn btn-quiet" onClick={() => setAddOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={!newName.trim()}>Add client</button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
