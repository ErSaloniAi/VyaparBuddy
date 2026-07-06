import React from 'react'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    // Keep console noise low in production; still useful during development.
    // eslint-disable-next-line no-console
    console.error('ErrorBoundary caught an error:', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    const { fallback } = this.props

    if (typeof fallback === 'function') {
      return fallback({
        error: this.state.error,
      })
    }

    return (
      <div style={{ padding: 24, fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }}>
        <h2 style={{ margin: 0 }}>Something went wrong.</h2>
        <p style={{ marginTop: 8, opacity: 0.8 }}>
          Please refresh the page. If the issue persists, contact support.
        </p>
        {process.env.NODE_ENV !== 'production' && this.state.error?.message && (
          <pre
            style={{
              marginTop: 12,
              padding: 12,
              background: '#f6f6f6',
              borderRadius: 8,
              overflowX: 'auto',
            }}
          >
            {String(this.state.error.message)}
          </pre>
        )}
      </div>
    )
  }
}

export default ErrorBoundary

