// Shared fetch helper: always checks res.ok and avoids parsing 204 responses
export async function apiFetch(url, options = {}) {
  const config = { ...options };

  if (options.body !== undefined) {
    config.headers = {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    };
    config.body = JSON.stringify(options.body);
  }

  const res = await fetch(url, config);

  if (!res.ok) {
    let data = {};
    try {
      data = await res.json();
    } catch {
      // Response body was not JSON
    }
    const err = new Error(data.error ?? `Server answered ${res.status}`);
    err.status = res.status;
    err.details = data.details ?? null;
    throw err;
  }

  if (res.status === 204) {
    return null;
  }

  return await res.json();
}
