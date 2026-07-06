import React from 'react'
import ErrorBoundary from './components/ErrorBoundary'

export default function RootErrorBoundary({ children }) {
  return (
    <ErrorBoundary
      fallback={({ error }) => (
        <div style={{ padding: 24, fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }}>
          <h2 style={{ margin: 0 }}>Something went wrong while loading the app.</h2>
          <p style={{ marginTop: 8, opacity: 0.8 }}>
            Try refreshing. If this keeps happening, check your console for details.
          </p>
          {process.env.NODE_ENV !== 'production' && error?.message && (
            <pre
              style={{
                marginTop: 12,
                padding: 12,
                background: '#f6f6f6',
                borderRadius: 8,
                overflowX: 'auto',
              }}
            >
              {String(error.message)}
            </pre>
          )}
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  )
}

