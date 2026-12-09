import React, { useState, useMemo } from 'react';
import { Users, Plus, Phone, Mail, CheckCircle2, Trash2, RotateCcw } from 'lucide-react';

const ASSET_TYPES = [
  'Commercial & Industriel',
  'Pourvoirie / Camping / Auberge',
  'Multilogement (5+ unités)',
  'Terrain de développement',
  'Franchise / Commerce',
  'Résidentiel Prestige',
  'International'
];

export default function MatchmakingTab({
  broker,
  buyerRequests = [],
  onCreateRequest,
  onUpdateRequest,
  onDeleteRequest,
  notify
}) {
  const isAdmin = broker?.role === 'admin';
  const [statusFilter, setStatusFilter] = useState('Actif');
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [assetType, setAssetType] = useState(ASSET_TYPES[0]);
  const [regions, setRegions] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [financingStatus, setFinancingStatus] = useState('Pré-qualifié / Preuve de fonds vérifiée');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return buyerRequests;
    return buyerRequests.filter(r => r.status === statusFilter);
  }, [buyerRequests, statusFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateRequest({
        title: title.trim(),
        asset_type: assetType,
        regions: regions.trim(),
        budget_min: Number(budgetMin) || 0,
        budget_max: Number(budgetMax) || 0,
        financing_status: financingStatus.trim(),
        notes: notes.trim()
      });
      setTitle('');
      setRegions('');
      setBudgetMin('');
      setBudgetMax('');
      setNotes('');
      setFormOpen(false);
    } catch (err) {
      notify(err.message || 'Erreur lors de la publication.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const formatBudget = (min, max) => {
    if (min > 0 && max > 0) return `${min.toLocaleString('fr-CA')} $ — ${max.toLocaleString('fr-CA')} $`;
    if (max > 0) return `Jusqu’à ${max.toLocaleString('fr-CA')} $`;
    if (min > 0) return `À partir de ${min.toLocaleString('fr-CA')} $`;
    return 'Budget selon rentabilité';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
        <div>
          <h2 className="serif-title" style={{ fontSize: '1.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={20} color="var(--gold)" /> Bourse Interne « Acheteurs en recherche »
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Espace 100 % interne : partagez les critères de vos acheteurs sérieux pour trouver des vendeurs hors-Centris auprès de vos collègues Himalaya.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen(prev => !prev)}
          className="btn-gold"
          style={{ padding: '9px 16px', fontSize: '0.84rem' }}
        >
          <Plus size={15} /> {formOpen ? 'Fermer le formulaire' : 'Publier un acheteur en recherche'}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-gold)',
            borderRadius: '12px',
            padding: '22px',
            marginBottom: '24px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '14px'
          }}
        >
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Titre de la recherche *
            </label>
            <input
              required
              type="text"
              className="form-control"
              placeholder="ex. Groupe d’investisseurs cherche camping 150+ sites ou multilogement 24+ portes"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Type d’actif recherché
            </label>
            <select className="form-control" value={assetType} onChange={e => setAssetType(e.target.value)}>
              {ASSET_TYPES.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Régions ciblées
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="ex. Laurentides, Estrie, Grand Montréal"
              value={regions}
              onChange={e => setRegions(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Budget min ($)
            </label>
            <input
              type="number"
              min="0"
              className="form-control"
              placeholder="ex. 2000000"
              value={budgetMin}
              onChange={e => setBudgetMin(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Budget max ($)
            </label>
            <input
              type="number"
              min="0"
              className="form-control"
              placeholder="ex. 6500000"
              value={budgetMax}
              onChange={e => setBudgetMax(e.target.value)}
            />
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Financement / Mise de fonds
            </label>
            <input
              type="text"
              className="form-control"
              value={financingStatus}
              onChange={e => setFinancingStatus(e.target.value)}
            />
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              Critères précis & notes pour les collègues
            </label>
            <textarea
              rows={3}
              className="form-control"
              placeholder="TGA minimum souhaité, horizon d’acquisition, ouverture à BPV..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>

          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="submit" disabled={saving} className="btn-gold">
              {saving ? 'Publication...' : 'Publier sur la Bourse Interne'}
            </button>
          </div>
        </form>
      )}

      {/* Filtres */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
        {[
          { id: 'Actif', label: `Actifs (${buyerRequests.filter(r => r.status === 'Actif').length})` },
          { id: 'Comblé', label: `Comblés (${buyerRequests.filter(r => r.status === 'Comblé').length})` },
          { id: 'all', label: `Tous (${buyerRequests.length})` }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={statusFilter === tab.id ? 'btn-gold' : 'btn-outline'}
            style={{ padding: '6px 12px', fontSize: '0.78rem' }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '10px', padding: '26px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
          Aucune demande dans cette vue pour le moment.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
          {filtered.map(req => {
            const canEdit = req.broker_id === broker?.id || isAdmin;
            return (
              <div
                key={req.id}
                style={{
                  background: 'var(--bg-card)',
                  border: req.status === 'Actif' ? '1px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                  borderRadius: '10px',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                    <span className="badge-gold">{req.asset_type}</span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: req.status === 'Actif' ? 'rgba(16,185,129,0.16)' : 'rgba(255,255,255,0.08)',
                        color: req.status === 'Actif' ? '#6ee7b7' : 'var(--text-secondary)'
                      }}
                    >
                      {req.status}
                    </span>
                  </div>

                  <h3 className="serif-title" style={{ fontSize: '1.2rem', fontWeight: 600, color: '#fff', marginBottom: '6px' }}>
                    {req.title}
                  </h3>

                  <div style={{ fontSize: '0.86rem', color: 'var(--gold-light)', fontWeight: 600, marginBottom: '6px' }}>
                    {formatBudget(req.budget_min, req.budget_max)}
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    <strong>Secteurs :</strong> {req.regions || 'Tout le Québec'}
                    {req.financing_status ? ` • ${req.financing_status}` : ''}
                  </div>

                  {req.notes && (
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{req.notes}</p>
                  )}
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '0.78rem' }}>
                    <span>
                      Courtier : <strong style={{ color: '#fff' }}>{req.broker_name}</strong>
                    </span>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      {req.broker_phone && (
                        <a href={`tel:${String(req.broker_phone).replace(/[^\d+]/g, '')}`} style={{ color: '#fff', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Phone size={12} color="var(--gold)" /> {req.broker_phone}
                        </a>
                      )}
                      {req.broker_email && (
                        <a href={`mailto:${req.broker_email}?subject=Matchmaking Himalaya — ${req.title}`} style={{ color: 'var(--gold-light)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Mail size={12} color="var(--gold)" /> Courriel
                        </a>
                      )}
                    </div>
                  </div>

                  {canEdit && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {req.status === 'Actif' ? (
                        <button
                          type="button"
                          onClick={() => onUpdateRequest({ id: req.id, status: 'Comblé' })}
                          className="btn-outline"
                          style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                        >
                          <CheckCircle2 size={12} /> Marquer Comblé
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateRequest({ id: req.id, status: 'Actif' })}
                          className="btn-outline"
                          style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                        >
                          <RotateCcw size={12} /> Réactiver
                        </button>
                      )}

                      {confirmDeleteId === req.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => { onDeleteRequest(req.id); setConfirmDeleteId(null); }}
                            className="btn-outline"
                            style={{ padding: '5px 10px', fontSize: '0.72rem', borderColor: '#ef4444', color: '#fca5a5' }}
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="btn-outline"
                            style={{ padding: '5px 8px', fontSize: '0.72rem' }}
                          >
                            Annuler
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(req.id)}
                          className="btn-outline"
                          style={{ padding: '5px 9px', fontSize: '0.74rem', borderColor: 'rgba(239,68,68,0.35)', color: '#fca5a5' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
