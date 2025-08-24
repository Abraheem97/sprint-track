# Real‑Time Kanban & Chat Board

**Tech stack:** Ruby on Rails 7 (API + ActionCable) · React 18 + Tailwind CSS · SQLite · JWT Auth · Drag & Drop via react‑beautiful‑dnd · ActionCable chat

This project showcases a modern productivity application featuring a kanban board with real‑time collaboration. Users can create boards, organize tasks into lists and cards, assign work to teammates and chat in real time. WebSocket updates are powered by Rails' built‑in ActionCable and consumed via the `@rails/actioncable` client on the frontend. Drag‑and‑drop is implemented with `react‑beautiful‑dnd` for an intuitive UX.

## Features

### Backend

- **Boards, lists and cards**: hierarchical data modelling with `Board`, `List` and `Card` models. Cards support optional assignees, due dates and labels. Lists and cards store a numeric `position` to support ordering on the client.
- **User membership**: `BoardUser` join model records which users belong to which boards. The `creator` association on `Board` tracks the owner.
- **JWT authentication**: same mechanism as in the Smart Deal Aggregator. Login and signup endpoints issue tokens.
- **Real‑time chat**: a `Message` model is associated with a board. When a message is created it broadcasts itself to all subscribers of the `BoardChannel` using `after_create_commit`. The ActionCable channel streams events per‑board.
- **Broadcasted card events**: create, update and delete actions on cards broadcast changes via ActionCable so connected clients stay in sync.
- **Seeds**: a demo board with a few lists, cards and messages is included for quick exploration.

### Frontend

- **React + Vite** with Tailwind CSS for layout and styling.
- **Drag‑and‑drop interface** for lists and cards using `react‑beautiful‑dnd`. Users can reorder lists and cards on the board page.
- **WebSocket integration** using `@rails/actioncable` to subscribe to board updates. Incoming card or message events update the UI instantly.
- **Chat sidebar** for each board showing a running log of messages. Sending a message persists it to the API and broadcasts to other connected clients.
- **Authentication flow** identical to the Smart Deal Aggregator.

## Project structure

```
kanban_chat_app/
├── backend/        # Rails API and ActionCable server
│   ├── app/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── channels/
│   │   └── ...
│   ├── config/
│   ├── db/
│   └── ...
├── frontend/       # React client with drag‑and‑drop and chat
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── api.js
│   └── package.json
└── README.md
```

## Getting started

### Backend

Follow the same setup as in the Smart Deal Aggregator:

```bash
cd backend
bundle install
bin/rails db:setup
# (optional) Start a Sidekiq worker if you plan to add background jobs later
bin/rails s -p 3000
```

This app listens on port **3001** by default to avoid clashing with the first project. Update the `baseURL` in the frontend `api.js` accordingly.

### Frontend

1. Move into the `frontend` directory and install dependencies:

   ```bash
   cd frontend
   npm install
   ```

2. Start the dev server:

   ```bash
   npm run dev
   ```

3. Open `http://localhost:5174` (configured in `vite.config.js`) to access the app. Use the seeded credentials (`demo@example.com` / `password`) to login.

This repository offers a strong starting point to build complex collaborative tools using Rails and React.
