const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export function getAuthToken(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem("medicheck_token");
  }
  return null;
}

export function setAuthToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("medicheck_token", token);
  }
}

export function removeAuthToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("medicheck_token");
    localStorage.removeItem("medicheck_user");
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Include Gemini API Key if configured by user in local storage or environment
  const userGeminiKey =
    (typeof window !== "undefined" ? localStorage.getItem("gemini_api_key") : null) ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (userGeminiKey && !headers.has("x-gemini-key")) {
    headers.set("x-gemini-key", userGeminiKey);
  }

  // If not FormData, default to application/json
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const url = `${API_BASE}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errorDetail = `Request failed with status ${res.status}`;
    try {
      const errJson = await res.json();
      errorDetail = errJson.detail || errJson.message || errorDetail;
    } catch {
      // ignore
    }
    throw new Error(errorDetail);
  }

  if (res.status === 204) {
    return {} as T;
  }

  return res.json();
}

export const api = {
  auth: {
    login: (credentials: { email: string; password: string }) =>
      request<{ access_token: string; user: any }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      }),
    register: (userData: { email: string; password: string; full_name?: string }) =>
      request<{ access_token: string; user: any }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(userData),
      }),
    me: () => request<any>("/auth/me"),
    changePassword: (data: { current_password: string; new_password: string }) =>
      request<any>("/auth/change-password", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  medicines: {
    list: (params?: { search?: string; category?: string; manufacturer?: string; dosage_form?: string }) => {
      const q = new URLSearchParams();
      if (params?.search) q.set("search", params.search);
      if (params?.category) q.set("category", params.category);
      if (params?.manufacturer) q.set("manufacturer", params.manufacturer);
      if (params?.dosage_form) q.set("dosage_form", params.dosage_form);
      return request<any[]>(`/medicines?${q.toString()}`);
    },
    search: (query: string) => request<any[]>(`/medicines/search?q=${encodeURIComponent(query)}`),
    getById: (id: number | string) => request<any>(`/medicines/${id}`),
  },
  scans: {
    create: (formData: FormData) =>
      request<any>("/scans", {
        method: "POST",
        body: formData,
      }),
    list: (params?: { search?: string; expiry_status?: string; screening_status?: string }) => {
      const q = new URLSearchParams();
      if (params?.search) q.set("search", params.search);
      if (params?.expiry_status) q.set("expiry_status", params.expiry_status);
      if (params?.screening_status) q.set("screening_status", params.screening_status);
      return request<any[]>(`/scans?${q.toString()}`);
    },
    getById: (id: number | string) => request<any>(`/scans/${id}`),
    updateOcr: (scanId: number | string, edits: any) =>
      request<any>(`/scans/${scanId}/ocr`, {
        method: "PUT",
        body: JSON.stringify(edits),
      }),
    delete: (id: number | string) =>
      request<any>(`/scans/${id}`, {
        method: "DELETE",
      }),
  },
  assistant: {
    chat: (data: { content: string; scan_id?: number; session_id?: number }) =>
      request<{
        session_id: number;
        message_id: number;
        role: string;
        content: string;
        sources: any[];
        provider: string;
      }>("/assistant/chat", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    getSessions: () => request<any[]>("/assistant/sessions"),
    getSession: (sessionId: number | string) => request<any>(`/assistant/sessions/${sessionId}`),
    deleteSession: (sessionId: number | string) =>
      request<any>(`/assistant/sessions/${sessionId}`, {
        method: "DELETE",
      }),
  },
  reports: {
    getDashboard: () => request<any>("/reports/dashboard"),
    getOverview: () => request<any>("/reports/overview"),
  },
  admin: {
    getDashboard: () => request<any>("/admin/dashboard"),
    addMedicine: (data: any) =>
      request<any>("/admin/medicines", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    deleteMedicine: (id: number | string) =>
      request<any>(`/admin/medicines/${id}`, {
        method: "DELETE",
      }),
  },
};
