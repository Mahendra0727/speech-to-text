import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { Save as SaveIcon, Mic as MicIcon } from "@mui/icons-material";

import Recorder from "./components/Recorder";
import History from "./components/History";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

function App() {
  const [socket, setSocket] = useState(null);

  const [title, setTitle] = useState("");
  const [transcription, setTranscription] = useState("");
  const [interimText, setInterimText] = useState("");

  const [records, setRecords] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [saving, setSaving] = useState(false);

  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showNotification = useCallback((message, severity = "success") => {
    setNotification({
      open: true,
      message,
      severity,
    });
  }, []);

  const handleRecorderError = useCallback(
    (message) => {
      showNotification(message, "error");
    },
    [showNotification],
  );

  const closeNotification = (_, reason) => {
    if (reason === "clickaway") return;

    setNotification((previous) => ({
      ...previous,
      open: false,
    }));
  };

  const showApiError = (error, fallbackMessage) => {
    const message = error.response?.data?.message || fallbackMessage;

    showNotification(message, "error");
  };

  // Fetch saved transcription history
  const fetchHistory = useCallback(async () => {
    try {
      setLoadingHistory(true);

      const response = await api.get("/transcriptions");

      setRecords(response.data.data || []);
    } catch (error) {
      showApiError(error, "Unable to load transcription history.");
    } finally {
      setLoadingHistory(false);
    }
  }, [showNotification]);

  // Initialize Socket.IO connection
  useEffect(() => {
    const newSocket = io(API_URL, {
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000,
    });

    setSocket(newSocket);

    const handleTranscriptionUpdate = (data) => {
      if (!data?.text) return;

      if (data.isFinal) {
        setTranscription((previous) => {
          const separator = previous && !previous.endsWith(" ") ? " " : "";

          return previous + separator + data.text.trim();
        });

        setInterimText("");
      } else {
        setInterimText(data.text);
      }
    };

    const handleTranscriptionError = (data) => {
      showNotification(
        data?.message || "Transcription service error.",
        "error",
      );
    };

    const handleConnectError = () => {
      showNotification("Unable to connect to the backend server.", "error");
    };

    const handleDisconnect = () => {
      setInterimText("");
    };

    newSocket.on("transcription-update", handleTranscriptionUpdate);
    newSocket.on("transcription-error", handleTranscriptionError);
    newSocket.on("connect_error", handleConnectError);
    newSocket.on("disconnect", handleDisconnect);

    return () => {
      newSocket.off("transcription-update", handleTranscriptionUpdate);
      newSocket.off("transcription-error", handleTranscriptionError);
      newSocket.off("connect_error", handleConnectError);
      newSocket.off("disconnect", handleDisconnect);

      newSocket.disconnect();
    };
  }, [showNotification]);

  // Load history when app opens
  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Save transcription
  const handleSave = async () => {
    const transcriptionTitle = title.trim();
    const content = transcription.trim();

    if (!transcriptionTitle) {
      showNotification("Please enter a transcription title.", "warning");
      return;
    }

    if (!content) {
      showNotification("There is no transcription content to save.", "warning");
      return;
    }

    try {
      setSaving(true);

      const response = await api.post("/transcriptions", {
        title: transcriptionTitle,
        content,
      });

      setRecords((previous) => [response.data.data, ...previous]);

      setTitle("");
      setTranscription("");
      setInterimText("");

      showNotification("Transcription saved successfully!", "success");
    } catch (error) {
      showApiError(error, "Unable to save transcription.");
    } finally {
      setSaving(false);
    }
  };

  // Edit transcription
  const handleEdit = async (id, updatedData) => {
    try {
      const response = await api.put(`/transcriptions/${id}`, updatedData);

      const updatedRecord = response.data.data;

      setRecords((previous) =>
        previous.map((record) =>
          String(record.id) === String(id) ? updatedRecord : record,
        ),
      );

      showNotification("Transcription updated successfully!", "success");
    } catch (error) {
      showApiError(error, "Unable to update transcription.");
      throw error;
    }
  };

  // Delete transcription
  const handleDelete = async (id) => {
    try {
      await api.delete(`/transcriptions/${id}`);

      setRecords((previous) =>
        previous.filter((record) => String(record.id) !== String(id)),
      );

      showNotification("Transcription deleted successfully!", "success");
    } catch (error) {
      showApiError(error, "Unable to delete transcription.");
      throw error;
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor: "#f5f7fb",
        py: { xs: 3, sm: 5 },
      }}
    >
      <Container maxWidth="md">
        {/* App Header */}
        <Box sx={{ textAlign: "center", mb: 4 }}>
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 58,
              height: 58,
              borderRadius: 3,
              backgroundColor: "#e8eaff",
              color: "#4f46e5",
              mb: 2,
            }}
          >
            <MicIcon sx={{ fontSize: 32 }} />
          </Box>

          <Typography variant="h4" fontWeight={700} sx={{ color: "#172033" }}>
            Speech to Text
          </Typography>

          <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
            Convert your speech into text and save your transcriptions.
          </Typography>
        </Box>

        {/* Recording Section */}
        <Card
          elevation={0}
          sx={{
            border: "1px solid #e5e7eb",
            borderRadius: 3,
            mb: 3,
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
              Record Audio
            </Typography>

            <Recorder socket={socket} onError={handleRecorderError} />

            <TextField
              fullWidth
              required
              label="Transcription Title"
              placeholder="Enter transcription title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              error={!title.trim() && title.length > 0}
              helperText="Title is required"
              sx={{ mt: 3, mb: 2 }}
            />

            <TextField
              fullWidth
              multiline
              minRows={6}
              label="Transcription"
              placeholder="Your transcribed text will appear here..."
              value={
                transcription +
                (interimText ? `${transcription ? " " : ""}${interimText}` : "")
              }
              onChange={(event) => {
                setTranscription(event.target.value);
                setInterimText("");
              }}
            />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              sx={{
                justifyContent: "flex-end",
                mt: 2,
              }}
            >
              <Button
                variant="contained"
                size="large"
                startIcon={
                  saving ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <SaveIcon />
                  )
                }
                onClick={handleSave}
                disabled={saving || !title.trim() || !transcription.trim()}
                sx={{
                  minWidth: 170,
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: 2,
                  py: 1.2,
                }}
              >
                {saving ? "Saving..." : "Save Transcription"}
              </Button>
            </Stack>
          </CardContent>
        </Card>

        {/* History */}
        <Card
          elevation={0}
          sx={{
            border: "1px solid #e5e7eb",
            borderRadius: 3,
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <History
              records={records}
              loading={loadingHistory}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </CardContent>
        </Card>
      </Container>

      {/* Notifications */}
      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={closeNotification}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          onClose={closeNotification}
          severity={notification.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default App;
