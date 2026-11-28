# Speech to Text Application

A real-time Speech-to-Text application that converts spoken audio into text using Google's Gemini Live API. The application provides a simple recording interface, live transcription updates, and transcription history management.

Users can record their voice, view the generated text, and save, edit, or delete previous transcriptions.

---

## Features

- **Real-Time Speech Recognition:** Converts speech into text while recording.
- **Live Transcription:** Displays transcription updates as they are received.
- **AI-Powered Transcription:** Uses Google's Gemini Live API for speech processing.
- **Audio Recording:** Captures microphone audio directly from the browser.
- **Transcription History:** Saves previous transcriptions in PostgreSQL.
- **CRUD Operations:** Create, view, update, and delete saved transcriptions.
- **Responsive Interface:** Built with React and Material UI.
- **Real-Time Communication:** Uses Socket.IO for communication between frontend and backend.
- **Error Handling:** Displays user-friendly error messages for connection and recording issues.

---

## Tech Stack

### Frontend

- React.js
- Vite
- Material UI (MUI)
- JavaScript (ES6+)
- Axios
- Socket.IO Client
- Web Audio API

### Backend

- Node.js
- Express.js
- Socket.IO
- Google Gemini API
- PostgreSQL
- Neon Database
- `@google/genai`

### Development Tools

- Visual Studio Code
- Git and GitHub
- npm
- Postman

---

## Project Architecture

The application follows a client-server architecture.

1. The user starts recording through the React frontend.
2. The browser requests microphone access using the Web Audio API.
3. Audio is processed and converted into 16-bit PCM format at a 16 kHz sample rate.
4. Socket.IO sends audio chunks to the Node.js backend.
5. The backend forwards the audio stream to the Gemini Live API.
6. Gemini processes the audio and returns transcription updates.
7. The backend sends the transcription results to the frontend through Socket.IO.
8. The user can save the generated transcription to PostgreSQL.
9. REST APIs allow users to retrieve, update, and delete saved transcriptions.

---

## Project Structure

```text
speech-to-text/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js
│   │   │
│   │   ├── controllers/
│   │   │   └── transcriptionController.js
│   │   │
│   │   ├── routes/
│   │   │   └── transcriptionRoutes.js
│   │   │
│   │   ├── services/
│   │   │   └── geminiService.js
│   │   │
│   │   └── server.js
│   │
│   ├── .env
│   ├── .gitignore
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Recorder.jsx
│   │   │   └── History.jsx
│   │   │
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   │
│   ├── .env
│   ├── index.html
│   └── package.json
│
├── README.md
└── .gitignore
```

---

## Prerequisites

Before running the application, make sure you have:

- Node.js (version 20 or above recommended)
- npm
- A Google Gemini API key
- A Neon PostgreSQL database
- A modern browser with microphone access
- Git (optional, for version control)

---

## Getting Started

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate to the project directory:

```bash
cd speech-to-text
```

### 2. Backend Setup

Open a terminal and navigate to the backend folder:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000

DATABASE_URL=YOUR_NEON_DATABASE_URL

GEMINI_API_KEY=YOUR_GEMINI_API_KEY

FRONTEND_URL=http://localhost:5173
```

Replace the placeholder values with your actual credentials.

**Important:** Never commit your `.env` file or expose your API keys publicly.

### 3. Database Setup

This project uses PostgreSQL for storing transcription history.

Create a database using Neon PostgreSQL or use an existing PostgreSQL database.

Run the following SQL query:

```sql
CREATE TABLE IF NOT EXISTS transcriptions (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

The table stores:

| Column     | Description               |
| ---------- | ------------------------- |
| id         | Unique transcription ID   |
| title      | Transcription title       |
| content    | Transcribed text          |
| created_at | Record creation timestamp |
| updated_at | Last update timestamp     |

Make sure your `DATABASE_URL` is correctly configured in the backend `.env` file.

### 4. Start the Backend

From the backend directory:

```bash
npm run dev
```

The backend server will start at:

```text
http://localhost:5000
```

You can verify the backend using:

```text
http://localhost:5000/
```

Expected response:

```json
{
  "success": true,
  "message": "Speech to Text API is running"
}
```

### 5. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

The frontend will be available at:

```text
http://localhost:5173
```

Open this URL in your browser to use the application.

---

## API Documentation

Base URL:

```text
http://localhost:5000
```

The backend provides REST APIs for managing transcription history.

| Method | Endpoint                  | Description               |
| ------ | ------------------------- | ------------------------- |
| GET    | `/`                       | Backend health check      |
| POST   | `/api/transcriptions`     | Create a transcription    |
| GET    | `/api/transcriptions`     | Get all transcriptions    |
| GET    | `/api/transcriptions/:id` | Get a transcription by ID |
| PUT    | `/api/transcriptions/:id` | Update a transcription    |
| DELETE | `/api/transcriptions/:id` | Delete a transcription    |

### Create Transcription

**POST** `/api/transcriptions`

Example request body:

```json
{
  "title": "Meeting Notes",
  "content": "This is the transcribed meeting content."
}
```

### Get All Transcriptions

**GET** `/api/transcriptions`

Returns the saved transcription records.

### Get Transcription by ID

**GET** `/api/transcriptions/1`

Returns the transcription associated with the provided ID.

### Update Transcription

**PUT** `/api/transcriptions/1`

Example request body:

```json
{
  "title": "Updated Meeting Notes",
  "content": "Updated transcription content."
}
```

### Delete Transcription

**DELETE** `/api/transcriptions/1`

Deletes the transcription associated with the provided ID.

---

## Socket.IO Events

Socket.IO is used for real-time communication between the frontend and backend.

### Frontend to Backend

| Event                 | Description                                |
| --------------------- | ------------------------------------------ |
| `start-transcription` | Starts a new Gemini transcription session  |
| `audio-chunk`         | Sends microphone audio data to the backend |
| `stop-transcription`  | Stops the current transcription session    |

### Backend to Frontend

| Event                  | Description                                       |
| ---------------------- | ------------------------------------------------- |
| `ready`                | Indicates that the transcription session is ready |
| `transcription-status` | Provides connection and session status            |
| `transcription-update` | Sends interim and final transcription text        |
| `transcription-error`  | Sends an error message to the frontend            |

### Transcription Update Example

```json
{
  "text": "Hello, how are you?",
  "isFinal": true
}
```

The `isFinal` property indicates whether the received transcription is an interim result or a final result.

---

## How to Use

1. Open the application in your browser.
2. Allow microphone access when prompted.
3. Click the **Start Recording** button.
4. Speak clearly into your microphone.
5. View the generated transcription in real time.
6. Click **Stop Recording** when finished.
7. Save the transcription with a suitable title.
8. View saved records in the transcription history section.
9. Edit or delete previous transcriptions whenever required.

---

## Error Handling

The application handles common errors, including:

- Microphone permission denied.
- Backend connection failure.
- Gemini API connection failure.
- Audio streaming errors.
- Database connection failure.
- Invalid API requests.
- Missing or invalid transcription data.

If a connection issue occurs, verify that the backend server is running and the environment variables are configured correctly.

---

## Security Considerations

- API credentials are stored in environment variables.
- Environment files should not be committed to GitHub.
- Database queries use parameterized SQL to help prevent SQL injection.
- CORS is configured to allow the frontend origin.
- API responses provide user-friendly error messages.

---

## Future Improvements

- Support for additional languages and automatic language detection.
- Download transcription as TXT, PDF, or DOCX.
- Search and filter transcription history.
- User authentication and personalized transcription history.
- Export and share transcription records.
- Improved audio processing and recording controls.

---

## Environment Variables Summary

### Backend `.env`

| Variable         | Description                  |
| ---------------- | ---------------------------- |
| `PORT`           | Backend server port          |
| `DATABASE_URL`   | PostgreSQL connection string |
| `GEMINI_API_KEY` | Google Gemini API key        |
| `FRONTEND_URL`   | Frontend origin for CORS     |

### Frontend `.env`

| Variable       | Description          |
| -------------- | -------------------- |
| `VITE_API_URL` | Backend API base URL |

---

## License

---

**Developed using React.js, Node.js, PostgreSQL, Socket.IO, and Google Gemini Live API.**
