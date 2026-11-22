import { Sidebar } from './Sidebar';

export default function App() {
  return (
    <div className="layout">
      <Sidebar active="Overview" />
      <main className="content">
        <h1>Overview</h1>
        <p>Outstanding invoices: 4 · Paid this month: $12,480</p>
      </main>
    </div>
  );
}
