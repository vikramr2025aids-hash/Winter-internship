import mongoose from 'mongoose'

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 80,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 280,
    default: '',
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium',
  },
  dueDate: {
    type: Date,
  },
  assignee: {
    type: String,
    trim: true,
    maxlength: 100,
  },
  attachments: {
    type: [String],
    default: [],
    validate: {
      validator: (urls) => urls.every((url) => /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url)),
      message: 'Task attachments must be HTTPS Cloudinary image URLs.',
    },
  },
  completed: {
    type: Boolean,
    default: false,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
  strict: 'throw',
})

export default mongoose.model('Task', taskSchema)
