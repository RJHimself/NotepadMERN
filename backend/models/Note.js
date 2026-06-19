import mongoose from 'mongoose';
import { HEX_COLOR_REGEX, NOTE_LIMITS } from '../constants/noteLimits.js';

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: '',
      maxlength: NOTE_LIMITS.TITLE_MAX_LENGTH,
      trim: true,
    },
    content: {
      type: String,
      default: '',
      maxlength: NOTE_LIMITS.CONTENT_MAX_LENGTH,
    },
    labels: {
      type: [String],
      default: [],
      validate: {
        validator(value) {
          if (!Array.isArray(value) || value.length > NOTE_LIMITS.LABELS_MAX_COUNT) return false;
          return value.every(
            (label) =>
              typeof label === 'string' &&
              label.trim().length > 0 &&
              label.length <= NOTE_LIMITS.LABEL_MAX_LENGTH
          );
        },
        message: `Labels must be a non-empty array of strings (max ${NOTE_LIMITS.LABELS_MAX_COUNT} labels, ${NOTE_LIMITS.LABEL_MAX_LENGTH} chars each)`,
      },
    },
    isPinned: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false },
    color: {
      type: String,
      default: '#ffffff',
      validate: {
        validator: (value) => HEX_COLOR_REGEX.test(value),
        message: 'Color must be a 6-digit hex code (e.g. #ffffff)',
      },
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

noteSchema.index({ userId: 1, isArchived: 1, isPinned: -1, createdAt: -1 });
noteSchema.index({ title: 'text', content: 'text', labels: 'text' });

export const Note = mongoose.model('Note', noteSchema);
