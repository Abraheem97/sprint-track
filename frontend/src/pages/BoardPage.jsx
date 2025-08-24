import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import classNames from 'classnames';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import api from '../api';
import Chat from '../components/Chat';
import CardModal from '../components/CardModal';

function displayName(u) {
  const name = [u?.first_name, u?.last_name].filter(Boolean).join(' ');
  return name || u?.email || 'User';
}

const CHAT_OPEN_KEY = 'board_chat_open';

export default function BoardPage() {
  const navigate = useNavigate();
  const { boardId, cardId } = useParams();

  const authed = useMemo(() => !!localStorage.getItem('token'), []);
  const [board, setBoard] = useState(null);
  const [members, setMembers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  const [newListOpen, setNewListOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [createForList, setCreateForList] = useState(null);
  const [newCardTitle, setNewCardTitle] = useState('');

  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [selectedCard, setSelectedCard] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  // chat panel state (+ persistence)
  const [chatOpen, setChatOpen] = useState(true);
  useEffect(() => {
    const saved = localStorage.getItem(CHAT_OPEN_KEY);
    if (saved !== null) setChatOpen(saved === '1');
  }, []);
  useEffect(() => {
    localStorage.setItem(CHAT_OPEN_KEY, chatOpen ? '1' : '0');
  }, [chatOpen]);

  const [toast, setToast] = useState(null);
  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(null), 1600); };

  const normalize = (raw) => {
    const lists = ((raw.lists || []).map(l => ({
      ...l,
      position: l.position || 0,
      cards: (l.cards || []).map(c => ({ ...c, position: c.position || 0 }))
    })))
    .sort((a,b)=>a.position-b.position)
    .map(l => ({ ...l, cards: l.cards.sort((a,b)=>a.position-b.position) }));
    return { ...raw, lists };
  };

  const load = useCallback(async () => {
    if (!localStorage.getItem('token')) { navigate('/login'); return; }
    setLoading(true); setErr(null);
    try {
      const me = await api.get('/auth/me').then(r => r.data);
      setCurrentUser(me);

      const { data } = await api.get(`/boards/${boardId}`);
      const b = normalize(data);
      setBoard(b);
      setMembers((data.users || []).map(u => ({ id: u.id, email: u.email, first_name: u.first_name, last_name: u.last_name })));

      if (cardId) {
        const found = b.lists.flatMap(l=>l.cards).find(c => String(c.id)===String(cardId) || c.slug===cardId);
        if (found) { setSelectedCard(found); setModalOpen(true); }
      }
    } catch (e) { setErr(e?.response?.data?.error || e.message); }
    finally { setLoading(false); }
  }, [boardId, cardId, navigate]);

  useEffect(() => { if (authed) load(); }, [authed, load]);

  useEffect(() => {
    if (!board) return;
    if (cardId) {
      const f = board.lists.flatMap(l=>l.cards).find(c => String(c.id)===String(cardId) || c.slug===cardId);
      if (f) { setSelectedCard(f); setModalOpen(true); }
    } else { setSelectedCard(null); setModalOpen(false); }
  }, [cardId, board]);

  const listsMap = useMemo(() => {
    const m = {};
    (board?.lists || []).forEach(l => { m[l.id] = l.title; });
    return m;
  }, [board]);

  const filteredLists = useMemo(() => {
    if (!board) return [];
    const meId = currentUser?.id;
    return board.lists.map(l => ({
      ...l,
      cards: (l.cards || []).filter(c => {
        const assigneeId = assigneeFilter === 'me' ? meId : (assigneeFilter || null);
        const byAssignee = assigneeId ? String(c.assignee_id) === String(assigneeId) : true;
        const byPriority = priorityFilter ? (c.priority || 'medium') === priorityFilter : true;
        return byAssignee && byPriority;
      })
    }));
  }, [board, assigneeFilter, priorityFilter, currentUser]);

  const onDragEnd = async (result) => {
    const { source, destination, draggableId, type } = result;
    if (!destination || !board) return;

    try {
      if (type === 'LIST') {
        if (source.index === destination.index) return;
        const lists = board.lists.slice();
        const [moved] = lists.splice(source.index, 1);
        lists.splice(destination.index, 0, moved);
        lists.forEach((l, i) => l.position = i);
        setBoard({ ...board, lists });
        await api.patch(`/lists/${moved.id}/move`, { position: destination.index });
        return;
      }

      const fromListId = source.droppableId.replace(/^list-/, '');
      const toListId   = destination.droppableId.replace(/^list-/, '');
      const lists = board.lists.map(l => ({ ...l, cards: (l.cards || []).slice() }));
      const fromIdx = lists.findIndex(l => String(l.id) === fromListId);
      const toIdx   = lists.findIndex(l => String(l.id) === toListId);
      const [moved] = lists[fromIdx].cards.splice(source.index, 1);
      lists[toIdx].cards.splice(destination.index, 0, moved);
      lists[fromIdx].cards = lists[fromIdx].cards.map((c,i)=>({ ...c, position: i }));
      lists[toIdx].cards   = lists[toIdx].cards.map((c,i)=>({ ...c, position: i, list_id: Number(toListId), status: board.lists[toIdx].status }));
      setBoard({ ...board, lists });
      const cardIdNum = draggableId.replace(/^card-/, '');
      await api.patch(`/cards/${cardIdNum}/move`, { list_id: toListId, position: destination.index });
    } catch {
      await load();
    }
  };

  const addList = async (e) => {
    e.preventDefault();
    const t = newListTitle.trim();
    if (!t) return;
    try {
      const { data } = await api.post(`/boards/${boardId}/lists`, { title: t });
      const newList = { ...data, cards: [] };
      setBoard({ ...board, lists: [...board.lists, newList] });
      setNewListOpen(false); setNewListTitle('');
    } catch {}
  };

  const addCard = async (e) => {
    e.preventDefault();
    const t = newCardTitle.trim();
    if (!t || !createForList) return;
    try {
      const { data } = await api.post(`/lists/${createForList}/cards`, { title: t });
      const lists = board.lists.map(l => ({ ...l, cards: (l.cards || []).slice() }));
      const idx = lists.findIndex(l => String(l.id) === String(createForList));
      lists[idx].cards.push(data);
      setBoard({ ...board, lists });
      setCreateForList(null); setNewCardTitle('');
    } catch {}
  };

  const openCard = (card) => {
    setSelectedCard(card);
    setModalOpen(true);
    const slugOrId = card.slug || card.id;
    navigate(`/boards/${boardId}/cards/${slugOrId}`);
  };
  const closeModal = () => { setModalOpen(false); setSelectedCard(null); navigate(`/boards/${boardId}`); };

  const saveCard = async (patch) => {
    if (!selectedCard) return;
    const lists = board.lists.map(l => ({ ...l, cards: (l.cards || []).slice() }));
    for (const l of lists) {
      const i = l.cards.findIndex(c => String(c.id) === String(selectedCard.id));
      if (i >= 0) { l.cards[i] = { ...l.cards[i], ...patch }; break; }
    }
    setBoard({ ...board, lists });
    try { await api.patch(`/cards/${selectedCard.id}`, patch); } catch { await load(); }
  };

  if (!authed) return null;
  if (loading) return <div className="p-6 text-sm text-gray-500">Loading…</div>;
  if (err) return <div className="p-6 text-red-600">Error: {err}</div>;
  if (!board) return <div className="p-6">Not found.</div>;

  return (
    <div className="min-h-screen flex flex-col board-surface relative">
      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-xs text-indigo-600 hover:underline">← Back</Link>
          <h1 className="text-lg font-semibold">{board.title}</h1>
        </div>
        <div className="text-xs text-gray-500">Board ID: {board.id}</div>
      </div>

      {/* Filters */}
      <div className="px-6 py-3 border-b border-gray-100 bg-white flex items-center gap-2">
        <label className="text-xs text-gray-500">Assignee</label>
        <select className="rounded-md border px-2 py-1 text-sm" value={assigneeFilter} onChange={e=>setAssigneeFilter(e.target.value)}>
          <option value="">All</option>
          <option value="me">Assigned to me</option>
          {members.map(m => <option key={m.id} value={m.id}>{displayName(m)}</option>)}
        </select>
        <label className="ml-4 text-xs text-gray-500">Priority</label>
        <select className="rounded-md border px-2 py-1 text-sm" value={priorityFilter} onChange={e=>setPriorityFilter(e.target.value)}>
          <option value="">All</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {/* Main grid + chat */}
      <div className="flex-1 grid grid-cols-12">
        {/* Board area */}
        <div className={(chatOpen ? "col-span-9" : "col-span-12") + " overflow-x-auto relative"}>
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="board" type="LIST" direction="horizontal">
              {(p) => (
                <div className="flex gap-4 p-4 min-w-max" ref={p.innerRef} {...p.droppableProps}>
                  {board.lists.map((list, li) => (
                    <Draggable key={`list-${list.id}`} draggableId={`list-${list.id}`} index={li}>
                      {(dp) => (
                        <div ref={dp.innerRef} {...dp.draggableProps} className="list-panel">
                          <div className="px-4 py-3 flex items-center justify-between cursor-grab select-none" {...dp.dragHandleProps}>
                            <div className="font-medium">{list.title}</div>
                          </div>
                          <Droppable droppableId={`list-${list.id}`} type="CARD">
                            {(drop, snap) => (
                              <div ref={drop.innerRef} {...drop.droppableProps}
                                   className={classNames("px-3 pb-3 space-y-2", snap.isDraggingOver && "bg-gray-50")}>
                                {(list.cards || []).map((card, ci) => (
                                  <Draggable key={`card-${card.id}`} draggableId={`card-${card.id}`} index={ci}>
                                    {(cp, cs) => (
                                      <div ref={cp.innerRef} {...cp.draggableProps} {...cp.dragHandleProps}
                                           className={classNames("card-tile cursor-pointer", cs.isDragging && "ring-2 ring-indigo-400")}
                                           onClick={() => openCard(card)}>
                                        <div className="text-sm font-medium">{card.title}</div>
                                        <div className="mt-1 flex flex-wrap gap-2">
                                          <span className="badge badge-accent">{(card.priority || 'medium').replace('_',' ')}</span>
                                        </div>
                                      </div>
                                    )}
                                  </Draggable>
                                ))}
                                {drop.placeholder}

                                {createForList === list.id ? (
                                  <form onSubmit={addCard} className="mt-2 space-y-2">
                                    <label className="text-xs text-gray-500">Card title</label>
                                    <input className="w-full rounded-md border px-3 py-2 text-sm"
                                           value={newCardTitle} onChange={(e)=>setNewCardTitle(e.target.value)} autoFocus />
                                    <div className="flex gap-2">
                                      <button className="btn btn-primary" type="submit">Add Card</button>
                                      <button className="btn btn-muted" type="button" onClick={()=>{setCreateForList(null); setNewCardTitle('');}}>Cancel</button>
                                    </div>
                                  </form>
                                ) : (
                                  <button className="btn btn-muted mt-2" onClick={()=>setCreateForList(list.id)}>+ Add card</button>
                                )}
                              </div>
                            )}
                          </Droppable>
                        </div>
                      )}
                    </Draggable>
                  ))}

                  {/* Add list */}
                  <div className="list-panel flex items-start">
                    <div className="w-full p-3">
                      {!newListOpen ? (
                        <button className="btn btn-muted w-full" onClick={()=>setNewListOpen(true)}>+ Add list</button>
                      ) : (
                        <form onSubmit={addList} className="space-y-2">
                          <label className="text-xs text-gray-500">List title</label>
                          <input className="w-full rounded-md border px-3 py-2 text-sm"
                                 value={newListTitle} onChange={(e)=>setNewListTitle(e.target.value)} autoFocus />
                          <div className="flex gap-2">
                            <button className="btn btn-primary" type="submit">Create</button>
                            <button className="btn btn-muted" type="button" onClick={()=>{setNewListOpen(false); setNewListTitle('');}}>Cancel</button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>

                  {p.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>

          {/* >>> SHOW HANDLE when chat is collapsed <<< */}
          {!chatOpen && (
            <button
              aria-label="Show chat"
              onClick={() => setChatOpen(true)}
              className="absolute top-1/2 -right-3 -translate-y-1/2 z-20 h-10 w-6 rounded-l-lg rounded-r-none bg-indigo-600 hover:bg-indigo-700 text-white shadow"
              title="Show chat"
            >
              {/* left arrow */}
              <svg viewBox="0 0 24 24" className="mx-auto h-4 w-4">
                <path fill="currentColor" d="M14.71 6.71a1 1 0 0 0-1.42 0L9 11l4.29 4.29a1 1 0 1 0 1.42-1.42L10.83 11l3.88-3.88a1 1 0 0 0 0-1.41Z"/>
              </svg>
            </button>
          )}
        </div>

        {/* Chat column with HIDE handle */}
        {chatOpen && (
          <div className="relative col-span-3 border-l border-gray-200 bg-white">
            <button
              aria-label="Hide chat"
              onClick={() => setChatOpen(false)}
              className="absolute top-1/2 -left-3 -translate-y-1/2 z-20 h-10 w-6 rounded-l-none rounded-r-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow"
              title="Hide chat"
            >
              {/* right arrow */}
              <svg viewBox="0 0 24 24" className="mx-auto h-4 w-4">
                <path fill="currentColor" d="M9.29 6.71a1 1 0 0 1 1.42 0L15 11l-4.29 4.29a1 1 0 1 1-1.42-1.42L12.17 11 9.29 8.12a1 1 0 0 1 0-1.41Z"/>
              </svg>
            </button>
            <Chat boardId={board.id} />
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}

      <CardModal
        open={modalOpen}
        onClose={closeModal}
        card={selectedCard}
        onSave={saveCard}
        members={members}
        notify={notify}
        boardId={board?.id}
        listsMap={listsMap}
      />
    </div>
  );
}
