import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PublicLayout from '../components/layout/PublicLayout'
import Button from '../components/ui/Button'
import Icon from '../components/ui/Icon'
import Viewfinder from '../components/Viewfinder'
import RiskScale from '../components/RiskScale'

const STEPS = [
  ['photo_camera', 'Take a photo', 'Photograph any sore, blister, crack or red spot on your foot with your phone camera.'],
  ['blur_on', 'See what the AI found', 'Get a risk level, a heatmap of where the AI looked, and plain-language next steps.'],
  ['timeline', 'Track and share', 'Scan again over time to see changes, and download a PDF to show your doctor.'],
]

const FEATURES = [
  ['blur_on', 'AI heatmap', 'See exactly which part of the photo the AI focused on.'],
  ['checklist', 'Clear next steps', 'Every result tells you what to do: keep checking, book a check-up, or get care today.'],
  ['timeline', 'History and trends', 'Your scans are saved to your account, with a risk chart over time.'],
  ['picture_as_pdf', 'Report for your doctor', 'Download a PDF summary of any saved scan.'],
  ['monitor_heart', 'Health check', 'Estimate your general foot-ulcer risk from age, BMI, blood sugar and diabetes duration.'],
  ['forum', 'Care assistant', 'Answers to common foot-care questions: daily checks, footwear, warning signs.'],
]

const FAQS = [
  ['Is UlcerTrace free?', 'Yes. Create an account and start scanning — there is nothing to pay.'],
  ['Does it replace my doctor?',
    'No. UlcerTrace is a screening aid that helps you notice problems early. It does not diagnose. Always show a worrying sore to your doctor or foot-care team, and seek urgent care for fever, spreading redness, a bad smell or severe pain.'],
  ['How accurate is it?',
    'The AI was trained on public collections of foot and wound photos. It can miss an ulcer or flag something harmless, especially with poor lighting or blurry photos. Treat the result as a prompt to look closer, not as a final answer.'],
  ['What makes a good photo?',
    'Bright, even light (daylight is best), the phone about 15–20 cm away, the area filling the frame, in focus, with clean dry skin and no dressing.'],
  ['Who can see my scans?',
    'Only you, through your account. Your photos are only used to improve the AI if you choose to allow it on a result. See the privacy policy for details.'],
  ['Can I delete my data?',
    'Yes. Send a request from the contact page and we will delete your account data.'],
]

/** Product illustration for the hero (not a real patient photo). */
function ExampleResult() {
  return (
    <div className="relative mx-auto w-full max-w-[360px] rounded-[28px] border border-line bg-surface p-4 shadow-lift">
      <Viewfinder tone="white" className="overflow-hidden rounded-2xl bg-panel">
        <div
          aria-hidden="true"
          className="relative aspect-[4/3]"
          style={{ background: 'radial-gradient(120% 90% at 30% 20%, #e9c5a8 0%, #d8a785 45%, #b98466 100%)' }}
        >
          <div className="absolute left-[46%] top-[42%] h-24 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-80 blur-md"
            style={{ background: 'radial-gradient(closest-side, rgba(239,68,68,.95), rgba(250,204,21,.75) 55%, rgba(59,130,246,.35) 80%, transparent)' }} />
          <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">Example</span>
        </div>
      </Viewfinder>
      <div className="px-1 pt-4">
        <p className="text-xs text-ink-3">Example result</p>
        <p className="mt-0.5 flex items-center gap-2 font-display text-lg font-semibold text-warn">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-warn" /> Moderate risk
        </p>
        <div className="mt-3"><RiskScale score={31} /></div>
        <div className="mt-4 rounded-xl bg-brand-soft/70 p-3">
          <p className="text-[13px] font-semibold text-ink">What to do next</p>
          <p className="mt-1 text-[13px] leading-snug text-ink-2">Book a check-up with your doctor or foot-care team.</p>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  const { hash } = useLocation()

  // Links like /#faq from other pages: scroll once the section has rendered.
  useEffect(() => {
    if (!hash) return
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 60)
    return () => clearTimeout(t)
  }, [hash])

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="mx-auto grid max-w-[1120px] items-center gap-10 px-4 pb-14 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-24">
        <div>
          <p className="text-sm font-medium text-brand">For people living with diabetes</p>
          <h1 className="mt-2 text-[32px] font-semibold leading-[1.15] text-ink sm:text-5xl sm:leading-[1.1]">
            Check your feet in a minute. <span className="text-brand">Catch problems early.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">
            Take a photo of any sore, blister or spot on your foot. UlcerTrace’s AI checks it for signs of a diabetic
            foot ulcer, shows you where it looked, and tells you what to do next.
          </p>
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <Button to="/signup" size="lg" iconRight="arrow_forward">Get started free</Button>
            <Button to="/login" size="lg" variant="secondary">I have an account</Button>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-2">
            {['Free', 'Works on your phone', 'Your scans stay private'].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Icon name="check_circle" fill className="text-[18px] text-brand" />{t}
              </li>
            ))}
          </ul>
        </div>
        <ExampleResult />
      </section>

      {/* Why it matters */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-8 sm:py-16">
          <p className="max-w-3xl font-display text-xl font-medium leading-relaxed text-ink sm:text-2xl">
            Foot ulcers are one of the most common complications of diabetes. Many start as a small sore that goes
            unnoticed because of reduced feeling in the feet. A quick, regular check makes changes easier to spot —
            and easier to treat.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-[1120px] scroll-mt-20 px-4 py-14 sm:px-8 sm:py-20">
        <h2 className="text-2xl font-semibold text-ink sm:text-3xl">How it works</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3">
          {STEPS.map(([icon, title, text], i) => (
            <li key={title}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-semibold text-on-brand">{i + 1}</span>
              <p className="mt-4 flex items-center gap-2 text-base font-semibold text-ink">
                <Icon name={icon} className="text-[20px] text-brand" />{title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* What you get */}
      <section className="bg-surface">
        <div className="mx-auto max-w-[1120px] px-4 py-14 sm:px-8 sm:py-20">
          <h2 className="text-2xl font-semibold text-ink sm:text-3xl">What you get</h2>
          <ul className="mt-8 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([icon, title, text]) => (
              <li key={title} className="flex gap-3">
                <Icon name={icon} className="mt-0.5 text-[24px] text-brand" />
                <div>
                  <p className="text-base font-semibold text-ink">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-2">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Safety & privacy */}
      <section id="safety" className="mx-auto grid max-w-[1120px] scroll-mt-20 gap-10 px-4 py-14 sm:px-8 sm:py-20 md:grid-cols-2">
        <div>
          <Icon name="health_and_safety" className="text-[28px] text-brand" />
          <h2 className="mt-3 text-xl font-semibold text-ink sm:text-2xl">A screening aid, not a diagnosis</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-2 sm:text-base">
            UlcerTrace helps you decide when something needs a closer look. It does not replace your doctor or
            foot-care team. If you have fever, spreading redness, a bad smell or severe pain, seek medical care
            right away.
          </p>
        </div>
        <div>
          <Icon name="lock" className="text-[28px] text-brand" />
          <h2 className="mt-3 text-xl font-semibold text-ink sm:text-2xl">Your scans stay yours</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-2 sm:text-base">
            Scans are saved to your own account. A photo is only used to improve the AI if you allow it on that
            result, and you can ask us to delete your data at any time.{' '}
            <Link to="/privacy" className="font-semibold text-brand hover:underline">Read the privacy policy</Link>
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t border-line bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-8 sm:py-20">
          <h2 className="text-2xl font-semibold text-ink sm:text-3xl">Questions</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {FAQS.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {q}
                  <Icon name="expand_more" className="text-[22px] text-ink-3 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-sm text-ink-2">
            Something else? <Link to="/contact" className="font-semibold text-brand hover:underline">Contact us</Link>
          </p>
        </div>
      </section>

      {/* Final call to action */}
      <section className="bg-panel text-white">
        <div className="mx-auto flex max-w-[1120px] flex-col items-start gap-5 px-4 py-14 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Start checking your feet today</h2>
            <p className="mt-2 text-sm text-white/70 sm:text-base">Free. Takes a minute. Works on your phone.</p>
          </div>
          <Button to="/signup" size="lg" className="!bg-mint !text-navy hover:!bg-white" iconRight="arrow_forward">Create your account</Button>
        </div>
      </section>
    </PublicLayout>
  )
}
