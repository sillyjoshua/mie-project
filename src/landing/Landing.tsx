import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Command,
  Download,
  Grid3X3,
  Layers3,
  LockKeyhole,
  Maximize2,
  Menu,
  MousePointer2,
  Move3D,
  Rotate3D,
  Scaling,
  Shapes,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { PrimitiveIcon } from '../components/PrimitiveIcon'
import { HeroScene } from './HeroScene'
import { PRIMITIVES } from '../editor/types'

function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ '--reveal-delay': `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </div>
  )
}

const toolIcons = [
  { icon: MousePointer2, label: 'Select' },
  { icon: Move3D, label: 'Move' },
  { icon: Rotate3D, label: 'Rotate' },
  { icon: Scaling, label: 'Scale' },
]

const faqs = [
  {
    question: 'Is mie really free?',
    answer:
      'Yes. Every tool on this page is free to use, with no trial timer, no seat count, and no watermark on your exports. It is a small studio built to be useful, not a funnel.',
  },
  {
    question: 'Do I need an account?',
    answer:
      'No. Open the studio and start modeling. There is no sign-up wall and no email capture. Your scene is saved in your browser as you work.',
  },
  {
    question: 'Where are my models stored?',
    answer:
      'In your browser, on your device. mie does not upload your geometry to a server. Use Export whenever you want a durable copy in GLB, STL, or OBJ format.',
  },
  {
    question: 'What can I export?',
    answer:
      'GLB for Blender, Unity, Godot, and the web; STL for 3D printing; OBJ for broader CAD and rendering pipelines. You can also save a clean PNG of the current view.',
  },
  {
    question: 'Can I use what I make commercially?',
    answer:
      'Yes. Your models are yours. Use them in products, games, prints, client work, or anything else. No attribution required.',
  },
  {
    question: 'Does it work on a tablet?',
    answer:
      'The studio runs in any modern browser with WebGL. Desktop is the best place for detailed work, but the interface adapts to smaller screens so you can review and adjust a scene on the go.',
  },
]

export function Landing() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [menuOpen])

  return (
    <div className="landing">
      <div className="landing-ambient" aria-hidden="true">
        <span className="ambient-blob ambient-warm" />
        <span className="ambient-blob ambient-cool" />
      </div>
      <div className="grain" aria-hidden="true" />

      <header className="site-header">
        <nav className="site-nav glass">
          <a href="/" className="site-brand" aria-label="mie home">
            <Logo />
          </a>
          <div className="site-links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#free">Free forever</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="site-actions">
            <ThemeToggle />
            <a href="/app" className="primary-button compact">
              Open studio
              <ArrowUpRight size={14} />
            </a>
            <button
              type="button"
              className="icon-button mobile-menu-toggle"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </nav>
        {menuOpen && (
          <div className="mobile-nav-menu glass">
            {[
              ['Features', '#features'],
              ['How it works', '#how'],
              ['Free forever', '#free'],
              ['FAQ', '#faq'],
            ].map(([label, href]) => (
              <a href={href} key={href} onClick={() => setMenuOpen(false)}>
                {label}
                <ArrowUpRight size={14} />
              </a>
            ))}
            <span className="mobile-nav-note">No account. No download. Free forever.</span>
          </div>
        )}
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow hero-eyebrow">
              <span className="eyebrow-dot" />
              A browser-native 3D studio
            </div>
            <h1 className="hero-title">
              Model it
              <br />
              <span className="serif-italic">easy.</span>
            </h1>
            <p className="hero-lede">
              mie is a focused 3D modeling studio for people who want to make something real without fighting their
              software. Shape it, finish it, export it.
            </p>
            <div className="hero-actions">
              <a href="/app" className="primary-button hero-cta">
                Open the studio
                <ArrowRight size={16} />
              </a>
              <a href="#features" className="secondary-button">
                See the toolset
                <ArrowDown size={15} />
              </a>
            </div>
            <div className="hero-proof">
              <span>
                <Check size={13} /> Free forever
              </span>
              <span>
                <Check size={13} /> No account
              </span>
              <span>
                <Check size={13} /> No watermark
              </span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="preview-window glass">
              <div className="preview-titlebar">
                <div className="window-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="preview-document">Chrome study</span>
                <span className="preview-state">
                  <span className="save-dot" />
                  Saved
                </span>
              </div>
              <div className="preview-body">
                <div className="preview-rail" aria-hidden="true">
                  {toolIcons.map(({ icon: Icon, label }, index) => (
                    <span className={`preview-tool ${index === 1 ? 'is-active' : ''}`} key={label} title={label}>
                      <Icon size={15} />
                    </span>
                  ))}
                  <span className="preview-rail-rule" />
                  <span className="preview-tool">
                    <PlusGlyph />
                  </span>
                </div>
                <div className="preview-canvas">
                  <HeroScene />
                  <span className="preview-axis" aria-hidden="true">
                    <i className="x" /> <i className="y" /> <i className="z" />
                  </span>
                  <div className="preview-viewport-tools glass">
                    <span>Persp</span>
                    <span>Front</span>
                    <span>Top</span>
                  </div>
                </div>
                <div className="preview-inspector" aria-hidden="true">
                  <div className="preview-tabs">
                    <span className="is-active">Object</span>
                    <span>Material</span>
                  </div>
                  <div className="preview-section-label">Transform</div>
                  <div className="preview-vec">
                    <span>Position</span>
                    <div>
                      <i>X</i>
                      <b>0</b>
                      <i>Y</i>
                      <b>1.85</b>
                      <i>Z</i>
                      <b>0</b>
                    </div>
                  </div>
                  <div className="preview-vec">
                    <span>Scale</span>
                    <div>
                      <i>X</i>
                      <b>1</b>
                      <i>Y</i>
                      <b>1</b>
                      <i>Z</i>
                      <b>1</b>
                    </div>
                  </div>
                  <div className="preview-section-label">Surface</div>
                  <div className="preview-color-row">
                    <span className="preview-color" />
                    <span>#E7E4DD</span>
                  </div>
                  <div className="preview-slider">
                    <span>Roughness</span>
                    <b>0.14</b>
                    <i />
                  </div>
                  <div className="preview-slider">
                    <span>Metalness</span>
                    <b>1.00</b>
                    <i />
                  </div>
                </div>
              </div>
              <div className="preview-statusbar" aria-hidden="true">
                <span>2 objects</span>
                <span>6,144 tris</span>
                <span>60 fps</span>
                <span className="preview-status-right">Local workspace</span>
              </div>
            </div>

            <a href="/app" className="float-card float-card-bottom glass">
              <span className="float-icon accent">
                <Maximize2 size={14} />
              </span>
              <span>
                <b>Open this scene</b>
                <small>Start modeling in one click</small>
              </span>
              <ArrowUpRight size={15} className="float-arrow" />
            </a>
            <span className="free-float glass">
              <span className="eyebrow-dot" />
              Free forever
            </span>
          </div>
        </section>

        <section className="proof-strip" aria-label="Product principles">
          <span className="proof-label">A shorter path from idea to object</span>
          <div className="proof-items">
            <span>No downloads</span>
            <span>No account</span>
            <span>No subscription</span>
            <span>No watermark</span>
          </div>
        </section>

        <section className="section features-section" id="features">
          <Reveal>
            <div className="section-heading-block">
              <span className="eyebrow">The toolset</span>
              <h2>
                Everything you need.
                <br />
                <span className="serif-italic">Nothing you don&apos;t.</span>
              </h2>
              <p>
                A small, deliberate set of tools that covers the work: primitives, precise transforms, honest materials,
                and exports that open where you need them.
              </p>
            </div>
          </Reveal>

          <div className="bento-grid">
            <Reveal className="bento-card bento-forms" delay={40}>
              <div className="bento-topline">
                <span className="bento-icon">
                  <Shapes size={17} />
                </span>
                <span className="bento-index">01</span>
              </div>
              <h3>Forms with substance</h3>
              <p>Seven clean primitives, with editable dimensions and rounded edges that catch the light.</p>
              <div className="primitive-row" aria-hidden="true">
                {PRIMITIVES.slice(0, 6).map((primitive) => (
                  <span key={primitive.kind}>
                    <PrimitiveIcon kind={primitive.kind} size={28} />
                  </span>
                ))}
              </div>
            </Reveal>

            <Reveal className="bento-card bento-transform" delay={80}>
              <div className="bento-topline">
                <span className="bento-icon">
                  <Move3D size={17} />
                </span>
                <span className="bento-index">02</span>
              </div>
              <h3>Transform without ceremony</h3>
              <p>Grab a gizmo, type a value, or tap a shortcut. Precision is one keystroke away.</p>
              <div className="key-row" aria-hidden="true">
                <kbd>G</kbd>
                <span>move</span>
                <kbd>R</kbd>
                <span>rotate</span>
                <kbd>S</kbd>
                <span>scale</span>
              </div>
              <div className="gizmo-art" aria-hidden="true">
                <span className="gizmo-axis axis-x" />
                <span className="gizmo-axis axis-y" />
                <span className="gizmo-axis axis-z" />
                <span className="gizmo-dot" />
              </div>
            </Reveal>

            <Reveal className="bento-card bento-materials" delay={120}>
              <div className="bento-topline">
                <span className="bento-icon">
                  <SlidersHorizontal size={17} />
                </span>
                <span className="bento-index">03</span>
              </div>
              <h3>A finish for every idea</h3>
              <p>Clay, chrome, glass, ink, and color. Dial in roughness and metalness until it reads right.</p>
              <div className="material-orbs" aria-hidden="true">
                <span className="material-orb clay" />
                <span className="material-orb chrome" />
                <span className="material-orb glass" />
                <span className="material-orb coral" />
                <span className="material-orb ink" />
              </div>
            </Reveal>

            <Reveal className="bento-card bento-export" delay={160}>
              <div className="bento-topline">
                <span className="bento-icon">
                  <Download size={17} />
                </span>
                <span className="bento-index">04</span>
              </div>
              <h3>Yours to keep</h3>
              <p>Export GLB, STL, or OBJ with a click. No paywall, no watermark, no &quot;upgrade to download&quot;.</p>
              <div className="format-row" aria-hidden="true">
                <span>.GLB</span>
                <span>.STL</span>
                <span>.OBJ</span>
                <span>.PNG</span>
              </div>
            </Reveal>

            <Reveal className="bento-card bento-local" delay={200}>
              <div className="bento-topline">
                <span className="bento-icon">
                  <LockKeyhole size={17} />
                </span>
                <span className="bento-index">05</span>
              </div>
              <h3>Your work stays yours</h3>
              <p>Your scene is saved in your browser and never uploaded. No cloud queue, no account, no tracking pixel.</p>
              <div className="local-art" aria-hidden="true">
                <span className="local-ring" />
                <span className="local-ring local-ring-two" />
                <span className="local-core">
                  <LockKeyhole size={18} />
                </span>
              </div>
            </Reveal>

            <Reveal className="bento-card bento-free" delay={240}>
              <div className="free-card-top">
                <span className="eyebrow eyebrow-inverse">The price</span>
                <span className="free-badge">Forever</span>
              </div>
              <div className="free-price">
                <span>$0</span>
                <small>No card. No trial.</small>
              </div>
              <p>Every feature. Every export. Every update. Free for personal and commercial work.</p>
              <a href="/app" className="light-button">
                Start modeling
                <ArrowRight size={15} />
              </a>
            </Reveal>
          </div>
        </section>

        <section className="section how-section" id="how">
          <Reveal>
            <div className="section-heading-block centered">
              <span className="eyebrow">The process</span>
              <h2>
                Three steps to
                <br />
                <span className="serif-italic">something real.</span>
              </h2>
            </div>
          </Reveal>
          <div className="steps-grid">
            {[
              {
                number: '01',
                title: 'Pick a form',
                copy: 'Start from a cube, sphere, cylinder, cone, torus, knot, or plane. Every dimension stays editable.',
                visual: (
                  <div className="step-visual">
                    <PrimitiveIcon kind="box" size={46} />
                    <span className="step-plus">+</span>
                  </div>
                ),
              },
              {
                number: '02',
                title: 'Push it into shape',
                copy: 'Move, rotate, and scale with a gizmo or exact values. Finish it with a material that fits the idea.',
                visual: (
                  <div className="step-visual step-gizmo">
                    <span className="gizmo-axis axis-x" />
                    <span className="gizmo-axis axis-y" />
                    <span className="gizmo-axis axis-z" />
                    <span className="gizmo-dot" />
                  </div>
                ),
              },
              {
                number: '03',
                title: 'Take it with you',
                copy: 'Export GLB for a game engine, STL for a printer, or OBJ for your existing pipeline. Keep the PNG too.',
                visual: (
                  <div className="step-visual step-export">
                    <span>.GLB</span>
                    <span>.STL</span>
                    <span>.OBJ</span>
                  </div>
                ),
              },
            ].map((step, index) => (
              <Reveal className="step-card" key={step.number} delay={index * 80}>
                <div className="step-number">{step.number}</div>
                {step.visual}
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="section free-section" id="free">
          <Reveal className="free-panel">
            <div className="free-panel-copy">
              <span className="eyebrow">Free forever</span>
              <h2>
                Make things.
                <br />
                <span className="serif-italic">Keep everything.</span>
              </h2>
              <p>
                mie is not a demo with a paywall hiding behind it. The studio is the product. Use it for a weekend
                project or a client deliverable — the price is the same.
              </p>
              <a href="/app" className="primary-button">
                Open the studio
                <ArrowRight size={16} />
              </a>
            </div>
            <div className="free-panel-list">
              {[
                'Unlimited scenes',
                'All primitives and materials',
                'GLB, STL, OBJ, and PNG export',
                'Local autosave',
                'Keyboard-first workflow',
                'Commercial use',
              ].map((item) => (
                <div className="free-list-row" key={item}>
                  <span className="free-check">
                    <Check size={13} />
                  </span>
                  {item}
                </div>
              ))}
              <div className="free-list-note">
                <span className="eyebrow-dot" />
                No account. No credit card. No catch.
              </div>
            </div>
          </Reveal>
        </section>

        <section className="section faq-section" id="faq">
          <div className="faq-layout">
            <Reveal>
              <div className="section-heading-block">
                <span className="eyebrow">Questions</span>
                <h2>
                  Straight
                  <br />
                  <span className="serif-italic">answers.</span>
                </h2>
                <p>If something is still unclear, the studio is the best place to find out.</p>
                <a href="/app" className="text-link">
                  Open the studio
                  <ArrowUpRight size={14} />
                </a>
              </div>
            </Reveal>
            <div className="faq-list">
              {faqs.map((faq, index) => (
                <Reveal key={faq.question} delay={index * 35}>
                  <div className={`faq-item ${openFaq === index ? 'is-open' : ''}`}>
                    <button
                      type="button"
                      className="faq-question"
                      onClick={() => setOpenFaq(openFaq === index ? null : index)}
                      aria-expanded={openFaq === index}
                    >
                      <span>{faq.question}</span>
                      <ChevronDown size={17} className="faq-chevron" />
                    </button>
                    <div className="faq-answer">
                      <div>
                        <p>{faq.answer}</p>
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="final-cta">
          <Reveal className="final-cta-inner">
            <span className="final-mark" aria-hidden="true">
              <Logo compact />
            </span>
            <h2>
              Ready when you are.
              <br />
              <span className="serif-italic">Model it easy.</span>
            </h2>
            <a href="/app" className="primary-button large">
              Open the studio
              <ArrowRight size={17} />
            </a>
            <div className="final-meta">
              <span>
                <Command size={13} /> No download
              </span>
              <span>
                <Grid3X3 size={13} /> Runs in your browser
              </span>
              <span>
                <Layers3 size={13} /> Free forever
              </span>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-top">
          <a href="/" className="site-brand">
            <Logo />
          </a>
          <p>A small 3D studio for making real things.</p>
          <a href="/app" className="primary-button compact">
            Open studio
            <ArrowUpRight size={14} />
          </a>
        </div>
        <div className="footer-bottom">
          <span>© 2026 mie. Free forever.</span>
          <div className="footer-links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
            <a href="/app">Studio</a>
          </div>
          <span className="footer-note">Built for the browser. No uploads.</span>
        </div>
      </footer>
    </div>
  )
}

function PlusGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <path d="M8 3.5v9M3.5 8h9" />
    </svg>
  )
}
