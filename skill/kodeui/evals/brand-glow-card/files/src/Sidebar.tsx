const links = ['Overview', 'Invoices', 'Clients', 'Reports', 'Settings'];

export function Sidebar({ active }: { active: string }) {
  return (
    <aside className="sidebar">
      <div className="brand">Ledger</div>
      {links.map((l) => (
        <a key={l} href={`#${l.toLowerCase()}`} className={l === active ? 'active' : undefined}>{l}</a>
      ))}
      <div className="spacer" />
    </aside>
  );
}
