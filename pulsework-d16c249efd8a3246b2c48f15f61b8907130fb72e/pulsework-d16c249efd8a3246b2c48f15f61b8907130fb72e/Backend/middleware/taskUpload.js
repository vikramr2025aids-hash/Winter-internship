import multer from 'multer'

export const maxImageSize = 5 * 1024 * 1024

export const taskUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxImageSize, files: 5 },
  fileFilter(req, file, callback) {
    if (!file.mimetype.startsWith('image/')) {
      const error = new Error('Only image attachments are allowed.')
      error.status = 400
      callback(error)
      return
    }
    callback(null, true)
  },
})
