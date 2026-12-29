const streamifier = require('streamifier');
const cloudinary = require('../config/cloudinary');

exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const folder = req.query.folder || 'wholesalemart';

    try {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder, resource_type: 'auto' },
          (error, resData) => {
            if (error) reject(error);
            else resolve(resData);
          }
        );
        streamifier.createReadStream(req.file.buffer).pipe(stream);
      });

      return res.json({
        url: result.secure_url,
        publicId: result.public_id,
      });
    } catch (cloudErr) {
      // Fallback to inline base64 data URI if Cloudinary is unreachable or unconfigured
      const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      return res.json({
        url: base64,
        publicId: `local-${Date.now()}`,
        fallback: true,
      });
    }
  } catch (err) {
    console.error('uploadImage error:', err);
    res.status(500).json({ message: 'Image upload failed' });
  }
};
