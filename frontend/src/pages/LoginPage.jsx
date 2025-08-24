import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('owner@example.com');
  const [password, setPassword] = useState('password');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setErr(null);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', data.token);
      navigate('/');
    } catch (e2) {
      setErr(e2?.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full relative bg-white">
      {/* Right-side background image for md+ screens */}
      <div className="hidden md:block absolute inset-y-0 right-0 w-1/2">
        <img
          src="/images/login-bg.jpg"
          alt="Background"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-indigo-900/30" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex min-h-screen">
        {/* Left column: form */}
        <div className="w-full md:w-1/2 flex items-center justify-center p-6 md:p-12">
          <div className="w-full max-w-md">
            {/* Brand */}
            <div className="flex items-center gap-2 mb-8">
              <div className="h-8 w-8 rounded bg-indigo-600 text-white flex items-center justify-center text-sm font-bold">S</div>
              <div className="text-xl font-semibold text-gray-900">SprintTrack</div>
            </div>

            {/* Headline */}
            <h1 className="text-2xl font-semibold text-gray-900">Welcome back</h1>
            <p className="mt-1 text-sm text-gray-500">
              Ship faster with calm clarity. Sign in to your workspace.
            </p>

            {/* Form */}
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              {err && (
                <div className="rounded-md bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
                  {err}
                </div>
              )}
              <div>
                <label className="text-xs text-gray-600">Email</label>
                <input
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e)=>setEmail(e.target.value)}
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs text-gray-600">Password</label>
                <input
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e)=>setPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full justify-center"
              >
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            {/* Secondary */}
            <div className="mt-4 text-xs text-gray-500">
              New to SprintTrack?{' '}
              <Link className="text-indigo-600 hover:underline" to="/signup">Create an account</Link>
            </div>

            {/* Dev helpers */}
            <div className="mt-6 text-[11px] text-gray-400">
              Tip: demo users are seeded — <span className="font-medium">owner@example.com / password</span>
            </div>
          </div>
        </div>

        {/* Right column: image overlay copy (for md+ only) */}
        <div className="hidden md:flex w-1/2 items-end p-10 relative z-10">
          <div className="text-white max-w-md mb-24 md:mb-40">
            <div className="text-sm uppercase tracking-wider text-white/80">SprintTrack</div>
            <div className="text-3xl font-semibold leading-tight mt-2">
              Plan sprints, track work, <br/> and talk where work happens.
            </div>
            <div className="mt-3 text-white/90 text-sm">
              Kanban, chat, comments, activity — in one focused space.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
