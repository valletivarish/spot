"use client";

/** The last resort: the root layout itself failed, so no styles or fonts can be counted on. */
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#120d0c", color: "#f8f1ea", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <title>Spot</title>
        <main style={{ padding: 24 }}>
          <h1 style={{ fontSize: 24 }}>Spot didn&apos;t load</h1>
          <p style={{ color: "#c3b6ac" }}>Something broke on our side.</p>
          <button onClick={retry} style={{ marginTop: 12, height: 48, padding: "0 24px", border: 0, borderRadius: 999, background: "#dc2a54", color: "#fff", font: "600 16px system-ui, sans-serif" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
