import React, { useState, useMemo } from 'react';
import {
  FileSignature,
  Plus,
  Upload,
  Search,
  Eye,
  Download,
  Trash2,
  X,
  Play,
  FileText,
  FileSpreadsheet,
  FolderOpen
} from 'lucide-react';
import {
  uploadKitDoc,
  deleteKitDoc,
  trackKitDocDownload,
  prepareKitFilePayload
} from '../../utils/portalApi';

const KIT_CATEGORIES = [
  'Pancartes & Visuels',
  'Contrats & Mandats',
  'NDA & OACIQ',
  'Logos & Charte',
  'Médias & Franchises',
  'Outils & Chiffriers',
  'Guides'
];

const SIMPLE_KIT_GROUPS = [
  { id: 'all', label: 'Tous' },
  { id: 'forms', label: 'Formulaires & Contrats', cats: ['Contrats & Mandats', 'NDA & OACIQ', 'Guides'] },
  { id: 'signs', label: 'Pancartes & Logos', cats: ['Pancartes & Visuels', 'Logos & Charte'] },
  { id: 'tools', label: 'Calculateurs', cats: ['Outils & Chiffriers'] },
  { id: 'media', label: 'Vidéo & Partenaires', cats: ['Médias & Franchises'] }
];

function KitDocThumbnail({ doc }) {
  const mime = String(doc.mime_type || '').toLowerCase();
  const url = String(doc.file_url || '');
  const fileName = String(doc.file_name || '').toLowerCase();

  // 1. Images & Logos (aperçu réel sur damier studio)
  if (mime.startsWith('image/')) {
    const isLightBgHint = url.includes('dark') || fileName.includes('dark');
    return (
      <div className="portal-doc-thumb portal-doc-checkerboard" style={{ padding: '18px' }}>
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '8px',
            background: isLightBgHint ? 'rgba(9,9,11,0.72)' : 'rgba(255,255,255,0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '10px'
          }}
        >
          <img
            src={url}
            alt={doc.title}
            style={{ maxWidth: '88%', maxHeight: '86px', objectFit: 'contain', display: 'block' }}
          />
        </div>
      </div>
    );
  }

  // 2. Vidéo corporative (miniature cinéma avec bouton Lecture doré)
  if (mime.startsWith('video/')) {
    return (
      <div className="portal-doc-thumb">
        <img
          src="/gx/portal/hero-waterfront.jpg"
          alt={doc.title}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.55)' }}
        />
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            width: '50px',
            height: '50px',
            borderRadius: '999px',
            background: 'linear-gradient(135deg, #e0be70 0%, #c8a45d 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)'
          }}
        >
          <Play size={20} color="#111318" fill="#111318" style={{ marginLeft: '2px' }} />
        </div>
      </div>
    );
  }

  // 3. Charte Pancartes (mini maquette réaliste de pancarte 4x8)
  if (mime === 'text/html' || doc.category === 'Pancartes & Visuels') {
    return (
      <div
        className="portal-doc-thumb"
        style={{ background: 'radial-gradient(circle at 50% 35%, rgba(212,175,95,0.16) 0%, #0b0d12 75%)' }}
      >
        <div className="portal-doc-sign-mock">
          <div
            style={{
              width: '138px',
              padding: '10px 12px',
              borderRadius: '6px',
              background: '#09090b',
              border: '1.5px solid var(--gold)',
              boxShadow: '0 10px 24px rgba(0, 0, 0, 0.6)',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '0.58rem', letterSpacing: '0.16em', color: 'var(--gold)', fontWeight: 700 }}>
              IMMOBILIER
            </div>
            <div className="serif-title" style={{ fontSize: '0.92rem', letterSpacing: '0.1em', color: '#ffffff', fontWeight: 700 }}>
              HIMALAYA
            </div>
            <div style={{ marginTop: '4px', fontSize: '0.56rem', color: 'var(--gold-light)', borderTop: '1px solid rgba(212,175,95,0.35)', paddingTop: '3px' }}>
              PANCARTE 4×8 • OACIQ
            </div>
          </div>
          <div style={{ width: '6px', height: '18px', background: '#272a34', borderLeft: '1px solid rgba(255,255,255,0.12)' }} />
        </div>
      </div>
    );
  }

  // 4. Tableur / Chiffrier financier MREX
  if (mime.includes('excel') || mime.includes('spreadsheet') || fileName.endsWith('.xlsm') || fileName.endsWith('.xlsx')) {
    return (
      <div
        className="portal-doc-thumb"
        style={{ background: 'linear-gradient(135deg, #10191f 0%, #0b0e14 100%)', flexDirection: 'column', gap: '8px' }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '46px' }}>
          {[22, 34, 28, 42, 46].map((h, i) => (
            <div
              key={i}
              style={{
                width: '12px',
                height: `${h}px`,
                borderRadius: '3px 3px 0 0',
                background: i >= 3 ? 'var(--gold)' : 'rgba(212, 175, 95, 0.42)'
              }}
            />
          ))}
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', fontWeight: 700, color: 'var(--gold-light)', letterSpacing: '0.06em' }}>
          <FileSpreadsheet size={14} color="var(--gold)" /> TABLEUR FINANCIER
        </div>
      </div>
    );
  }

  // 5. PDF / Contrats & Formulaires (mini page éditoriale papier + sceau or)
  if (mime === 'application/pdf' || fileName.endsWith('.pdf')) {
    return (
      <div
        className="portal-doc-thumb"
        style={{ background: 'radial-gradient(circle at 50% 45%, rgba(212,175,95,0.12) 0%, #0b0d13 78%)' }}
      >
        <div className="portal-doc-pdf-sheet">
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.54rem', fontWeight: 800, color: '#7a5d22', letterSpacing: '0.08em' }}>HIMALAYA</span>
              <span style={{ fontSize: '0.52rem', fontWeight: 800, padding: '1px 5px', borderRadius: '3px', background: '#c8a45d', color: '#111' }}>
                PDF
              </span>
            </div>
            <div style={{ height: '4px', width: '78%', background: '#2b2d35', borderRadius: '2px', marginBottom: '5px' }} />
            <div style={{ height: '3px', width: '92%', background: '#b8b2a2', borderRadius: '2px', marginBottom: '4px' }} />
            <div style={{ height: '3px', width: '85%', background: '#b8b2a2', borderRadius: '2px', marginBottom: '4px' }} />
            <div style={{ height: '3px', width: '64%', background: '#b8b2a2', borderRadius: '2px' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #d6ceb8', paddingTop: '5px' }}>
            <div style={{ height: '3px', width: '36px', background: '#8a7340', borderRadius: '2px' }} />
            <FileText size={12} color="#7a5d22" />
          </div>
        </div>
      </div>
    );
  }

  // 6. Autre fichier
  return (
    <div className="portal-doc-thumb" style={{ flexDirection: 'column', gap: '8px' }}>
      <FolderOpen size={30} color="var(--gold)" />
      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
        DOCUMENT
      </span>
    </div>
  );
}

export default function KitDocsTab({
  isAdmin,
  kitDocs = [],
  kitLoading = false,
  onDocCreated,
  onDocDeleted,
  onDownloadTracked,
  onOpenNdaModal,
  notify
}) {
  const [kitCatFilter, setKitCatFilter] = useState('all');
  const [kitSearch, setKitSearch] = useState('');
  const [previewKitDoc, setPreviewKitDoc] = useState(null);
  const [kitFormOpen, setKitFormOpen] = useState(false);
  const [kitTitle, setKitTitle] = useState('');
  const [kitCategory, setKitCategory] = useState('Pancartes & Visuels');
  const [kitDesc, setKitDesc] = useState('');
  const [kitExternalUrl, setKitExternalUrl] = useState('');
  const [kitFile, setKitFile] = useState(null);
  const [kitUploading, setKitUploading] = useState(false);
  const [confirmDeleteKitId, setConfirmDeleteKitId] = useState(null);

  const filteredKitDocs = useMemo(() => {
    const q = kitSearch.trim().toLowerCase();
    const activeGroup = SIMPLE_KIT_GROUPS.find(g => g.id === kitCatFilter);
    return kitDocs.filter(d => {
      if (activeGroup && activeGroup.cats && !activeGroup.cats.includes(d.category)) return false;
      if (!q) return true;
      return `${d.title} ${d.description || ''} ${d.category} ${d.file_name || ''}`.toLowerCase().includes(q);
    });
  }, [kitDocs, kitCatFilter, kitSearch]);

  const handleKitDownload = (doc) => {
    if (!doc?.id) return;
    trackKitDocDownload(doc.id)
      .then(res => {
        if (res?.download_count != null && onDownloadTracked) {
          onDownloadTracked(doc.id, res.download_count);
        }
      })
      .catch(() => {});
  };

  const handleAddKitDoc = async (e) => {
    e.preventDefault();
    if (!kitTitle.trim()) return;
    if (!kitFile && !kitExternalUrl.trim()) {
      notify('Sélectionnez un fichier ou indiquez un lien HTTPS.', 'error');
      return;
    }

    setKitUploading(true);
    try {
      let payload = {
        title: kitTitle.trim(),
        category: kitCategory,
        description: kitDesc.trim()
      };
      if (kitFile) {
        const encoded = await prepareKitFilePayload(kitFile);
        payload = {
          ...payload,
          fileName: encoded.fileName,
          mimeType: encoded.mimeType,
          fileBase64: encoded.base64,
          fileSize: encoded.size
        };
      } else {
        payload.externalUrl = kitExternalUrl.trim();
        payload.fileName = kitTitle.trim();
        payload.mimeType = 'application/octet-stream';
      }

      const res = await uploadKitDoc(payload);
      if (onDocCreated) onDocCreated(res.doc);
      setKitTitle('');
      setKitDesc('');
      setKitExternalUrl('');
      setKitFile(null);
      setKitFormOpen(false);
      notify('Document ajouté au Kit de base Himalaya.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setKitUploading(false);
    }
  };

  const handleDeleteKitDoc = async (id) => {
    try {
      await deleteKitDoc(id);
      if (onDocDeleted) onDocDeleted(id);
      setConfirmDeleteKitId(null);
      notify('Document retiré du Kit.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
        <div>
          <h2 className="serif-title" style={{ fontSize: '1.8rem', fontWeight: 600 }}>
            Documents &amp; Modèles Himalaya
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Repérez le bon document d’un coup d’œil : cliquez sur « Aperçu » ou directement sur « Télécharger ».
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onOpenNdaModal && onOpenNdaModal()}
            className="btn-outline"
            style={{ padding: '10px 15px', fontSize: '0.86rem', borderColor: 'var(--border-gold)', color: 'var(--gold-light)' }}
          >
            <FileSignature size={15} /> Préparer une entente NDA
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setKitFormOpen(prev => !prev)}
              className="btn-gold"
              style={{ padding: '10px 16px', fontSize: '0.86rem' }}
            >
              <Plus size={15} /> {kitFormOpen ? 'Fermer' : 'Ajouter un document'}
            </button>
          )}
        </div>
      </div>

      {/* Formulaire d'ajout Admin */}
      {isAdmin && kitFormOpen && (
        <form
          onSubmit={handleAddKitDoc}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-gold)',
            borderRadius: '12px',
            padding: '22px',
            marginBottom: '24px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '14px'
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Titre du document *
            </label>
            <input
              required
              type="text"
              className="form-control"
              placeholder="ex. Modèle Pancarte Commerciale 4x8"
              value={kitTitle}
              onChange={e => setKitTitle(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Catégorie
            </label>
            <select
              className="form-control"
              value={kitCategory}
              onChange={e => setKitCategory(e.target.value)}
            >
              {KIT_CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Description courte
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="Précisions pour les courtiers (format, usage...)"
              value={kitDesc}
              onChange={e => setKitDesc(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Téléverser un fichier (PDF, PNG, SVG, DOCX, XLSX, XLSM, ZIP — max 4 Mo)
            </label>
            <input
              type="file"
              className="form-control"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.svg,.doc,.docx,.xlsx,.xlsm,.zip"
              onChange={e => setKitFile(e.target.files?.[0] || null)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Ou lien externe (pour très gros fichiers d’imprimerie &gt; 4 Mo)
            </label>
            <input
              type="url"
              className="form-control"
              placeholder="https://drive.google.com/..."
              value={kitExternalUrl}
              onChange={e => setKitExternalUrl(e.target.value)}
            />
          </div>

          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="submit" disabled={kitUploading} className="btn-gold">
              <Upload size={14} /> {kitUploading ? 'Envoi en cours...' : 'Publier dans le Kit'}
            </button>
          </div>
        </form>
      )}

      {/* Barre de recherche & 5 filtres simples */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {SIMPLE_KIT_GROUPS.map(grp => (
            <button
              key={grp.id}
              type="button"
              onClick={() => setKitCatFilter(grp.id)}
              className={kitCatFilter === grp.id ? 'btn-gold' : 'btn-outline'}
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
            >
              {grp.label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: '240px' }}>
          <Search size={14} color="var(--gold)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Rechercher un document..."
            style={{ paddingLeft: '32px', fontSize: '0.86rem' }}
            value={kitSearch}
            onChange={e => setKitSearch(e.target.value)}
          />
        </div>
      </div>

      {kitLoading ? (
        <p style={{ color: 'var(--text-secondary)' }}>Chargement des documents...</p>
      ) : filteredKitDocs.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>Aucun document trouvé pour cette recherche.</p>
      ) : (
        <div className="portal-doc-grid">
          {filteredKitDocs.map(doc => (
            <div key={doc.id} className="portal-doc-card">
              <KitDocThumbnail doc={doc} />

              <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span className="badge-gold">{doc.category}</span>
                    {isAdmin && Number(doc.download_count) > 0 && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {doc.download_count} téléc.
                      </span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#fff', marginBottom: '6px', lineHeight: 1.35 }}>
                    {doc.title}
                  </h3>

                  {doc.description && (
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.48 }}>
                      {doc.description}
                    </p>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  {(String(doc.mime_type || '').startsWith('image/') ||
                    doc.mime_type === 'application/pdf' ||
                    doc.mime_type === 'text/html' ||
                    String(doc.mime_type || '').startsWith('video/')) && (
                    <button
                      type="button"
                      onClick={() => setPreviewKitDoc(doc)}
                      className="btn-outline"
                      style={{ padding: '8px 12px', fontSize: '0.82rem' }}
                    >
                      <Eye size={14} /> Aperçu
                    </button>
                  )}

                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noreferrer"
                    download={doc.file_name}
                    onClick={() => handleKitDownload(doc)}
                    className="btn-gold"
                    style={{ flex: 1, justifyContent: 'center', padding: '8px 12px', fontSize: '0.82rem' }}
                  >
                    <Download size={14} /> Télécharger
                  </a>

                  {isAdmin && (
                    confirmDeleteKitId === doc.id ? (
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteKitDoc(doc.id)}
                          className="btn-outline"
                          style={{ padding: '7px 10px', fontSize: '0.72rem', borderColor: '#ef4444', color: '#fca5a5' }}
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKitId(null)}
                          className="btn-outline"
                          style={{ padding: '7px 8px', fontSize: '0.72rem' }}
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKitId(doc.id)}
                        className="btn-outline"
                        title="Supprimer du Kit"
                        style={{ padding: '7px 10px', borderColor: 'rgba(239, 68, 68, 0.35)', color: '#fca5a5' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODALE APERÇU INTÉGRÉ */}
      {previewKitDoc && (
        <div className="modal-backdrop" onClick={() => setPreviewKitDoc(null)} style={{ zIndex: 1200, padding: '24px 16px' }}>
          <div className="modal-panel" onClick={e => e.stopPropagation()} style={{ maxWidth: '900px', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '16px' }}>
              <div>
                <span className="badge-gold">{previewKitDoc.category}</span>
                <h3 className="serif-title" style={{ fontSize: '1.35rem', fontWeight: 600, marginTop: '4px' }}>
                  {previewKitDoc.title}
                </h3>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <a
                  href={previewKitDoc.file_url}
                  target="_blank"
                  rel="noreferrer"
                  download={previewKitDoc.file_name}
                  onClick={() => handleKitDownload(previewKitDoc)}
                  className="btn-gold"
                  style={{ padding: '7px 14px', fontSize: '0.8rem' }}
                >
                  <Download size={14} /> Télécharger
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewKitDoc(null)}
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border-subtle)', color: '#fff', width: '34px', height: '34px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {String(previewKitDoc.mime_type || '').startsWith('image/') && (
              <div style={{ textAlign: 'center', background: '#09090b', padding: '24px', borderRadius: '8px' }}>
                <img src={previewKitDoc.file_url} alt={previewKitDoc.title} style={{ maxWidth: '100%', maxHeight: '65vh', objectFit: 'contain' }} />
              </div>
            )}

            {String(previewKitDoc.mime_type || '').startsWith('video/') && (
              <video controls src={previewKitDoc.file_url} style={{ width: '100%', maxHeight: '65vh', borderRadius: '8px', background: '#000' }} />
            )}

            {previewKitDoc.mime_type === 'application/pdf' && (
              <iframe
                src={previewKitDoc.file_url}
                title={previewKitDoc.title}
                style={{ width: '100%', height: '68vh', border: '1px solid var(--border-subtle)', borderRadius: '8px', background: '#fff' }}
              />
            )}

            {previewKitDoc.mime_type === 'text/html' && (
              <iframe
                src={previewKitDoc.file_url}
                title={previewKitDoc.title}
                sandbox={
                  String(previewKitDoc.file_url || '').startsWith('/kit/')
                    ? 'allow-same-origin allow-modals allow-popups'
                    : ''
                }
                style={{ width: '100%', height: '68vh', border: '1px solid var(--border-subtle)', borderRadius: '8px', background: '#fff' }}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
