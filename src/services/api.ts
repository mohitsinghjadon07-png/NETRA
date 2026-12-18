
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ''
).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const controller = new AbortController();

  const timeout = window.setTimeout(
    () => controller.abort(),
    12000
  );

  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        ...init,
        headers,
        signal: controller.signal
      }
    );

    if (!response.ok) {
      const message = await response.text().catch(() => '');
      throw new ApiError(
        message || `API request failed: ${response.status}`,
        response.status
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return await response.json() as T;

  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (
      error instanceof DOMException &&
      error.name === 'AbortError'
    ) {
      throw new ApiError('API request timed out.');
    }

    throw new ApiError(
      error instanceof Error
        ? error.message
        : 'Unknown API error'
    );

  } finally {
    window.clearTimeout(timeout);
  }
}
