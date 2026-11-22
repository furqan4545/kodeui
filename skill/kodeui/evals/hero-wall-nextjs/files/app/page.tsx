export default function Home() {
  return (
    <main>
      <section className="hero">
        <div>
          <span className="pill">New: Teams</span>
          <h1>Plan projects with your whole team</h1>
          <p>Orbit keeps every task, doc and decision in one calm place.</p>
          <div className="cta">
            <a className="primary" href="/signup">Start free</a>
            <a href="/demo">Watch the demo</a>
          </div>
        </div>
      </section>
      <section className="features">
        <article><h3>Boards</h3><p>Drag work between stages.</p></article>
        <article><h3>Docs</h3><p>Write next to the tasks.</p></article>
        <article><h3>Teams</h3><p>Invite everyone in a minute.</p></article>
      </section>
    </main>
  );
}
