import { pool } from "../config/database.js";

const isValidId = (id) => {
  return /^\d+$/.test(id) && Number(id) > 0;
};

// CREATE transcription
export const createTranscription = async (req, res, next) => {
  try {
    const { title, content } = req.body || {};

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Transcription content is required",
      });
    }

    const safeTitle =
      typeof title === "string" && title.trim()
        ? title.trim()
        : "Untitled Transcription";

    const result = await pool.query(
      `INSERT INTO transcriptions (title, content)
       VALUES ($1, $2)
       RETURNING *`,
      [safeTitle, content.trim()],
    );

    return res.status(201).json({
      success: true,
      message: "Transcription saved successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// READ all transcriptions
export const getTranscriptions = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT * FROM transcriptions
       ORDER BY created_at DESC`,
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

// READ single transcription
export const getTranscriptionById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transcription ID",
      });
    }

    const result = await pool.query(
      "SELECT * FROM transcriptions WHERE id = $1",
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Transcription not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE transcription
export const updateTranscription = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body || {};

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transcription ID",
      });
    }

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Transcription content cannot be empty",
      });
    }

    const safeTitle =
      typeof title === "string" && title.trim()
        ? title.trim()
        : "Untitled Transcription";

    const result = await pool.query(
      `UPDATE transcriptions
       SET title = $1,
           content = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [safeTitle, content.trim(), id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Transcription not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Transcription updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// DELETE transcription
export const deleteTranscription = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transcription ID",
      });
    }

    const result = await pool.query(
      "DELETE FROM transcriptions WHERE id = $1 RETURNING id",
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Transcription not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Transcription deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
