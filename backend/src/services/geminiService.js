import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing in environment variables");
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    baseUrl: "https://generativelanguage.googleapis.com",
  },
});

export const createGeminiSession = async (socket) => {
  const session = await ai.live.connect({
    model: "gemini-3.5-transcribe-live",

    config: {
      responseModalities: ["TEXT"],
      inputAudioTranscription: {},
    },

    callbacks: {
      onopen: () => {
        socket.emit("transcription-status", {
          status: "connected",
        });
      },

      onmessage: (message) => {
        const content = message.serverContent;

        if (!content) return;

        // Interim transcription
        const interimText = content.interimInputTranscription?.text;

        if (interimText) {
          socket.emit("transcription-update", {
            text: interimText,
            isFinal: false,
          });
        }

        // Final transcription
        const finalText = content.inputTranscription?.text;

        if (finalText) {
          socket.emit("transcription-update", {
            text: finalText,
            isFinal: true,
          });
        }
      },

      onerror: (error) => {
        console.error("Gemini Live error:", error?.message || error);

        socket.emit("transcription-error", {
          message:
            "Unable to connect to the transcription service. Please try again.",
        });
      },

      onclose: () => {
        socket.emit("transcription-status", {
          status: "disconnected",
        });
      },
    },
  });

  return session;
};
