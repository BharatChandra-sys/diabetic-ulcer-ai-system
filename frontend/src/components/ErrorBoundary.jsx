import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('UI crashed:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    // A stale chunk after a deploy shows up as a failed dynamic import — a reload fixes it.
    const chunk = /dynamically imported module|Loading chunk|Importing a module script failed/i.test(String(this.state.error?.message))
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg px-6">
        <div className="max-w-sm text-center">
          <img src="/mark.png" alt="" className="mx-auto mb-6 h-12 dark:hidden" />
          <img src="/mark-dark.png" alt="" className="mx-auto mb-6 hidden h-12 dark:block" />
          <h1 className="text-2xl font-semibold text-ink">{chunk ? 'A new version is available' : 'Something went wrong'}</h1>
          <p className="mt-2 text-sm text-ink-2">
            {chunk ? 'Reload to get the latest version of UlcerTrace.' : 'Sorry about that. Reloading the page usually fixes it.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex h-11 items-center rounded-xl bg-brand px-5 text-sm font-semibold text-on-brand hover:bg-brand-strong"
          >
            Reload
          </button>
        </div>
      </div>
    )
  }
}
