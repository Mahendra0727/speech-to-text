import { useState } from "react";

import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  DescriptionOutlined as DescriptionIcon,
} from "@mui/icons-material";

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
};

function History({ records = [], loading, onEdit, onDelete }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleOpenEdit = (record) => {
    setSelectedRecord(record);
    setEditTitle(record.title || "");
    setEditContent(record.content || "");
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedRecord || !editTitle.trim() || !editContent.trim()) {
      return;
    }

    try {
      setUpdating(true);

      await onEdit(selectedRecord.id, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });

      setEditOpen(false);
      setSelectedRecord(null);
    } catch (error) {
      // Error notification is handled in App.jsx
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedRecord) return;

    try {
      setDeleting(true);

      await onDelete(selectedRecord.id);

      setDeleteOpen(false);
      setSelectedRecord(null);
    } catch (error) {
      // Error notification is handled in App.jsx
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Box>
      {/* Header */}
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 2,
          mb: 3,
        }}
      >
        <Stack direction="row" sx={{ alignItems: "center", gap: 1.2 }}>
          <DescriptionIcon sx={{ color: "#4f46e5", fontSize: 25 }} />

          <Typography variant="h6" fontWeight={700}>
            Transcription History
          </Typography>
        </Stack>

        <Chip
          label={`${records.length} ${
            records.length === 1 ? "record" : "records"
          }`}
          size="small"
          sx={{
            fontWeight: 600,
            backgroundColor: "#eef0ff",
            color: "#4f46e5",
          }}
        />
      </Stack>

      {/* Loading */}
      {loading ? (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            py: 5,
          }}
        >
          <CircularProgress size={30} />
        </Box>
      ) : records.length === 0 ? (
        <Box
          sx={{
            textAlign: "center",
            py: 5,
            px: 2,
            border: "1px dashed #d1d5db",
            borderRadius: 2,
            backgroundColor: "#fafbff",
          }}
        >
          <DescriptionIcon sx={{ fontSize: 42, color: "#9ca3af", mb: 1 }} />

          <Typography fontWeight={600}>No transcriptions yet</Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Your saved transcriptions will appear here.
          </Typography>
        </Box>
      ) : (
        <Stack spacing={2}>
          {records.map((record) => (
            <Box
              key={record.id}
              sx={{
                border: "1px solid #e5e7eb",
                borderRadius: 2.5,
                p: { xs: 2, sm: 2.5 },
                backgroundColor: "#fff",
                transition: "0.2s ease",
                "&:hover": {
                  borderColor: "#c7c9f8",
                  boxShadow: "0 3px 12px rgba(0,0,0,0.04)",
                },
              }}
            >
              {/* Title and Actions */}
              <Stack
                direction="row"
                sx={{
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: 1,
                }}
              >
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  sx={{
                    color: "#172033",
                    overflowWrap: "anywhere",
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {record.title}
                </Typography>

                <Stack
                  direction="row"
                  sx={{
                    gap: 0.5,
                    flexShrink: 0,
                    mt: -0.5,
                    mr: -0.5,
                  }}
                >
                  <Tooltip title="Edit">
                    <IconButton
                      size="small"
                      onClick={() => handleOpenEdit(record)}
                      sx={{
                        color: "#4f46e5",
                        "&:hover": { backgroundColor: "#eef0ff" },
                      }}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>

                  <Tooltip title="Delete">
                    <IconButton
                      size="small"
                      onClick={() => {
                        setSelectedRecord(record);
                        setDeleteOpen(true);
                      }}
                      sx={{
                        color: "#dc2626",
                        "&:hover": { backgroundColor: "#fef2f2" },
                      }}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Stack>

              {/* Content */}
              <Typography
                variant="body2"
                sx={{
                  color: "#4b5563",
                  mt: 1.5,
                  lineHeight: 1.8,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                }}
              >
                {record.content}
              </Typography>

              {/* Date bottom right */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "flex-end",
                  mt: 2,
                  pt: 1.5,
                  borderTop: "1px solid #f0f1f3",
                }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={500}
                >
                  {formatDate(record.created_at)}
                </Typography>
              </Box>
            </Box>
          ))}
        </Stack>
      )}

      {/* Edit Dialog */}
      <Dialog
        open={editOpen}
        onClose={() => {
          if (!updating) {
            setEditOpen(false);
            setSelectedRecord(null);
          }
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle fontWeight={700}>Edit Transcription</DialogTitle>

        <DialogContent>
          <TextField
            fullWidth
            required
            label="Transcription Title"
            value={editTitle}
            onChange={(event) => setEditTitle(event.target.value)}
            margin="normal"
            error={!editTitle.trim()}
            helperText={!editTitle.trim() ? "Title is required" : ""}
          />

          <TextField
            fullWidth
            required
            multiline
            minRows={5}
            label="Transcription Content"
            value={editContent}
            onChange={(event) => setEditContent(event.target.value)}
            margin="normal"
          />
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            color="inherit"
            disabled={updating}
            onClick={() => {
              setEditOpen(false);
              setSelectedRecord(null);
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleUpdate}
            disabled={updating || !editTitle.trim() || !editContent.trim()}
          >
            {updating ? "Updating..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={deleteOpen}
        onClose={() => {
          if (!deleting) {
            setDeleteOpen(false);
            setSelectedRecord(null);
          }
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle fontWeight={700}>Delete Transcription?</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to delete this transcription? This action
            cannot be undone.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            color="inherit"
            disabled={deleting}
            onClick={() => {
              setDeleteOpen(false);
              setSelectedRecord(null);
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default History;
