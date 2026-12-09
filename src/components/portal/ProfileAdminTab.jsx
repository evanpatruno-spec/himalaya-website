import React, { useState, useMemo } from 'react';
import { KeyRound, ExternalLink, UserPlus, Eye, EyeOff, Trash2, Cloud, Download } from 'lucide-react';
import {
  changePortalPassword,
  adminCreateBroker,
  adminResetBrokerPassword,
  adminToggleBroker
} from '../../utils/portalApi';
import { buildLeadMailtoUrl } from '../../utils/prospectionBridge';

const LEAD_STATUS_OPTIONS = ['Nouveau', 'Contacté', 'Visite', 'Fermé'];

function formatLeadDate(rawDate) {
  if (!rawDate) return '';
  try {
    return new Date(rawDate).toLocaleString('fr-CA', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  } catch {
    return '';
  }
}

function exportCloudLeadsCsv(leads) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = ['ID', 'Date', 'Statut', 'Nom', 'Courriel', 'Téléphone', 'Type', 'Dossier / Sujet', 'Ville', 'Message'];
  const rows = leads.map(l =>
    [
      l.id,
      formatLeadDate(l.created_at),
      l.status || 'Nouveau',
      l.fullName || l.name || '',
      l.email || '',
      l.phone || '',
      l.type || l.source || 'WEB',
      l.dealTitle || l.property_title || l.subject || '',
      l.city || '',
      l.message || ''
    ]
      .map(esc)
      .join(',')
  );
  const csvContent = `\uFEFF${headers.map(esc).join(',')}\n${rows.join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `prospects_himalaya_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function PasswordField({ value, onChange, placeholder, minLength }) {
  const [visible, setVisible] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input
        required
        minLength={minLength}
        type={visible ? 'text' : 'password'}
        className="form-control"
        style={{ paddingRight: '40px' }}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? 'Masquer' : 'Afficher'}
        style={{
          position: 'absolute',
          right: '10px',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          color: 'var(--text-muted)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          padding: '4px'
        }}
      >
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}

export default function ProfileAdminTab({
  broker,
  isAdmin,
  onBrokerUpdated,
  teamBrokers = [],
  setTeamBrokers,
  filteredLeads = [],
  leadsLoading = false,
  onUpdateLeadStatus,
  onDeleteLead,
  crmUrl,
  notify
}) {
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);

  const [leadStatusFilter, setLeadStatusFilter] = useState('all');
  const [confirmDeleteLeadId, setConfirmDeleteLeadId] = useState(null);

  const [newBrokerName, setNewBrokerName] = useState('');
  const [newBrokerEmail, setNewBrokerEmail] = useState('');
  const [newBrokerPhone, setNewBrokerPhone] = useState('');
  const [newBrokerRole, setNewBrokerRole] = useState('broker');
  const [newBrokerTempPwd, setNewBrokerTempPwd] = useState('');
  const [creatingBroker, setCreatingBroker] = useState(false);
  const [resetPwdDrafts, setResetPwdDrafts] = useState({});

  const visibleLeads = useMemo(() => {
    if (leadStatusFilter === 'all') return filteredLeads;
    return filteredLeads.filter(l => (l.status || 'Nouveau') === leadStatusFilter);
  }, [filteredLeads, leadStatusFilter]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPwd !== confirmPwd) {
      notify('Les deux nouveaux mots de passe ne correspondent pas.', 'error');
      return;
    }
    setPwdSaving(true);
    try {
      const res = await changePortalPassword(curPwd, newPwd);
      if (onBrokerUpdated) onBrokerUpdated(res.broker);
      setCurPwd('');
      setNewPwd('');
      setConfirmPwd('');
      notify('Mot de passe mis à jour. Vos autres appareils ont été déconnectés.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setPwdSaving(false);
    }
  };

  const handleCreateBroker = async (e) => {
    e.preventDefault();
    setCreatingBroker(true);
    try {
      const res = await adminCreateBroker({
        name: newBrokerName,
        email: newBrokerEmail,
        phone: newBrokerPhone,
        role: newBrokerRole,
        tempPassword: newBrokerTempPwd || undefined
      });
      setTeamBrokers(prev => [...prev, res.created]);
      setNewBrokerName('');
      setNewBrokerEmail('');
      setNewBrokerPhone('');
      setNewBrokerTempPwd('');
      notify(`Compte créé pour ${res.created.name}.`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setCreatingBroker(false);
    }
  };

  const handleResetBrokerPwd = async (brokerId) => {
    const tempPassword = (resetPwdDrafts[brokerId] || '').trim() || undefined;
    try {
      const res = await adminResetBrokerPassword(brokerId, tempPassword);
      setTeamBrokers(prev => prev.map(b => (b.id === brokerId ? res.updated : b)));
      setResetPwdDrafts(prev => ({ ...prev, [brokerId]: '' }));
      notify(
        tempPassword
          ? `Mot de passe réinitialisé pour ${res.updated.name} (${tempPassword}).`
          : `Mot de passe temporaire réinitialisé pour ${res.updated.name}.`
      );
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleToggleBrokerActive = async (targetBroker) => {
    try {
      const res = await adminToggleBroker(targetBroker.id, !targetBroker.active);
      setTeamBrokers(prev => prev.map(b => (b.id === targetBroker.id ? res.updated : b)));
      notify(`${res.updated.name} : ${res.updated.active ? 'activé' : 'désactivé'}.`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px', alignItems: 'start' }}>
        {/* Changement de mot de passe personnel */}
        <form
          onSubmit={handleChangePassword}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '12px',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}
        >
          <h3 className="serif-title" style={{ fontSize: '1.45rem', fontWeight: 600 }}>
            Changer mon mot de passe
          </h3>
          <PasswordField
            placeholder="Mot de passe actuel"
            value={curPwd}
            onChange={e => setCurPwd(e.target.value)}
          />
          <PasswordField
            minLength={8}
            placeholder="Nouveau mot de passe (min 8 caractères)"
            value={newPwd}
            onChange={e => setNewPwd(e.target.value)}
          />
          <PasswordField
            minLength={8}
            placeholder="Confirmer le nouveau mot de passe"
            value={confirmPwd}
            onChange={e => setConfirmPwd(e.target.value)}
          />
          <button type="submit" disabled={pwdSaving} className="btn-gold">
            <KeyRound size={14} /> {pwdSaving ? 'Mise à jour...' : 'Enregistrer mon mot de passe'}
          </button>
        </form>

        {/* Mes Prospects Web synchronisés Neon */}
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '12px',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 className="serif-title" style={{ fontSize: '1.45rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Cloud size={18} color="var(--gold)" /> Mes Prospects Web ({filteredLeads.length})
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Demandes synchronisées en direct sur le cloud Neon (formulaires, NDA et évaluations).
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <a
                href={crmUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-outline"
                style={{ padding: '6px 12px', fontSize: '0.78rem' }}
              >
                Himalaya Prospection <ExternalLink size={12} />
              </a>
              {filteredLeads.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportCloudLeadsCsv(visibleLeads)}
                  className="btn-outline"
                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                >
                  <Download size={12} /> Exporter CSV
                </button>
              )}
            </div>
          </div>

          {filteredLeads.length > 0 && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setLeadStatusFilter('all')}
                className={leadStatusFilter === 'all' ? 'btn-gold' : 'btn-outline'}
                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
              >
                Tous ({filteredLeads.length})
              </button>
              {LEAD_STATUS_OPTIONS.map(st => {
                const count = filteredLeads.filter(l => (l.status || 'Nouveau') === st).length;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLeadStatusFilter(st)}
                    className={leadStatusFilter === st ? 'btn-gold' : 'btn-outline'}
                    style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                  >
                    {st} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {leadsLoading ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>Chargement des prospects...</p>
          ) : visibleLeads.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Aucune demande enregistrée dans cette vue pour le moment.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '380px', overflowY: 'auto' }}>
              {visibleLeads.slice(0, 30).map(lead => {
                const isCloud = !lead.is_local_only;
                const statusVal = lead.status || 'Nouveau';
                return (
                  <div
                    key={lead.id}
                    style={{
                      padding: '12px 14px',
                      background: 'rgba(255,255,255,0.025)',
                      border: statusVal === 'Nouveau' ? '1px solid rgba(212,175,95,0.38)' : '1px solid rgba(255,255,255,0.07)',
                      borderRadius: '10px',
                      fontSize: '0.82rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '5px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#fff', fontSize: '0.9rem' }}>{lead.fullName || lead.nom || lead.name || 'Client'}</strong>
                        <span style={{ fontSize: '0.68rem', color: 'var(--gold)', fontWeight: 700 }}>
                          {(lead.type || lead.source || 'WEB').toUpperCase()}
                        </span>
                      </div>

                      {isCloud && onUpdateLeadStatus ? (
                        <select
                          value={statusVal}
                          onChange={e => onUpdateLeadStatus(lead.id, e.target.value)}
                          className="form-control"
                          style={{ width: 'auto', padding: '3px 8px', fontSize: '0.74rem' }}
                        >
                          {LEAD_STATUS_OPTIONS.map(st => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      ) : (
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Local appareil</span>
                      )}
                    </div>

                    <div style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      {lead.dealTitle || lead.subject || lead.property_title || 'Demande générale'}
                      {lead.city ? ` • ${lead.city}` : ''}
                    </div>

                    {lead.message && (
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.77rem', lineHeight: 1.45, marginBottom: '6px' }}>
                        {lead.message.length > 160 ? `${lead.message.slice(0, 160)}…` : lead.message}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', fontSize: '0.76rem', paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      {lead.phone && <a href={`tel:${String(lead.phone).replace(/[^\d+]/g, '')}`} style={{ color: '#fff' }}>{lead.phone}</a>}
                      {lead.email && <a href={`mailto:${lead.email}`} style={{ color: 'var(--gold-light)' }}>{lead.email}</a>}
                      {lead.created_at && <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{formatLeadDate(lead.created_at)}</span>}

                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <a href={buildLeadMailtoUrl(lead)} style={{ color: 'var(--gold)' }}>Transférer →</a>
                        {isCloud && onDeleteLead && (
                          confirmDeleteLeadId === lead.id ? (
                            <span style={{ display: 'inline-flex', gap: '4px' }}>
                              <button
                                type="button"
                                onClick={() => { onDeleteLead(lead.id); setConfirmDeleteLeadId(null); }}
                                className="btn-outline"
                                style={{ padding: '2px 7px', fontSize: '0.7rem', borderColor: '#ef4444', color: '#fca5a5' }}
                              >
                                Confirmer
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteLeadId(null)}
                                className="btn-outline"
                                style={{ padding: '2px 6px', fontSize: '0.7rem' }}
                              >
                                Annuler
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteLeadId(lead.id)}
                              title="Supprimer ce prospect"
                              style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer', padding: '2px', display: 'inline-flex' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Administration des courtiers (Administrateurs uniquement) */}
      {isAdmin && (
        <div
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-gold)',
            borderRadius: '12px',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px'
          }}
        >
          <div>
            <h3 className="serif-title" style={{ fontSize: '1.45rem', fontWeight: 600 }}>
              Gestion des comptes de l’équipe ({teamBrokers.length})
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Ajouter un nouveau courtier, réinitialiser un mot de passe ou désactiver un accès.
            </p>
          </div>

          <form onSubmit={handleCreateBroker} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
            <input
              required
              type="text"
              className="form-control"
              placeholder="Nom complet *"
              value={newBrokerName}
              onChange={e => setNewBrokerName(e.target.value)}
            />
            <input
              required
              type="email"
              className="form-control"
              placeholder="Courriel *"
              value={newBrokerEmail}
              onChange={e => setNewBrokerEmail(e.target.value)}
            />
            <input
              type="text"
              className="form-control"
              placeholder="Téléphone"
              value={newBrokerPhone}
              onChange={e => setNewBrokerPhone(e.target.value)}
            />
            <select
              className="form-control"
              value={newBrokerRole}
              onChange={e => setNewBrokerRole(e.target.value)}
            >
              <option value="broker">Rôle : Courtier</option>
              <option value="admin">Rôle : Admin</option>
            </select>
            <input
              type="text"
              className="form-control"
              placeholder="Mot de passe temporaire (optionnel)"
              value={newBrokerTempPwd}
              onChange={e => setNewBrokerTempPwd(e.target.value)}
            />
            <button type="submit" disabled={creatingBroker} className="btn-gold">
              <UserPlus size={14} /> {creatingBroker ? 'Création...' : 'Créer accès'}
            </button>
          </form>

          <div style={{ maxHeight: '360px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {teamBrokers.map(tb => (
              <div
                key={tb.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  padding: '8px 0',
                  borderBottom: '1px solid rgba(255,255,255,0.06)',
                  fontSize: '0.82rem'
                }}
              >
                <div>
                  <strong style={{ color: tb.active ? '#fff' : 'var(--text-muted)' }}>{tb.name}</strong>{' '}
                  <span style={{ color: 'var(--gold)', fontSize: '0.72rem' }}>
                    {tb.role === 'admin' ? '• Admin' : ''}
                  </span>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {tb.email} {!tb.active ? '(Désactivé)' : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Nouveau MDP"
                    style={{ width: '125px', padding: '4px 8px', fontSize: '0.76rem' }}
                    value={resetPwdDrafts[tb.id] || ''}
                    onChange={e => setResetPwdDrafts(prev => ({ ...prev, [tb.id]: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => handleResetBrokerPwd(tb.id)}
                    className="btn-outline"
                    style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                  >
                    Réinit. MDP
                  </button>
                  {tb.id !== broker.id && (
                    <button
                      type="button"
                      onClick={() => handleToggleBrokerActive(tb)}
                      className="btn-outline"
                      style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                    >
                      {tb.active ? 'Désactiver' : 'Activer'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
