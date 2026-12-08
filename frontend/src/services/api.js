const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

function buildUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

async function parseErrorResponse(response) {
  const fallback = `Request failed (${response.status})`;
  try {
    const data = await response.json();
    if (typeof data?.detail === 'string' && data.detail.trim()) {
      return data.detail;
    }
    if (typeof data?.message === 'string' && data.message.trim()) {
      return data.message;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

async function requestJson(path, options = {}) {
  const response = await fetch(buildUrl(path), {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const message = await parseErrorResponse(response);
    throw new Error(message);
  }

  return response.json();
}

export async function getHealth() {
  return requestJson('/');
}

export async function fetchSessions() {
  return requestJson('/sessions', { method: 'GET' });
}

export async function createSession({ documentId, documentFilename } = {}) {
  const payload = {};
  if (documentId) {
    payload.document_id = documentId;
  }
  if (documentFilename) {
    payload.document_filename = documentFilename;
  }

  return requestJson('/sessions', {
    method: 'POST',
    ...(Object.keys(payload).length > 0 ? { body: JSON.stringify(payload) } : {}),
  });
}

export async function fetchSessionMessages(sessionId) {
  return requestJson(`/sessions/${encodeURIComponent(sessionId)}/messages`, {
    method: 'GET',
  });
}

export async function sendChatQuestion({ sessionId, question }) {
  return requestJson('/chat', {
    method: 'POST',
    body: JSON.stringify({
      session_id: sessionId,
      question,
    }),
  });
}

export function uploadDocument(file, { onProgress, onPhaseChange } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file);

    xhr.open('POST', buildUrl('/documents/upload'));

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(percent);
        if (percent >= 100 && typeof onPhaseChange === 'function') {
          onPhaseChange('indexing');
        }
      }
    };

    xhr.upload.onload = () => {
      if (typeof onProgress === 'function') {
        onProgress(100);
      }
      if (typeof onPhaseChange === 'function') {
        onPhaseChange('indexing');
      }
    };

    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
        return;
      }

      const detail =
        (typeof data?.detail === 'string' && data.detail) ||
        (typeof data?.message === 'string' && data.message) ||
        `Upload failed (${xhr.status})`;
      reject(new Error(detail));
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading document. Ensure the backend server is running.'));
    };

    xhr.send(formData);
  });
}
