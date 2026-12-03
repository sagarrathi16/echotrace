import * as Accordion from '@radix-ui/react-accordion';
import { Braces, FileJson, Plus, Terminal } from 'lucide-react';
import { memo } from 'react';
import { Marquee, Reveal, Ticker, WaveEdge } from './ui';

/* ------------------------------------------------------------------ keyboard, numbers, formats */

const KEYMAP: ReadonlyArray<{ keys: string[]; what: string }> = [
  { keys: ['B'], what: 'Blindfold mode. Hides the code so you can find the bug by ear, then shows the culprit line.' },
  { keys: ['S'], what: 'Spoken summaries on or off. They start off, so EchoTrace never talks over your screen reader.' },
  { keys: ['M'], what: 'Mute all sound.' },
  { keys: ['Ctrl', 'Enter'], what: 'Run the code you are editing.' },
  { keys: ['Arrow keys'], what: 'Walk the call tree. Right opens a branch, left closes it.' },
  { keys: ['Alt', 'Down arrow'], what: 'Jump straight to the next hotspot.' },
  { keys: ['Ctrl', 'K'], what: 'Search the page and run any action.' },
];

const READS = [
  { icon: <FileJson size={18} aria-hidden="true" />, text: 'V8 .cpuprofile' },
  { icon: <FileJson size={18} aria-hidden="true" />, text: 'Chrome Trace JSON' },
  { icon: <Terminal size={18} aria-hidden="true" />, text: 'Node stack traces' },
  { icon: <Terminal size={18} aria-hidden="true" />, text: 'Python tracebacks' },
  { icon: <Terminal size={18} aria-hidden="true" />, text: 'Vitest failures' },
  { icon: <Terminal size={18} aria-hidden="true" />, text: 'Pytest failures' },
  { icon: <Braces size={18} aria-hidden="true" />, text: 'JavaScript' },
  { icon: <Braces size={18} aria-hidden="true" />, text: 'TypeScript' },
  { icon: <Braces size={18} aria-hidden="true" />, text: 'Python' },
];

function KeysView() {
  return (
    <section id="keys" className="band band-light" aria-labelledby="keys-title">
      <WaveEdge />
      <div className="wrap">
        <div className="keys-grid">
          <div className="section-head">
            <Reveal>
              <h2 id="keys-title">Everything works without a mouse.</h2>
            </Reveal>
            <Reveal delay={0.08}>
              <p>EchoTrace was built keyboard-first. Inside the workspace these keys work everywhere, except while you are typing in the code box. Ctrl K works on every page.</p>
              <p>
                Using NVDA or JAWS? In browse mode the screen reader takes single letters first, so press B, S and M while the call tree has focus, or use Ctrl K.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <dl className="keymap">
              {KEYMAP.map((k) => (
                <div key={k.keys.join('+')}>
                  <dt>
                    {k.keys.map((key) => (
                      <kbd className="key" key={key}>
                        {key}
                      </kbd>
                    ))}
                  </dt>
                  <dd>{k.what}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <ul className="stats" aria-label="Safety limits and privacy">
          <li className="stat">
            <span className="stat-num">
              <Ticker to={5000} />
            </span>
            <span className="stat-label">steps before a runaway program is stopped</span>
          </li>
          <li className="stat">
            <span className="stat-num">
              <Ticker to={2500} suffix=" ms" />
            </span>
            <span className="stat-label">the longest any run may take</span>
          </li>
          <li className="stat">
            <span className="stat-num">
              <Ticker to={5} suffix=" MB" />
            </span>
            <span className="stat-label">the largest performance file you can drop in</span>
          </li>
          <li className="stat">
            <span className="stat-num">
              <Ticker to={0} suffix=" bytes" />
            </span>
            <span className="stat-label">of your code sent anywhere</span>
          </li>
        </ul>

        <div className="reads">
          <h3 id="reads-title">What it reads</h3>
          <Marquee items={READS} label="Formats and languages EchoTrace reads" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */

const FAQ = [
  {
    q: 'Is my code sent anywhere?',
    a: 'No. Everything runs in your browser. The only outside file the page ever loads is the Python runtime, from a public CDN, and only so that Python can run.',
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. Open the page and press a button. JavaScript and TypeScript run instantly. Python takes a few seconds the first time while its engine warms up in the background.',
  },
  {
    q: 'What if my program never finishes?',
    a: 'EchoTrace stops it after 5,000 steps or 2.5 seconds, whichever comes first, plays a falling chime, and tells you which function was running.',
  },
  {
    q: 'Can I use it with a screen reader?',
    a: 'Yes, that is who it was built for. After a run, Go to the culprit puts keyboard focus on the problem row of the call tree, a real tree grid whose rows read out the function, its line and whether it is a hotspot, followed by that line of code. While a sound plays, EchoTrace says only what is playing, then gives the result when the sound ends, so it never talks over what you are listening to. Its own spoken voice starts off, so it does not compete with your screen reader either.',
  },
  {
    q: 'Why use sound at all?',
    a: 'Hearing is fast. A rhythm or a change of pitch registers in under a second, before you have read anything. The radar and the text tree say the same thing, so nothing is sound-only.',
  },
  {
    q: 'What is the bugfix.md file?',
    a: 'A short plan written for Kiro. It says what is wrong now, what should be true instead, and what must keep working. After a run, press Export bugfix.md and give it to Kiro.',
  },
] as const;

function FaqView() {
  return (
    <section id="faq" className="band" aria-labelledby="faq-title">
      <WaveEdge />
      <div className="wrap faq-grid">
        <div className="section-head">
          <Reveal>
            <h2 id="faq-title">Questions people ask.</h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p>Not answered here? The demo above answers most of them by doing.</p>
          </Reveal>
        </div>
        <Accordion.Root type="single" collapsible className="faq-list">
          {FAQ.map((f) => (
            <Accordion.Item key={f.q} value={f.q} className="faq-item">
              <Accordion.Header>
                <Accordion.Trigger className="faq-trigger">
                  {f.q}
                  <Plus size={26} aria-hidden="true" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="faq-content">
                <div>{f.a}</div>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ footer */

function SiteFooterView() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <p className="footer-big">Hear it before you read it.</p>
            <p className="footer-note">EchoTrace is free and open source. It runs entirely in your browser and has no accounts, no tracking and no server.</p>
          </div>
          <ul className="footer-links">
            <li>
              <a href="https://github.com/sagarrathi16/echotrace" rel="noopener noreferrer">
                Source on GitHub
              </a>
            </li>
            <li>
              <a href="https://github.com/sagarrathi16/echotrace/blob/main/LICENSE" rel="noopener noreferrer">
                MIT license
              </a>
            </li>
            <li>
              <a href="https://kiro.dev" rel="noopener noreferrer">
                Built with Kiro
              </a>
            </li>
          </ul>
        </div>
        <p className="footer-fine">Made for Kiroween 2026.</p>
      </div>
    </footer>
  );
}

export const Keys = memo(KeysView);
export const Faq = memo(FaqView);
export const SiteFooter = memo(SiteFooterView);
