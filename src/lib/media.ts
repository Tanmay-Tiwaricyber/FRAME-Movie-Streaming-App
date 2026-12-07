export function mediaSrc(value?: string | null): string | undefined {
  if (!value) return undefined;
  if (value.startsWith('/sapi/img/')) return `/api/v1/image/${encodeURIComponent(value.slice('/sapi/img/'.length))}`;
  if (value.startsWith('/sapi/pimg?')) return `/api/v1/image/${encodeURIComponent(value.slice('/sapi/pimg?'.length))}`;
  return value;
}
