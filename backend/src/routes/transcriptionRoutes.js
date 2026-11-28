import express from "express";

import {
  createTranscription,
  getTranscriptions,
  getTranscriptionById,
  updateTranscription,
  deleteTranscription,
} from "../controllers/transcriptionController.js";

const router = express.Router();

router.post("/", createTranscription);
router.get("/", getTranscriptions);
router.get("/:id", getTranscriptionById);
router.put("/:id", updateTranscription);
router.delete("/:id", deleteTranscription);

export default router;
