const cloudinary = require('cloudinary').v2;

let configured = false;

// Configure lazily so it works regardless of when dotenv.config() runs.
const ensureConfigured = () => {
  if (configured) return;

  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    const error = new Error('File upload service is not configured');
    error.statusCode = 500;
    throw error;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true
  });
  configured = true;
};

/**
 * Upload one in-memory file (Multer memory storage) to Cloudinary.
 * Returns an object shaped like the Challenge.images sub-document.
 *
 * @param {Object} file   Multer file ({ buffer, mimetype, originalname })
 * @param {String} folder Cloudinary folder, e.g. 'samadhansetu/challenges'
 */
const uploadToCloudinary = async (file, folder = 'samadhansetu/challenges') => {
  ensureConfigured();

  // PDFs are stored as 'raw', images as 'image'
  const resourceType = file.mimetype === 'application/pdf' ? 'raw' : 'image';

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType,
          originalName: file.originalname
        });
      }
    );
    stream.end(file.buffer);
  });
};

/**
 * Delete a previously uploaded file (used for cleanup if a later step fails).
 * Never throws - cleanup failure must not hide the original error.
 */
const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  try {
    ensureConfigured();
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (error) {
    console.error(`Cloudinary cleanup failed for ${publicId}:`, error.message);
  }
};

module.exports = { uploadToCloudinary, deleteFromCloudinary };