"use client";

/** Shown only when the frame of the site itself could not be built. It must not depend on anything else. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="tr">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#1628a4", color: "#fff", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <main style={{ padding: "2rem" }}>
          <h1 style={{ fontSize: "2rem", margin: 0 }}>Sayfa açılamadı</h1>
          <p style={{ margin: "0.75rem 0 1.5rem" }}>Birazdan yeniden dene. <span lang="en">The page could not be opened. Try again shortly.</span></p>
          <button type="button" onClick={reset} style={{ border: 0, borderRadius: 999, padding: "0.8rem 1.6rem", font: "inherit", fontWeight: 600, cursor: "pointer" }}>Yeniden dene</button>
        </main>
      </body>
    </html>
  );
}
