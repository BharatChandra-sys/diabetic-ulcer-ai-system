import PublicLayout from './layout/PublicLayout'

/** Shared layout for the privacy policy and terms: title, date, summary, numbered sections. */
export default function LegalPage({ title, updated, summary, sections }) {
  return (
    <PublicLayout>
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-16">
        <h1 className="text-[28px] font-semibold leading-tight text-ink sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-ink-3">Last updated {updated}</p>
        {summary && (
          <div className="mt-6 rounded-2xl bg-brand-soft/60 p-4 text-sm leading-relaxed text-ink sm:p-5">
            <p className="font-semibold">In short</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {summary.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        )}
        <div className="mt-8 space-y-8">
          {sections.map(([heading, body], i) => (
            <section key={heading}>
              <h2 className="text-lg font-semibold text-ink sm:text-xl">{i + 1}. {heading}</h2>
              <div className="mt-2 space-y-3 text-sm leading-relaxed text-ink-2 sm:text-[15px] [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
                {body}
              </div>
            </section>
          ))}
        </div>
      </article>
    </PublicLayout>
  )
}
