export const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export function getToken(): string | null {
    return localStorage.getItem("token");
}

export function setToken(token: string): void {
    localStorage.setItem("token", token);
}

export function clearToken(): void {
    localStorage.removeItem("token");
}

export async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const token = getToken();
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string>),
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });
    } catch {
        throw new Error(
            "Cannot reach the server. Please check your connection or try again in a moment."
        );
    }

    const rawText = await response.text();
    let data: Record<string, unknown> = {};
    if (rawText) {
        try {
            data = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
            // Handle HTML/text responses (e.g., 502 while cloud server is waking up)
            if (!response.ok) {
                throw new Error(
                    "Server is waking up or temporarily unavailable. Please try again in a few seconds."
                );
            }
        }
    }

    if (!response.ok) {
        const message =
            typeof data.error === "string"
                ? data.error
                : `Request failed (${response.status})`;
        throw new Error(message);
    }

    return data as T;
}
