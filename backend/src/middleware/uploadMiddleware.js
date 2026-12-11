import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new ApiError(400, `Unsupported file type: ${file.mimetype}. Allowed: JPEG, PNG, WEBP, PDF.`));
    }
    cb(null, true);
  },
});

export const storeUploadedFile = async (file, folder = 'craftconnect') => {
  if (!file) return null;

  if (isCloudinaryConfigured) {
    const resourceType = file.mimetype === 'application/pdf' ? 'raw' : 'image';
    const dataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      folder,
      resource_type: resourceType,
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  // Safe local upload fallback when Cloudinary credentials are not configured
  const uploadsDir = path.resolve(process.cwd(), 'uploads', folder);
  fs.mkdirSync(uploadsDir, { recursive: true });
  const ext = path.extname(file.originalname) || (file.mimetype === 'application/pdf' ? '.pdf' : '.png');
  const safeBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  const filename = `${Date.now()}-${safeBase}${ext}`;
  const fullPath = path.join(uploadsDir, filename);
  fs.writeFileSync(fullPath, file.buffer);

  return {
    url: `/uploads/${folder}/${filename}`,
    publicId: `local:${folder}/${filename}`,
  };
};
