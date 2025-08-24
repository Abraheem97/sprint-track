import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';

export default function BoardsPage() {
  const navigate = useNavigate();
  const [boards, setBoards] = useState([]);
  const [openNew, setOpenNew] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('token')) { navigate('/login'); return; }
    api.get('/boards').then(({ data }) => setBoards(data)).catch(() => navigate('/login'));
  }, [navigate]);

  const create = async (e) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    const { data } = await api.post('/boards', { title: t, description });
    setBoards([data, ...boards]);
    setTitle(''); setDescription(''); setOpenNew(false);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-4">My Boards</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Add Board tile */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          {!openNew ? (
            <button className="w-full btn btn-muted" onClick={() => setOpenNew(true)}>+ Add board</button>
          ) : (
            <form onSubmit={create} className="space-y-3">
              <div>
                <label className="text-xs text-gray-500">Board name</label>
                <input className="w-full rounded-md border px-3 py-2 text-sm" value={title} onChange={e=>setTitle(e.target.value)} autoFocus />
              </div>
              <div>
                <label className="text-xs text-gray-500">Description (optional)</label>
                <input className="w-full rounded-md border px-3 py-2 text-sm" value={description} onChange={e=>setDescription(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <button className="btn btn-primary" type="submit">Create</button>
                <button className="btn btn-muted" type="button" onClick={()=>{setOpenNew(false); setTitle(''); setDescription('');}}>Cancel</button>
              </div>
            </form>
          )}
        </div>

        {boards.map(b => (
          <Link key={b.id} to={`/boards/${b.id}`} className="block rounded-xl bg-gray-900 text-white p-4 hover:shadow-md">
            <div className="font-medium">{b.title}</div>
            {b.description && <div className="text-xs text-gray-300 mt-1">{b.description}</div>}
          </Link>
        ))}
      </div>
    </div>
  );
}
