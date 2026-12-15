import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { STORIES } from './stories';
import { BrandMark } from '../../ui/BrandMark';
import { useDocumentTheme } from '../app/useDocumentTheme';
import { useApp } from '../../services/appStore';

export function AboutPage() {
  const theme = useApp((s) => s.studioTheme);
  useDocumentTheme({ mode: 'studio', theme });
  useEffect(() => {
    document.title = 'About StepWise';
  }, []);
  return (
    <div className="about">
      <header className="about-top">
        <Link to="/studio" className="btn btn-quiet btn-sm">
          <ArrowLeft aria-hidden="true" />
          Back to Studio
        </Link>
      </header>
      <main id="main" className="about-main">
        <div className="about-intro">
          <BrandMark className="about-mark" />
          <h1>About StepWise</h1>
          <p>
            StepWise guides people with memory or planning challenges through everyday activities, one calm step at a time.
            Support workers build each guide from their own photos and voice, schedule it, and see where a step is hard.
            Everything stays on this device and works with no internet.
          </p>
          <dl className="about-personas">
            <div>
              <dt>Maya, 34</dt>
              <dd>Lives with memory and planning challenges after a brain injury. Uses a tablet on the kitchen counter, sometimes with one hand.</dd>
            </div>
            <div>
              <dt>Sam, 41</dt>
              <dd>Support worker for six people. Needs to build a guide in under five minutes and see where people get stuck.</dd>
            </div>
          </dl>
        </div>

        <h2 className="about-h2">User stories</h2>
        <ol className="stories" role="list">
          {STORIES.map((s) => (
            <li key={s.id} className="story card">
              <p className="story-id">
                <span className="story-tag">{s.id}</span>
                <span>{s.persona}</span>
                <span className="story-where">{s.where}</span>
              </p>
              <p className="story-text">
                As {s.as}, I want {s.want}, so that {s.soThat}.
              </p>
              <h3 className="visually-hidden">Acceptance criteria for {s.id}</h3>
              <ul className="criteria">
                {s.criteria.map((c, i) => (
                  <li key={i}>
                    <span><b>Given</b> {c.given},</span> <span><b>when</b> {c.when},</span> <span><b>then</b> {c.then}.</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <h2 className="about-h2">Keyboard and switch access</h2>
        <ul className="about-keys">
          <li>In a step, <kbd className="kbd">→</kbd> goes to the next step and <kbd className="kbd">←</kbd> goes back.</li>
          <li>Every control is a real button in a fixed place, so one-switch scanning always finds Back, Hear it again and Done in the same order.</li>
          <li>In the editor, focus a step’s handle, press <kbd className="kbd">Space</kbd>, move with the arrow keys and press <kbd className="kbd">Space</kbd> again to drop.</li>
        </ul>
      </main>
    </div>
  );
}
