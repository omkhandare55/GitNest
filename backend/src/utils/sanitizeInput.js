import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

const sanitizeOptions = {
  ALLOWED_TAGS: [],
  ALLOWED_ATTR: [],
  KEEP_CONTENT: true,
};

export const sanitizePlainText = (value) => {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'string') return value;

  return DOMPurify
    .sanitize(value, sanitizeOptions)
    .replace(/\0/g, '')
    .trim();
};

export const sanitizeStringList = (value) => {
  if (!Array.isArray(value)) return value;
  return value.map((entry) => sanitizePlainText(entry));
};

export const hasMongoOperatorShape = (value) => {
  if (Array.isArray(value)) return value.some(hasMongoOperatorShape);
  if (!value || typeof value !== 'object') return false;

  return Object.entries(value).some(
    ([key, nestedValue]) =>
      key.startsWith('$') ||
      key.includes('.') ||
      hasMongoOperatorShape(nestedValue),
  );
};
