import { useCallback, useEffect, useRef, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";

import { Mic as MicIcon, Stop as StopIcon } from "@mui/icons-material";

const TARGET_SAMPLE_RATE = 16000;

function convertFloat32ToInt16(input) {
  const output = new Int16Array(input.length);

  for (let i = 0; i < input.length; i++) {
    const sample = Math.max(-1, Math.min(1, input[i]));

    output[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
  }

  return output;
}

function resampleAudio(input, inputRate, outputRate) {
  if (inputRate === outputRate) {
    return input;
  }

  const ratio = inputRate / outputRate;
  const outputLength = Math.floor(input.length / ratio);
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(Math.floor((i + 1) * ratio), input.length);

    let sum = 0;
    let count = 0;

    for (let j = start; j < end; j++) {
      sum += input[j];
      count++;
    }

    output[i] = count > 0 ? sum / count : 0;
  }

  return output;
}

function convertToBase64(int16Data) {
  const bytes = new Uint8Array(int16Data.buffer);
  let binary = "";

  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }

  return btoa(binary);
}

function Recorder({ socket, onError }) {
  const [isStarting, setIsStarting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");

  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const sourceRef = useRef(null);
  const processorRef = useRef(null);
  const muteGainRef = useRef(null);
  const timeoutRef = useRef(null);

  const startingRef = useRef(false);
  const recordingRef = useRef(false);

  const cleanupAudio = useCallback(async () => {
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    if (muteGainRef.current) {
      muteGainRef.current.disconnect();
      muteGainRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
      });

      streamRef.current = null;
    }

    if (audioContextRef.current) {
      const context = audioContextRef.current;
      audioContextRef.current = null;

      if (context.state !== "closed") {
        await context.close().catch(() => {});
      }
    }
  }, []);

  const resetRecording = useCallback(async () => {
    startingRef.current = false;
    recordingRef.current = false;

    setIsStarting(false);
    setIsRecording(false);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    await cleanupAudio();
  }, [cleanupAudio]);

  const startAudio = useCallback(async () => {
    if (recordingRef.current) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;

      const audioContext = new window.AudioContext({
        sampleRate: TARGET_SAMPLE_RATE,
      });

      audioContextRef.current = audioContext;

      if (audioContext.state === "suspended") {
        await audioContext.resume();
      }

      const source = audioContext.createMediaStreamSource(stream);
      sourceRef.current = source;

      const processor = audioContext.createScriptProcessor(4096, 1, 1);

      processorRef.current = processor;

      // Prevent microphone audio from playing through speakers.
      const muteGain = audioContext.createGain();
      muteGain.gain.value = 0;
      muteGainRef.current = muteGain;

      processor.onaudioprocess = (event) => {
        if (!recordingRef.current || !socket?.connected) return;

        const input = event.inputBuffer.getChannelData(0);

        const resampled = resampleAudio(
          input,
          audioContext.sampleRate,
          TARGET_SAMPLE_RATE,
        );

        const int16Data = convertFloat32ToInt16(resampled);
        const audioData = convertToBase64(int16Data);

        socket.emit("audio-chunk", audioData);
      };

      source.connect(processor);
      processor.connect(muteGain);
      muteGain.connect(audioContext.destination);

      recordingRef.current = true;
      startingRef.current = false;

      setIsStarting(false);
      setIsRecording(true);
    } catch (error) {
      await resetRecording();

      onError?.(
        error.name === "NotAllowedError"
          ? "Microphone permission denied. Please allow microphone access."
          : "Unable to start microphone. Please try again.",
      );

      socket?.emit("stop-transcription");
    }
  }, [socket, onError, resetRecording]);

  // Listen for backend events.
  useEffect(() => {
    if (!socket) return;

    const handleReady = () => {
      if (!startingRef.current) return;

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      startAudio();
    };

    const handleError = (data) => {
      if (!startingRef.current && !recordingRef.current) return;

      resetRecording();

      onError?.(data?.message || "Transcription service error.");
    };

    const handleDisconnect = () => {
      if (startingRef.current || recordingRef.current) {
        resetRecording();

        onError?.("Server connection lost. Please try recording again.");
      }
    };

    socket.on("ready", handleReady);
    socket.on("transcription-error", handleError);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off("ready", handleReady);
      socket.off("transcription-error", handleError);
      socket.off("disconnect", handleDisconnect);
    };
  }, [socket, startAudio, resetRecording, onError]);

  // Start recording
  const handleStart = () => {
    if (!socket?.connected) {
      onError?.("Server is not connected. Please try again.");
      return;
    }

    if (startingRef.current || recordingRef.current) return;

    startingRef.current = true;

    setIsStarting(true);
    setConnectionStatus("connecting");

    timeoutRef.current = setTimeout(() => {
      if (!startingRef.current) return;

      resetRecording();

      socket.emit("stop-transcription");

      onError?.("Connection is taking too long. Please try again.");
    }, 60000);

    socket.emit("start-transcription");
  };

  // Stop recording
  const handleStop = async () => {
    if (!startingRef.current && !recordingRef.current) return;

    socket?.emit("stop-transcription");

    await resetRecording();
    setConnectionStatus("disconnected");
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      startingRef.current = false;
      recordingRef.current = false;

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      cleanupAudio();
    };
  }, [cleanupAudio]);

  // Update connection status
  useEffect(() => {
    if (!socket) return;

    const updateStatus = () => {
      setConnectionStatus(socket.connected ? "connected" : "disconnected");
    };

    updateStatus();

    socket.on("connect", updateStatus);
    socket.on("disconnect", updateStatus);

    return () => {
      socket.off("connect", updateStatus);
      socket.off("disconnect", updateStatus);
    };
  }, [socket]);

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        sx={{
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Typography fontWeight={600}>Live Speech Recognition</Typography>

          <Typography variant="body2" color="text.secondary">
            Speak into your microphone to convert speech into text.
          </Typography>
        </Box>

        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: { xs: "flex-start", sm: "flex-end" },
            gap: 1,
          }}
        >
          {!isRecording && !isStarting && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<MicIcon />}
              onClick={handleStart}
              disabled={!socket?.connected}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                minWidth: 145,
              }}
            >
              Start Recording
            </Button>
          )}

          {isStarting && (
            <Button
              variant="contained"
              disabled
              startIcon={<CircularProgress size={16} color="inherit" />}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                minWidth: 145,
              }}
            >
              Connecting...
            </Button>
          )}

          {isRecording && (
            <Button
              variant="contained"
              color="error"
              startIcon={<StopIcon />}
              onClick={handleStop}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                minWidth: 145,
              }}
            >
              Stop Recording
            </Button>
          )}
        </Stack>
      </Stack>

      <Box sx={{ mt: 2 }}>
        {isRecording && (
          <Alert severity="success">
            Recording is in progress. Start speaking.
          </Alert>
        )}

        {isStarting && (
          <Alert severity="info">
            Connecting to transcription service. Please wait...
          </Alert>
        )}

        {!isRecording && !isStarting && (
          <Typography variant="caption" color="text.secondary">
            {connectionStatus === "connected"
              ? "Server connected. Ready to record."
              : "Waiting for server connection..."}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

export default Recorder;
