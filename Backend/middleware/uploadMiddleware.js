const multer = require('multer');

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per file
const MAX_FILES = 5; // matches the limit in the Challenge model

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

// Files stay in memory (req.files[i].buffer) and are streamed to Cloudinary.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      const error = new Error('Only JPG, PNG, WEBP images and PDF files are allowed');
      error.statusCode = 400;
      return cb(error);
    }
    cb(null, true);
  }
});

// The mimetype comes from the client and can be faked, so also check the
// real file signature (magic bytes) of the uploaded content.
const matchesSignature = (file) => {
  const b = file.buffer;
  if (!b || b.length < 12) return false;

  switch (file.mimetype) {
    case 'image/jpeg':
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'image/png':
      return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/webp':
      return b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP';
    case 'application/pdf':
      return b.toString('ascii', 0, 5) === '%PDF-';
    default:
      return false;
  }
};

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

/**
 * Accepts up to 5 files in the multipart field "images" (JPG/PNG/WEBP/PDF, max 5 MB each).
 * On success, files are available as req.files (possibly an empty array).
 * Any upload problem is returned as { success: false, message } with HTTP 400.
 */
const uploadChallengeFiles = (req, res, next) => {
  upload.array('images', MAX_FILES)(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return fail(res, 400, 'Each file must be 5 MB or smaller');
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
          return fail(res, 400, `You can upload a maximum of ${MAX_FILES} files in the "images" field`);
        }
        return fail(res, 400, err.message);
      }
      return fail(res, err.statusCode || 400, err.message);
    }

    req.files = req.files || [];

    const invalid = req.files.find((file) => !matchesSignature(file));
    if (invalid) {
      return fail(res, 400, `"${invalid.originalname}" is not a valid ${invalid.mimetype} file`);
    }

    next();
  });
};

module.exports = { uploadChallengeFiles, MAX_FILE_SIZE, MAX_FILES, ALLOWED_MIME_TYPES };