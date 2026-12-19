export function withBase(path = '') {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  return `${base}${String(path).replace(/^\//, '')}`;
}

export function asset(path) {
  return withBase(`assets/${String(path).replace(/^\//, '')}`);
}
