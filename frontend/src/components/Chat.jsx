import React, { useEffect, useRef, useState } from 'react';
import api from '../api';
import { createConsumer } from '@rails/actioncable';

function displayName(u) {
  const n = [u?.first_name, u?.last_name].filter(Boolean).join(' ');
  return n || u?.email || 'User';
}
function initials(u) {
  const n = displayName(u).split(' ').filter(Boolean);
  const a = (n[0]?.[0] || 'U').toUpperCase();
  const b = (n[1]?.[0] || '').toUpperCase();
  return a + b;
}

export default function Chat({ boardId }) {
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [status, setStatus] = useState('connecting');
  const listRef = useRef(null);
  const consumerRef = useRef(null);
  const subRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    api.get(`/boards/${boardId}/messages`).then(({ data }) => {
      setMessages(data);
      setTimeout(() => listRef.current?.scrollTo({ top: 999999, behavior: 'auto' }), 0);
    });

    const host = window.location.hostname || 'localhost';
    const wsProto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${wsProto}://${host}:3001/cable?token=${encodeURIComponent(localStorage.getItem('token') || '')}`;

    consumerRef.current = createConsumer(url);
    subRef.current = consumerRef.current.subscriptions.create(
      { channel: 'BoardChannel', board_id: boardId },
      {
        connected: () => setStatus('connected'),
        disconnected: () => setStatus('disconnected'),
        received: (payload) => {
          if (payload?.type === 'message_created' && payload.message) {
            setMessages((prev) => [...prev, payload.message]);
            setTimeout(() => listRef.current?.scrollTo({ top: 999999, behavior: 'smooth' }), 0);
          }
        },
      }
    );

    const startPoll = () => {
      if (pollRef.current) return;
      pollRef.current = setInterval(async () => {
        try {
          const { data } = await api.get(`/boards/${boardId}/messages`);
          setMessages(data);
        } catch {}
      }, 5000);
    };
    const fallback = setTimeout(() => {
      if (status !== 'connected') { setStatus('polling'); startPoll(); }
    }, 5000);

    return () => {
      clearTimeout(fallback);
      subRef.current?.unsubscribe();
      consumerRef.current?.disconnect();
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    };
  }, [boardId, status]);

  const send = async (e) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setBody('');
    try {
      await api.post(`/boards/${boardId}/messages`, { body: text });
    } catch {
      setMessages((prev) => [...prev, { id: `tmp-${Date.now()}`, body: text, user: { first_name: 'You' } }]);
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-4 py-2 text-xs text-gray-500 border-b border-gray-200">Chat ({status})</div>
      <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((m) => (
          <div key={m.id} className="flex items-start gap-2">
            <div className="h-7 w-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-semibold">
              {initials(m.user)}
            </div>
            <div className="text-xs">
              <div className="text-gray-900">{m.body}</div>
              <div className="text-[10px] text-gray-400">{displayName(m.user)}</div>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="p-3 border-t border-gray-200 flex gap-2 sticky bottom-0 bg-white">
        <input
          className="flex-1 rounded-md border px-3 py-2 text-sm"
          placeholder="Type a message…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <button className="btn btn-primary" type="submit">Send</button>
      </form>
    </div>
  );
}
