import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";

import { connectDatabase } from "./config/database.js";
import transcriptionRoutes from "./routes/transcriptionRoutes.js";
import { createGeminiSession } from "./services/geminiService.js";

const app = express();
const server = http.createServer(app);

const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

const io = new Server(server, {
  cors: {
    origin: frontendUrl,
    methods: ["GET", "POST"],
  },
});

app.use(
  cors({
    origin: frontendUrl,
  }),
);

app.use(express.json({ limit: "1mb" }));

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Speech to Text API is running",
  });
});

// Transcription CRUD APIs
app.use("/api/transcriptions", transcriptionRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// Global REST API error handler
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body",
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again.",
  });
});

// Socket.IO real-time transcription
io.on("connection", (socket) => {
  let session = null;
  let connecting = false;
  let shouldStop = false;

  const closeSession = async () => {
    const currentSession = session;
    session = null;

    if (currentSession) {
      try {
        await currentSession.close();
      } catch {
        // Session may already be closed.
      }
    }
  };

  // Start transcription
  socket.on("start-transcription", async () => {
    if (session || connecting) return;

    connecting = true;
    shouldStop = false;

    try {
      const newSession = await createGeminiSession(socket);

      connecting = false;

      // Stop if the user disconnected or cancelled recording
      if (!socket.connected || shouldStop) {
        try {
          await newSession.close();
        } catch {
          // Session may already be closed.
        }

        return;
      }

      session = newSession;

      // IMPORTANT: Recorder.jsx listens for "ready"
      socket.emit("ready");

      socket.emit("transcription-status", {
        status: "ready",
      });
    } catch (error) {
      connecting = false;

      // Log the actual error without exposing the API key
      console.error("Gemini connection error:", error?.message || error);

      socket.emit("transcription-error", {
        message:
          "Unable to start transcription. Please check your Gemini API configuration.",
      });
    }
  });

  // Receive audio chunks from frontend
  socket.on("audio-chunk", async (audioData) => {
    if (!session || typeof audioData !== "string") {
      return;
    }

    try {
      await session.sendRealtimeInput({
        audio: {
          data: audioData,
          mimeType: "audio/pcm;rate=16000",
        },
      });
    } catch (error) {
      console.error("Audio streaming error:", error?.message || error);

      socket.emit("transcription-error", {
        message: "Audio streaming failed. Please restart recording.",
      });

      await closeSession();
    }
  });

  // Stop transcription
  socket.on("stop-transcription", async () => {
    shouldStop = true;

    if (!session) return;

    const currentSession = session;
    session = null;

    try {
      await currentSession.sendRealtimeInput({
        audioStreamEnd: true,
      });
    } catch {
      // Ignore errors while ending the audio stream.
    }

    try {
      await currentSession.close();
    } catch {
      // Session may already be closed.
    }

    socket.emit("transcription-status", {
      status: "disconnected",
    });
  });

  // Handle frontend disconnection
  socket.on("disconnect", async () => {
    shouldStop = true;
    await closeSession();
  });
});

// Start backend
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDatabase();

    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup error:", error?.message || error);

    process.exit(1);
  }
};

startServer();
