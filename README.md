# AI Interview Simulator

AI Interview Simulator is a React + Vite web app that lets you practice a spoken technical interview with a Gemini-powered voice interviewer, view a live transcript, and receive structured post-interview feedback.

## What this project does

- Starts a real-time voice conversation between the user and an AI interviewer.
- Captures both sides of the conversation into a transcript view.
- Generates interview feedback after you end the session.
- Displays strengths and improvement areas in a simple markdown-rendered report.

## Tech stack

- React 19 + TypeScript
- Vite 6
- Google GenAI SDK (`@google/genai`)
- Browser Web Audio APIs + microphone input

## How it works

1. Click **Start Interview**.
2. The app opens your microphone and connects to Gemini Live audio.
3. You and the AI interviewer talk in turns while transcript text updates.
4. Click **End Interview & Get Feedback**.
5. The app sends the transcript to Gemini and returns a feedback summary.

## Local setup

### Prerequisites

- Node.js 18+ (recommended)
- A Gemini API key
- A browser with microphone access enabled

### Install

```bash
npm install
```

### Configure environment

Create `/home/runner/work/Interview-Simulator/Interview-Simulator/.env.local`:

```env
GEMINI_API_KEY=your_api_key_here
```

### Run

```bash
npm run dev
```

The dev server runs at `http://localhost:3000`.

## Available scripts

- `npm run dev` – start local development server
- `npm run build` – create production build
- `npm run preview` – preview production build locally

## Notes

- This app requires microphone permission to function.
- The project is frontend-only; no backend service is included.
