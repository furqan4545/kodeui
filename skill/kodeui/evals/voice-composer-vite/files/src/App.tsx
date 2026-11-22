import { useState } from 'react';

type Message = { id: number; from: 'me' | 'bot'; text: string };

export default function App() {
  const [messages, setMessages] = useState<Message[]>([{ id: 1, from: 'bot', text: 'Hi! What are we cooking at the campfire tonight?' }]);
  const [draft, setDraft] = useState('');

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setMessages((m) => [...m, { id: Date.now(), from: 'me', text }]);
    setDraft('');
  };

  return (
    <main className="chat">
      <h1>Campfire chat</h1>
      <div className="messages">
        {messages.map((m) => <div key={m.id} className={'msg' + (m.from === 'me' ? ' me' : '')}>{m.text}</div>)}
      </div>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type a message" />
        <button type="submit">Send</button>
      </form>
    </main>
  );
}
