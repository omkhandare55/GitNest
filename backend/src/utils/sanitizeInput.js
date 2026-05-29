import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

const sanitizeOptions = {
  ALLOWED_TAGS: [],
  ALLOWED_ATTR: [],
  KEEP_CONTENT: true,
};

const htmlTagNames = [
  'a', 'abbr', 'address', 'area', 'article', 'aside', 'audio', 'b', 'base',
  'bdi', 'bdo', 'blockquote', 'body', 'br', 'button', 'canvas', 'caption',
  'cite', 'code', 'col', 'colgroup', 'data', 'datalist', 'dd', 'del',
  'details', 'dfn', 'dialog', 'div', 'dl', 'dt', 'em', 'embed', 'fieldset',
  'figcaption', 'figure', 'footer', 'form', 'h[1-6]', 'head', 'header',
  'hgroup', 'hr', 'html', 'i', 'iframe', 'img', 'input', 'ins', 'kbd',
  'label', 'legend', 'li', 'link', 'main', 'map', 'mark', 'menu', 'meta',
  'meter', 'nav', 'object', 'ol', 'optgroup', 'option', 'output', 'p',
  'picture', 'pre', 'progress', 'q', 'rp', 'rt', 'ruby', 's', 'samp',
  'script', 'search', 'section', 'select', 'slot', 'small', 'source',
  'span', 'strong', 'style', 'sub', 'summary', 'sup', 'svg', 'table',
  'tbody', 'td', 'template', 'textarea', 'tfoot', 'th', 'thead', 'time',
  'title', 'tr', 'track', 'u', 'ul', 'var', 'video', 'wbr',
].join('|');

const htmlTagPattern = new RegExp(`</?(?:${htmlTagNames})\\b[^>]*>`, 'i');

export const sanitizePlainText = (value) => {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'string') return value;

  return value.replace(/\0/g, '').trim();
};

export const sanitizeHtmlText = (value) => {
  if (value === undefined || value === null) return value;
  if (typeof value !== 'string') return value;

  const cleanedValue = sanitizePlainText(value);
  if (!htmlTagPattern.test(cleanedValue)) return cleanedValue;

  return DOMPurify
    .sanitize(cleanedValue, sanitizeOptions)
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
