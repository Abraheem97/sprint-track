import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Navbar() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const logout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <nav className="bg-indigo-600 text-white px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="h-6 w-6 rounded bg-white/20 flex items-center justify-center text-xs font-bold">S</div>
        <div className="font-semibold tracking-tight">SprintTrack</div>
      </div>
      <div className="space-x-4 text-sm">
        {token ? (
          <>
            <Link to="/" className="hover:underline">Boards</Link>
            <button onClick={logout} className="hover:underline">Logout</button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:underline">Login</Link>
            <Link to="/signup" className="hover:underline">Signup</Link>
          </>
        )}
      </div>
    </nav>
  );
}
