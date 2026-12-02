import { Component } from 'react'
import { Link } from 'react-router-dom'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    }
  }

  render() {
    if (this.state.hasError) {
      let friendlyText = this.state.message
      try {
        const parsed = JSON.parse(this.state.message)
        if (parsed?.error) {
          friendlyText = `Database request error (${parsed.operationType || 'read'} on ${parsed.path || 'resource'}): ${parsed.error}`
        }
      } catch {
        // Non-JSON error message
      }

      return (
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="rounded-2xl border border-[#8C3D2B]/25 bg-white p-8">
            <h1 className="font-display text-2xl font-semibold text-[#15221B]">
              Unable to complete request
            </h1>
            <p className="mt-3 text-sm text-[#15221B]/75 break-words">{friendlyText}</p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg bg-[#143628] px-4 py-2.5 text-sm font-medium text-[#FAF7F0] cursor-pointer"
              >
                Reload Page
              </button>
              <Link
                to="/"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="rounded-lg border border-[#15221B]/20 px-4 py-2.5 text-sm font-medium text-[#15221B]"
              >
                Return Home
              </Link>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
