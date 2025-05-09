
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { checkPermission } from '../middleware/check-permission';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const router = express.Router();

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/media';
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const mimetype = allowedTypes.test(file.mimetype);
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed'));
  }
});

// Get all media files
router.get('/api/admin/media', checkPermission('admin'), async (req, res) => {
  try {
    const result = await db.execute(sql`
      SELECT * FROM media_library 
      ORDER BY uploaded_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching media:', error);
    res.status(500).json({ error: 'Failed to fetch media' });
  }
});

// Upload new media
router.post('/api/admin/media/upload', checkPermission('admin'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const result = await db.execute(sql`
      INSERT INTO media_library (
        filename,
        original_name,
        mime_type,
        file_size,
        uploaded_by,
        title,
        rel,
        slug
      ) VALUES (
        ${req.file.filename},
        ${req.file.originalname},
        ${req.file.mimetype},
        ${req.file.size},
        ${req.user.id},
        ${req.body.title},
        ${req.body.rel},
        ${req.body.slug}
      ) RETURNING *
    `);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error uploading media:', error);
    res.status(500).json({ error: 'Failed to upload media' });
  }
});

// Delete media
router.delete('/api/admin/media/:id', checkPermission('admin'), async (req, res) => {
  try {
    const result = await db.execute(sql`
      DELETE FROM media_library 
      WHERE id = ${req.params.id}
      RETURNING filename
    `);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Media not found' });
    }

    const filePath = path.join('uploads/media', result.rows[0].filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting media:', error);
    res.status(500).json({ error: 'Failed to delete media' });
  }
});

export default router;
