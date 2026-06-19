import { NOTE_LIMITS, isValidHexColor } from '../constants/noteLimits.js';

function labelError(labels) {
  if (!Array.isArray(labels)) return 'Labels must be an array';
  if (labels.length > NOTE_LIMITS.LABELS_MAX_COUNT) {
    return `A note may have at most ${NOTE_LIMITS.LABELS_MAX_COUNT} labels`;
  }
  for (const label of labels) {
    if (typeof label !== 'string' && typeof label !== 'number') {
      return 'Each label must be a string';
    }
    if (String(label).trim().length > NOTE_LIMITS.LABEL_MAX_LENGTH) {
      return `Each label must be at most ${NOTE_LIMITS.LABEL_MAX_LENGTH} characters`;
    }
  }
  return null;
}

export function validateNoteCreatePayload(body = {}) {
  const { title, content, labels, color, isPinned, isArchived } = body;
  const errors = [];

  if (title !== undefined && title !== null && String(title).length > NOTE_LIMITS.TITLE_MAX_LENGTH) {
    errors.push(`Title must be at most ${NOTE_LIMITS.TITLE_MAX_LENGTH} characters`);
  }
  if (content !== undefined && content !== null && String(content).length > NOTE_LIMITS.CONTENT_MAX_LENGTH) {
    errors.push(`Content must be at most ${NOTE_LIMITS.CONTENT_MAX_LENGTH} characters`);
  }
  if (labels !== undefined) {
    const labelErr = labelError(labels);
    if (labelErr) errors.push(labelErr);
  }
  if (color !== undefined && color !== null && !isValidHexColor(String(color))) {
    errors.push('Color must be a 6-digit hex code (e.g. #ffffff)');
  }
  if (isPinned !== undefined && typeof isPinned !== 'boolean') {
    errors.push('isPinned must be a boolean');
  }
  if (isArchived !== undefined && typeof isArchived !== 'boolean') {
    errors.push('isArchived must be a boolean');
  }

  return errors;
}

export function validateNoteUpdatePayload(body = {}) {
  const { title, content, labels, color } = body;
  const errors = [];

  if (title !== undefined && String(title).length > NOTE_LIMITS.TITLE_MAX_LENGTH) {
    errors.push(`Title must be at most ${NOTE_LIMITS.TITLE_MAX_LENGTH} characters`);
  }
  if (content !== undefined && String(content).length > NOTE_LIMITS.CONTENT_MAX_LENGTH) {
    errors.push(`Content must be at most ${NOTE_LIMITS.CONTENT_MAX_LENGTH} characters`);
  }
  if (labels !== undefined) {
    const labelErr = labelError(labels);
    if (labelErr) errors.push(labelErr);
  }
  if (color !== undefined && !isValidHexColor(String(color))) {
    errors.push('Color must be a 6-digit hex code (e.g. #ffffff)');
  }

  return errors;
}

export function validateNotePatchPayload(body = {}) {
  const { isPinned, isArchived, color, addLabel, removeLabel } = body;
  const errors = [];

  if (isPinned !== undefined && typeof isPinned !== 'boolean') {
    errors.push('isPinned must be a boolean');
  }
  if (isArchived !== undefined && typeof isArchived !== 'boolean') {
    errors.push('isArchived must be a boolean');
  }
  if (color !== undefined && !isValidHexColor(String(color))) {
    errors.push('Color must be a 6-digit hex code (e.g. #ffffff)');
  }
  if (addLabel !== undefined) {
    if (typeof addLabel !== 'string' && typeof addLabel !== 'number') {
      errors.push('addLabel must be a string');
    } else if (String(addLabel).trim().length > NOTE_LIMITS.LABEL_MAX_LENGTH) {
      errors.push(`addLabel must be at most ${NOTE_LIMITS.LABEL_MAX_LENGTH} characters`);
    }
  }
  if (removeLabel !== undefined) {
    if (typeof removeLabel !== 'string' && typeof removeLabel !== 'number') {
      errors.push('removeLabel must be a string');
    } else if (String(removeLabel).trim().length > NOTE_LIMITS.LABEL_MAX_LENGTH) {
      errors.push(`removeLabel must be at most ${NOTE_LIMITS.LABEL_MAX_LENGTH} characters`);
    }
  }

  return errors;
}
