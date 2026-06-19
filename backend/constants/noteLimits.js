export const NOTE_LIMITS = {
  TITLE_MAX_LENGTH: 200,
  CONTENT_MAX_LENGTH: 10_000,
  LABELS_MAX_COUNT: 20,
  LABEL_MAX_LENGTH: 50,
};

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function isValidHexColor(color) {
  return typeof color === 'string' && HEX_COLOR_REGEX.test(color);
}
