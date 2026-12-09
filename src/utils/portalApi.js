async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Erreur serveur (${res.status})`);
  }
  return data;
}

export function fetchPortalSession({ listBrokers = false } = {}) {
  const qs = listBrokers ? '?list_brokers=1' : '';
  return apiJson(`/api/broker-auth${qs}`, { method: 'GET' });
}

export function loginPortalBroker(identifier, password) {
  return apiJson('/api/broker-auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', identifier, password })
  });
}

export function logoutPortalBroker() {
  return apiJson('/api/broker-auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'logout' })
  });
}

export function changePortalPassword(currentPassword, newPassword) {
  return apiJson('/api/broker-auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'change_password', currentPassword, newPassword })
  });
}

export function adminCreateBroker(payload) {
  return apiJson('/api/broker-auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'admin_create_broker', ...payload })
  });
}

export function adminResetBrokerPassword(brokerId, tempPassword) {
  return apiJson('/api/broker-auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'admin_reset_password', brokerId, tempPassword })
  });
}

export function adminToggleBroker(brokerId, active) {
  return apiJson('/api/broker-auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'admin_toggle_broker', brokerId, active })
  });
}

export function fetchKitDocs() {
  return apiJson('/api/kit-docs', { method: 'GET' });
}

export function uploadKitDoc(payload) {
  return apiJson('/api/kit-docs', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function deleteKitDoc(id) {
  return apiJson(`/api/kit-docs?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function trackKitDocDownload(id) {
  return apiJson('/api/kit-docs', {
    method: 'PATCH',
    body: JSON.stringify({ action: 'track_download', id })
  });
}

export function fetchPortalHub() {
  return apiJson('/api/portal-hub', { method: 'GET' });
}

export function createAnnouncement(payload) {
  return apiJson('/api/portal-hub', {
    method: 'POST',
    body: JSON.stringify({ resource: 'announcement', ...payload })
  });
}

export function toggleAnnouncementPin(id, pinned) {
  return apiJson('/api/portal-hub', {
    method: 'PATCH',
    body: JSON.stringify({ resource: 'announcement', id, pinned })
  });
}

export function deleteAnnouncement(id) {
  return apiJson(`/api/portal-hub?resource=announcement&id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function createBuyerRequest(payload) {
  return apiJson('/api/portal-hub', {
    method: 'POST',
    body: JSON.stringify({ resource: 'buyer_request', ...payload })
  });
}

export function updateBuyerRequest(payload) {
  return apiJson('/api/portal-hub', {
    method: 'PATCH',
    body: JSON.stringify({ resource: 'buyer_request', ...payload })
  });
}

export function deleteBuyerRequest(id) {
  return apiJson(`/api/portal-hub?resource=buyer_request&id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function fetchAcademyItems() {
  return apiJson('/api/portal-academy', { method: 'GET' });
}

export function saveAcademyItem(payload) {
  return apiJson('/api/portal-academy', {
    method: payload.id ? 'PUT' : 'POST',
    body: JSON.stringify(payload)
  });
}

export function deleteAcademyItem(id) {
  return apiJson(`/api/portal-academy?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function fetchCustomListings({ mine = false } = {}) {
  const qs = mine ? '?mine=1' : '';
  return apiJson(`/api/custom-listings${qs}`, { method: 'GET' });
}

export function createCustomListing(payload) {
  return apiJson('/api/custom-listings', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function updateCustomListing(payload) {
  return apiJson('/api/custom-listings', {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export function deleteCustomListing(id) {
  return apiJson(`/api/custom-listings?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve({
        base64,
        mimeType: file.type || 'application/octet-stream',
        fileName: file.name,
        size: file.size
      });
    };
    reader.onerror = () => reject(new Error('Impossible de lire le fichier sélectionné.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresse automatiquement les photos côté navigateur (max 1600px, JPEG 82 %, avec palier 1280px/68 % si > 3,4 Mo)
 * pour éviter les erreurs 413 sur mobile et économiser le stockage Vercel Blob.
 */
export async function compressImageToBase64(file, maxDim = 1600, quality = 0.82) {
  if (!file || !String(file.type || '').startsWith('image/') || file.type === 'image/svg+xml') {
    const ext = String(file?.name || '').toLowerCase();
    if (ext.endsWith('.heic') || ext.endsWith('.heif')) {
      throw new Error('Format iPhone HEIC non pris en charge directement par ce navigateur. Enregistrez la photo en JPG ou PNG avant de l’envoyer.');
    }
    return readFileAsBase64(file);
  }

  return new Promise((resolve, reject) => {
    const imgUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const renderVariant = (dimLimit, q) => {
          let { width, height } = img;
          if (width > dimLimit || height > dimLimit) {
            const ratio = Math.min(dimLimit / width, dimLimit / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', q);
          const base64 = dataUrl.split(',')[1];
          return { base64, size: Math.round((base64.length * 3) / 4) };
        };

        let result = renderVariant(maxDim, quality);
        if (result.size > 3.4 * 1024 * 1024) {
          result = renderVariant(1280, 0.68);
        }

        const safeBaseName = String(file.name || 'photo').replace(/\.[^.]+$/, '');
        URL.revokeObjectURL(imgUrl);

        resolve({
          base64: result.base64,
          mimeType: 'image/jpeg',
          fileName: `${safeBaseName}.jpg`,
          size: result.size
        });
      } catch (err) {
        URL.revokeObjectURL(imgUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(imgUrl);
      const ext = String(file?.name || '').toLowerCase();
      if (ext.endsWith('.heic') || ext.endsWith('.heif') || String(file?.type || '').includes('heic')) {
        reject(new Error('Format iPhone HEIC non pris en charge directement par ce navigateur. Enregistrez la photo en JPG ou PNG avant de l’envoyer.'));
        return;
      }
      readFileAsBase64(file).then(resolve).catch(reject);
    };
    img.src = imgUrl;
  });
}

export async function prepareKitFilePayload(file) {
  const compressible = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
  if (file && compressible.has(String(file.type || '').toLowerCase())) {
    return compressImageToBase64(file, 1600, 0.85);
  }
  return readFileAsBase64(file);
}

export async function uploadPortalListingPhoto(file) {
  const compressed = await compressImageToBase64(file, 1600, 0.82);
  return apiJson('/api/portal-upload', {
    method: 'POST',
    body: JSON.stringify({
      folder: 'listings',
      fileName: compressed.fileName,
      mimeType: compressed.mimeType,
      fileBase64: compressed.base64
    })
  });
}

export function fetchPortalLeads() {
  return apiJson('/api/leads', { method: 'GET' });
}

export function updatePortalLead(payload) {
  return apiJson('/api/leads', {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function deletePortalLead(id) {
  return apiJson(`/api/leads?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}
