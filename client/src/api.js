export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

const SIGNED_OUT = 'Please log in again.';

export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Unable to connect. Check your internet connection and try again.', 0);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && data.error === SIGNED_OUT) dispatchEvent(new Event('roz:signed-out'));
  if (!res.ok) throw new ApiError(data.error ?? 'Something went wrong. Please try again.', res.status);
  return data;
}
