import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog } from '@headlessui/react';
import api from '../api';
import { createConsumer } from '@rails/actioncable';
import Select from './Select';
import ImageLightbox from './ImageLightbox';

const PRIORITY_OPTS = [
  { value: 'low',    label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high',   label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

const REACTIONS = ['👍','❤️','🚀','🎉','👀'];

function isImage(att) {
  const ct = att?.content_type || '';
  return ct.startsWith('image/');
}

function timeAgo(iso) {
  const d = new Date(iso);
  const s = Math.floor((Date.now() - d.getTime())/1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s/60); if (m < 60) return `${m} min ago`;
  const h = Math.floor(m/60); if (h < 24) return `${h} h ago`;
  const days = Math.floor(h/24); if (days < 7) return `${days} d ago`;
  const w = Math.floor(days/7); if (w < 5) return `${w} wk ago`;
  const mo = Math.floor(days/30); if (mo < 12) return `${mo} mo ago`;
  const y = Math.floor(days/365); return `${y} yr ago`;
}

function displayName(u) {
  const name = [u?.first_name, u?.last_name].filter(Boolean).join(' ');
  return name || u?.email || 'User';
}

/** Small paperclip attach button with hidden file input */
function AttachButton({ onFiles, title = 'Add files' }) {
  const inputRef = useRef(null);
  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      className="inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
      title={title}
    >
      {/* paperclip icon */}
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path strokeWidth="2" d="M21 12.5l-8.5 8.5a6 6 0 11-8.5-8.5L12.5 4a4 4 0 015.5 5.5L9 18a2 2 0 01-3-3l8-8" />
      </svg>
      Attach
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => onFiles(Array.from(e.target.files || []))}
      />
    </button>
  );
}

export default function CardModal({ open, onClose, card, onSave, members, notify, boardId, listsMap }) {
  const [form, setForm] = useState(null);
  const [tab, setTab] = useState('comments');
  const [flatComments, setFlatComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [replyFor, setReplyFor] = useState(null);
  const [newComment, setNewComment] = useState('');
  const [commentFiles, setCommentFiles] = useState([]);

  const [editTitle, setEditTitle] = useState(false);
  const [editDesc, setEditDesc] = useState(false);
  const [saveState, setSaveState] = useState('');
  const pendingPatch = useRef({});
  const saveTimer = useRef(null);

  const [cardAttachments, setCardAttachments] = useState([]);

  // Lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxItems, setLightboxItems] = useState([]); // [{src, alt}]
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const threads = useMemo(() => {
    const byId = new Map();
    flatComments.forEach(c => byId.set(c.id, { ...c, replies: [] }));
    const roots = [];
    byId.forEach(c => {
      if (c.parent_id) {
        const p = byId.get(c.parent_id);
        if (p) p.replies.push(c);
        else roots.push(c); // orphan safety
      } else {
        roots.push(c);
      }
    });
    return roots;
  }, [flatComments]);

  useEffect(() => {
    setEditTitle(false); setEditDesc(false); setSaveState('');
    if (card) {
      setForm({
        title: card.title || '',
        description: card.description || '',
        priority: card.priority || 'medium',
        assignee_id: card.assignee_id || '',
        due_date: card.due_date || '',
        story_points: card.story_points || '',
        list_id: card.list_id,
        status: card.status
      });
      setTab('comments');
      setReplyFor(null); setNewComment(''); setCommentFiles([]);
      api.get(`/cards/${card.id}/comments`).then(({ data }) => setFlatComments(data));
      api.get(`/cards/${card.id}/activities`).then(({ data }) => setActivities(data));
      api.get(`/cards/${card.id}`).then(({ data }) => setCardAttachments(data.attachments || []));
    } else {
      setForm(null); setFlatComments([]); setActivities([]); setCardAttachments([]); setCommentFiles([]);
    }
  }, [card]);

  useEffect(() => {
    if (!open || !boardId) return;
    const host = window.location.hostname || 'localhost';
    const wsProto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${wsProto}://${host}:3001/cable?token=${encodeURIComponent(localStorage.getItem('token') || '')}`;
    const consumer = createConsumer(url);
    const sub = consumer.subscriptions.create(
      { channel: 'BoardChannel', board_id: boardId },
      {
        received: (payload) => {
          if (payload?.type === 'activity_created' && payload.activity && card && String(payload.card_id) === String(card.id)) {
            setActivities(prev => [payload.activity, ...prev]);
          }
        }
      }
    );
    return () => { sub?.unsubscribe(); consumer?.disconnect(); };
  }, [open, boardId, card]);

  if (!open || !form) return null;

  const queueSave = (patch) => {
    pendingPatch.current = { ...pendingPatch.current, ...patch };
    setSaveState('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const p = pendingPatch.current;
      pendingPatch.current = {};
      try {
        await onSave(p);
        setSaveState('saved');
        setTimeout(()=>setSaveState(''), 1200);
      } catch { setSaveState(''); }
    }, 900);
  };

  const onFieldChange = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    queueSave({ [key]: value });
  };

  const fmtActivity = (a) => {
    const who = displayName(a.user);
    switch (a.action) {
      case 'created': return `${who} created card in “${listsMap[a.metadata?.list_id] || 'List'}”`;
      case 'deleted': return `${who} deleted the card`;
      case 'moved': {
        const from = listsMap[a.metadata?.from_list_id] || 'List';
        const to   = listsMap[a.metadata?.to_list_id]   || 'List';
        const statusInfo = a.metadata?.status ? ` (status ${a.metadata.status[0]} → ${a.metadata.status[1]})` : '';
        return `${who} moved card from “${from}” to “${to}”${statusInfo}`;
      }
      case 'updated': return `${who} updated ${Object.keys(a.metadata || {}).join(', ')}`;
      case 'commented': return `${who} commented`;
      default: return `${who} ${a.action}`;
    }
  };

  // ----- Card attachments -----
  const openLightboxFor = (attachments, startIndex=0) => {
    const items = attachments.filter(isImage).map(a => ({ src: a.url, alt: a.filename || 'image' }));
    if (items.length === 0) return;
    setLightboxItems(items);
    setLightboxIndex(Math.max(0, Math.min(startIndex, items.length-1)));
    setLightboxOpen(true);
  };

  const uploadCardFiles = async (files) => {
    if (!files?.length) return;
    const fd = new FormData();
    files.forEach(f => fd.append('files[]', f));
    await api.post(`/cards/${card.id}/attachments`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    const { data } = await api.get(`/cards/${card.id}`);
    setCardAttachments(data.attachments || []);
    notify?.('Files attached');
  };

  // ----- Comments -----
  const postComment = async (e, parentId=null) => {
    e.preventDefault();
    const body = parentId ? (replyFor?.text || '').trim() : newComment.trim();
    if (!body && commentFiles.length === 0) return;

    const { data: created } = await api.post(`/cards/${card.id}/comments`, { body: body || '', parent_id: parentId });

    if (commentFiles.length > 0) {
      const fd = new FormData();
      commentFiles.forEach(f => fd.append('files[]', f));
      await api.post(`/comments/${created.id}/attachments`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    }

    setCommentFiles([]);
    if (parentId) setReplyFor(null); else setNewComment('');
    const { data } = await api.get(`/cards/${card.id}/comments`);
    setFlatComments(data);
  };

  const toggleReaction = async (commentId, emoji) => {
    const { data } = await api.post(`/comments/${commentId}/reactions`, { emoji });
    setFlatComments(prev => prev.map(c => c.id === commentId ? { ...c, reactions: data.reactions } : c));
  };

  const ReactionBar = ({ comment }) => {
    const r = comment.reactions || {};
    const present = Object.keys(r).filter(k => (r[k]?.count || 0) > 0);
    const [open, setOpen] = useState(false);
    return (
      <div className="flex items-center gap-2 mt-1">
        {present.map(emo => (
          <button key={emo} onClick={() => toggleReaction(comment.id, emo)}
                  className={`text-xs rounded-full px-2 py-0.5 border ${r[emo]?.mine ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-gray-200 text-gray-600'}`}>
            {emo} {r[emo]?.count || ''}
          </button>
        ))}
        <div className="relative">
          <button onClick={() => setOpen(v=>!v)} className="text-xs rounded-full px-2 py-0.5 border bg-white border-gray-200 text-gray-600" title="Add reaction">😊 +</button>
          {open && (
            <div className="absolute z-20 mt-2 rounded-md border bg-white p-1 shadow">
              <div className="flex gap-1">
                {REACTIONS.map(emo => (
                  <button key={emo} onClick={() => { toggleReaction(comment.id, emo); setOpen(false); }} className="text-base px-2 py-1 hover:bg-gray-100 rounded">{emo}</button>
                ))}
              </div>
            </div>
          )}
        </div>
        <button className="text-xs text-gray-500 hover:underline" onClick={() => setReplyFor({ id: comment.id, text: '' })}>Reply</button>
        <span className="text-[10px] text-gray-400 ml-auto">{timeAgo(comment.created_at)}</span>
      </div>
    );
  };

  const AttachmentChips = ({ attachments, small=false, onImageClick }) => {
    if (!Array.isArray(attachments) || attachments.length === 0) return null;
    const imgs = attachments.filter(isImage);
    const files = attachments.filter(a => !isImage(a));
    return (
      <div className="mt-2 space-y-2">
        {/* image grid */}
        {imgs.length > 0 && (
          <div className={`grid gap-2 ${small ? 'grid-cols-3' : 'grid-cols-4'}`}>
            {imgs.map((a, idx) => (
              <button
                key={a.id || a.url}
                type="button"
                onClick={() => onImageClick(imgs, idx)}
                className="group relative aspect-video overflow-hidden rounded-lg border hover:shadow"
                title={a.filename}
              >
                <img src={a.url} alt={a.filename || 'image'} className="h-full w-full object-cover" />
                <div className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/10 transition" />
              </button>
            ))}
          </div>
        )}
        {/* file chips */}
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {files.map(a => (
              <a key={a.id || a.url} href={a.url} target="_blank" rel="noreferrer"
                 className="inline-flex items-center gap-2 rounded border px-2 py-1 text-xs hover:bg-gray-50">
                {/* document icon */}
                <svg className="h-3.5 w-3.5 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeWidth="2" d="M7 3h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z"/><path strokeWidth="2" d="M14 3v6h6"/></svg>
                <span className="truncate max-w-[220px]">{a.filename}</span>
                <span className="text-[10px] text-gray-400">{Math.ceil((a.byte_size||0)/1024)} KB</span>
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  const CommentItem = ({ c }) => (
    <div className="flex items-start gap-2">
      <div className="h-7 w-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-semibold">
        {(displayName(c.user)[0] || 'U').toUpperCase()}
      </div>
      <div className="flex-1">
        <div className="text-xs">
          <span className="font-medium text-gray-900">{displayName(c.user)}</span>{' '}
          <span className="text-gray-800">{c.body}</span>
        </div>

        <AttachmentChips
          attachments={c.attachments || []}
          small
          onImageClick={(imgs, idx) => {
            const items = imgs.map(a => ({ src: a.url, alt: a.filename || 'image' }));
            setLightboxItems(items);
            setLightboxIndex(idx);
            setLightboxOpen(true);
          }}
        />

        <ReactionBar comment={c} />
        {c.replies?.length > 0 && (
          <div className="mt-3 space-y-3 pl-8">
            {c.replies.map(rc => <CommentItem key={rc.id} c={rc} />)}
          </div>
        )}
        {replyFor?.id === c.id && (
          <form onSubmit={(e)=>postComment(e, c.id)} className="mt-2 space-y-2">
            <input className="w-full rounded-md border px-3 py-2 text-sm" placeholder="Write a reply…" value={replyFor.text} onChange={(e)=>setReplyFor({ id: c.id, text: e.target.value })} autoFocus />
            <div className="flex items-center gap-2">
              <AttachButton onFiles={(files)=>setCommentFiles(files)} title="Attach files to reply" />
              {commentFiles.length > 0 && <span className="text-[11px] text-gray-500">{commentFiles.length} file(s) selected</span>}
            </div>
            <div className="flex gap-2">
              <button className="btn btn-primary" type="submit">Reply</button>
              <button className="btn btn-muted" type="button" onClick={()=>{ setReplyFor(null); setCommentFiles([]); }}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  return (
    <>
      <Dialog open={open} onClose={onClose} className="relative z-50">
        <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
        <div className="fixed inset-0 flex items-start justify-center p-6">
          <Dialog.Panel className="w-full max-w-5xl rounded-xl bg-white p-0 shadow-xl">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">{form.title || 'Untitled'}</h2>
              <div className="flex items-center gap-4">
                <div className="text-xs text-gray-500">
                  {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved' : ''}
                </div>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close">
                  <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor"><path d="M6.28 5.22a.75.75 0 011.06 0L10 7.94l2.66-2.72a.75.75 0 011.08 1.04L11.06 9l2.68 2.72a.75.75 0 11-1.08 1.04L10 10.06l-2.66 2.7a.75.75 0 11-1.06-1.06L8.94 9 6.28 6.28a.75.75 0 010-1.06z"/></svg>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-0">
              {/* LEFT: title (editable), description, attachments */}
              <div className="col-span-12 md:col-span-7 p-6 space-y-6">
                {/* Editable title inline (Jira-esque) */}
                <div>
                  {!editTitle ? (
                    <div className="text-gray-900 cursor-text rounded-md border border-transparent px-1 py-0.5 hover:border-gray-200"
                         onClick={()=>setEditTitle(true)} title="Click to edit title">
                      {form.title || <span className="text-gray-400">Add a title…</span>}
                    </div>
                  ) : (
                    <input
                      className="w-full rounded-md border px-3 py-2 text-lg font-semibold"
                      value={form.title}
                      onChange={(e)=>onFieldChange('title', e.target.value)}
                      onBlur={()=>setEditTitle(false)}
                      autoFocus
                    />
                  )}
                </div>

                {/* Description */}
                <div>
                  <div className="text-xs text-gray-500 mb-1">Description</div>
                  {!editDesc ? (
                    <div className="prose prose-sm max-w-none text-gray-800 cursor-text rounded-md border border-transparent px-2 py-1 hover:border-gray-200" onClick={()=>setEditDesc(true)}>
                      {form.description ? form.description : <span className="text-gray-400">Add a description…</span>}
                    </div>
                  ) : (
                    <textarea
                      rows={8}
                      className="w-full rounded-md border px-3 py-2 text-sm"
                      value={form.description}
                      onChange={(e)=>onFieldChange('description', e.target.value)}
                      onBlur={()=>setEditDesc(false)}
                      placeholder="Describe the work, acceptance criteria, etc."
                      autoFocus
                    />
                  )}
                </div>

                {/* Card attachments area */}
                <div>
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-gray-500 mb-1">Attachments</div>
                    <AttachButton onFiles={uploadCardFiles} />
                  </div>
                  <AttachmentChips
                    attachments={cardAttachments}
                    onImageClick={(imgs, idx) => {
                      const items = imgs.map(a => ({ src: a.url, alt: a.filename || 'image' }));
                      setLightboxItems(items);
                      setLightboxIndex(idx);
                      setLightboxOpen(true);
                    }}
                  />
                  {(!cardAttachments || cardAttachments.length === 0) && (
                    <div className="text-xs text-gray-400">No files attached</div>
                  )}
                </div>
              </div>

              {/* RIGHT: fields + comments/activity */}
              <div className="col-span-12 md:col-span-5 p-6 border-l border-gray-200">
                <div className="grid grid-cols-1 gap-3">
                  {/* Column (read-only) */}
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Column</div>
                    <div className="rounded-md border px-3 py-2 text-sm bg-gray-50 text-gray-700">
                      {listsMap[form.list_id] || '—'}
                    </div>
                  </div>

                  <Select label="Priority" value={form.priority} onChange={(v)=>onFieldChange('priority', v)} options={PRIORITY_OPTS} />
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Assignee</div>
                    <select className="w-full rounded-md border px-3 py-2 text-sm" value={form.assignee_id} onChange={(e)=>onFieldChange('assignee_id', e.target.value)}>
                      <option value="">Unassigned</option>
                      {members.map(m => <option key={m.id} value={m.id}>{displayName(m)}</option>)}
                    </select>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Due date</div>
                    <input type="date" className="w-full rounded-md border px-3 py-2 text-sm"
                           value={form.due_date?.slice(0,10) || ''} onChange={(e)=>onFieldChange('due_date', e.target.value)} />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Story points</div>
                    <input className="w-full rounded-md border px-3 py-2 text-sm" value={form.story_points} onChange={(e)=>onFieldChange('story_points', e.target.value)} />
                  </div>
                </div>

                {/* Tabs */}
                <div className="mt-6">
                  <div className="border-b border-gray-200 flex gap-4 text-sm">
                    <button onClick={()=>setTab('comments')} className={tab==='comments' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-2' : 'text-gray-500 pb-2'}>Comments</button>
                    <button onClick={()=>setTab('activity')} className={tab==='activity' ? 'text-indigo-600 border-b-2 border-indigo-600 pb-2' : 'text-gray-500 pb-2'}>Activity</button>
                  </div>

                  {tab === 'comments' ? (
                    <div className="pt-4 space-y-4">
                      {threads.map(c => <CommentItem key={c.id} c={c} />)}
                      <form onSubmit={(e)=>postComment(e, null)} className="space-y-2">
                        <input className="w-full rounded-md border px-3 py-2 text-sm" placeholder="Add a comment…" value={newComment} onChange={e=>setNewComment(e.target.value)} />
                        <div className="flex items-center gap-2">
                          <AttachButton onFiles={(files)=>setCommentFiles(files)} />
                          {commentFiles.length > 0 && <span className="text-[11px] text-gray-500">{commentFiles.length} file(s) selected</span>}
                        </div>
                        <div className="flex gap-2">
                          <button className="btn btn-primary" type="submit">Comment</button>
                          <button className="btn btn-muted" type="button" onClick={()=>{ setNewComment(''); setCommentFiles([]); }}>Clear</button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <div className="pt-4 space-y-3 text-xs">
                      {activities.map(a => (
                        <div key={a.id} className="flex items-start gap-2 text-gray-700">
                          <div className="h-6 w-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-semibold">
                            {(displayName(a.user)[0] || 'U').toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <div>{fmtActivity(a)}</div>
                            <div className="text-[10px] text-gray-400">{timeAgo(a.created_at)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Dialog.Panel>
        </div>
      </Dialog>

      {/* Lightbox for images */}
      <ImageLightbox
        open={lightboxOpen}
        onClose={()=>setLightboxOpen(false)}
        items={lightboxItems}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
      />
    </>
  );
}
