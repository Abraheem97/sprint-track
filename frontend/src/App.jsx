import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import BoardsPage from './pages/BoardsPage';
import BoardPage from './pages/BoardPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1">
<Routes>
  <Route path="/" element={<BoardsPage/>} />
  <Route path="/boards/:boardId" element={<BoardPage/>} />
  <Route path="/boards/:boardId/cards/:cardId" element={<BoardPage/>} /> {/* deep link opens modal */}
  <Route path="/login" element={<LoginPage/>} />
  <Route path="/signup" element={<SignupPage/>} />
</Routes>

      </div>
    </div>
  );
}
