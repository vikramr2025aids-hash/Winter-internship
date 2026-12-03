import { v2 as cloudinary } from 'cloudinary'

function getCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    const error = new Error('Image uploads are not configured on the server.')
    error.status = 503
    error.code = 'CLOUDINARY_NOT_CONFIGURED'
    throw error
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  })

  return cloudinary
}

export function uploadTaskImage(file) {
  const service = getCloudinary()

  return new Promise((resolve, reject) => {
    const stream = service.uploader.upload_stream({
      folder: 'pulseworks/tasks',
      resource_type: 'image',
    }, (error, result) => {
      if (error) {
        reject(error)
        return
      }

      if (!result?.secure_url?.startsWith('https://res.cloudinary.com/') || !result.public_id) {
        reject(new Error('Cloudinary returned an invalid image URL.'))
        return
      }

      resolve({ url: result.secure_url, publicId: result.public_id })
    })

    stream.end(file.buffer)
  })
}

export async function deleteTaskImages(assets) {
  if (assets.length === 0) return

  const service = getCloudinary()
  const results = await Promise.allSettled(
    assets.map(({ publicId }) => service.uploader.destroy(publicId, { resource_type: 'image' })),
  )

  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('Unable to clean up an uploaded task image:', result.reason)
    }
  }
}
