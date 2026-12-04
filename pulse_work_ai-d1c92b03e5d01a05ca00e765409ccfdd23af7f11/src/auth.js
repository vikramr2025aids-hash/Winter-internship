const apiBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export async function authRequest(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return null;
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || "Authentication request failed");
    error.status = response.status;
    throw error;
  }
  return result.data;
}
