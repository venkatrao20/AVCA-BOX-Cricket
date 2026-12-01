const crypto = require('crypto');
const config = require('../config');
const { query } = require('../db/pool');
const ApiError = require('../utils/ApiError');

const cloudinaryConfigured = () => {
  const { cloudName, apiKey, apiSecret } = config.cloudinary;
  return Boolean(cloudName && apiKey && apiSecret);
};

const signUpload = async (req, res) => {
  if (!cloudinaryConfigured()) throw new ApiError(503, 'Media uploads are not configured yet.');

  const { resourceType } = req.body;
  const purpose = req.body.purpose;
  if (!['image', 'video'].includes(resourceType) || (purpose === 'avatar' && resourceType !== 'image')) {
    throw new ApiError(422, 'Choose a supported image or video file.');
  }
  if (purpose !== 'avatar' && purpose !== 'venue') throw new ApiError(422, 'Invalid upload purpose.');
  if (purpose === 'venue' && req.user.role !== 'admin') throw new ApiError(403, 'Administrator access required');

  const folder = purpose === 'avatar' ? 'avca/profiles' : 'avca/venue';
  const publicId = `${purpose === 'avatar' ? `player-${req.user.id}` : 'venue'}-${crypto.randomUUID()}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder, overwrite: 'false', public_id: publicId, timestamp };
  const signatureBase = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  const signature = crypto.createHash('sha1').update(`${signatureBase}${config.cloudinary.apiSecret}`).digest('hex');

  res.json({
    success: true,
    upload: {
      cloudName: config.cloudinary.cloudName,
      apiKey: config.cloudinary.apiKey,
      signature,
      resourceType,
      ...params,
    },
  });
};

const isCloudinaryUrl = (url, folder) => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' &&
      parsed.hostname === 'res.cloudinary.com' &&
      parsed.pathname.includes(`/${folder}/`);
  } catch {
    return false;
  }
};

const updateAvatar = async (req, res) => {
  const { url } = req.body;
  if (!isCloudinaryUrl(url, 'avca/profiles')) throw new ApiError(422, 'Upload a profile image first.');
  const { rows } = await query(
    `UPDATE users SET avatar_url = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id, full_name, email, phone, role, player_role, avatar_url, created_at`,
    [url, req.user.id]
  );
  res.json({ success: true, message: 'Profile photo updated.', user: toPublicUser(rows[0]) });
};

const toPublicUser = (user) => ({
  id: user.id,
  fullName: user.full_name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  playerRole: user.player_role,
  avatarUrl: user.avatar_url,
  createdAt: user.created_at,
});

const listPublished = async (req, res) => {
  const { rows } = await query(
    `SELECT id, url, resource_type, title, created_at
     FROM venue_media WHERE is_published = TRUE ORDER BY created_at DESC LIMIT 50`
  );
  res.json({ success: true, media: rows });
};

const listAdmin = async (req, res) => {
  const { rows } = await query(
    `SELECT id, url, resource_type, title, is_published, created_at
     FROM venue_media ORDER BY created_at DESC LIMIT 100`
  );
  res.json({ success: true, media: rows });
};

const createMedia = async (req, res) => {
  const { url, resourceType, title } = req.body;
  if (!['image', 'video'].includes(resourceType) || !isCloudinaryUrl(url, 'avca/venue')) {
    throw new ApiError(422, 'Upload a supported venue photo or video first.');
  }
  const { rows } = await query(
    `INSERT INTO venue_media (url, resource_type, title, created_by)
     VALUES ($1, $2, $3, $4)
     RETURNING id, url, resource_type, title, is_published, created_at`,
    [url, resourceType, title.trim(), req.user.id]
  );
  res.status(201).json({ success: true, media: rows[0] });
};

const setPublished = async (req, res) => {
  const { isPublished } = req.body;
  const { rows } = await query(
    `UPDATE venue_media SET is_published = $1
     WHERE id = $2
     RETURNING id, url, resource_type, title, is_published, created_at`,
    [isPublished, req.params.id]
  );
  if (!rows[0]) throw new ApiError(404, 'Media item not found.');
  res.json({ success: true, media: rows[0] });
};

module.exports = { signUpload, updateAvatar, listPublished, listAdmin, createMedia, setPublished };
