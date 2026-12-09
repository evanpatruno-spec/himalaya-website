import React, { useState } from 'react';
import { KeyRound, ExternalLink, UserPlus, Eye, EyeOff } from 'lucide-react';
import {
  changePortalPassword,
  adminCreateBroker,
  adminResetBrokerPassword,
  adminToggleBroker
} from '../../utils/portalApi';
import { buildLeadMailtoUrl, exportStoredLeadsToCsv } from '../../utils/prospectionBridge';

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
  crmUrl,
  notify
}) {
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);

  const [newBrokerName, setNewBrokerName] = useState('');
  const [newBrokerEmail, setNewBrokerEmail] = useState('');
  const [newBrokerPhone, setNewBrokerPhone] = useState('');
  const [newBrokerRole, setNewBrokerRole] = useState('broker');
  const [newBrokerTempPwd, setNewBrokerTempPwd] = useState('');
  const [creatingBroker, setCreatingBroker] = useState(false);
  const [resetPwdDrafts, setResetPwdDrafts] = useState({});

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

        {/* Demandes reçues du site web */}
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
              <h3 className="serif-title" style={{ fontSize: '1.45rem', fontWeight: 600 }}>
                Demandes reçues du site ({filteredLeads.length})
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Formulaires de contact, ententes NDA et demandes d’évaluation sur cet appareil.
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
                Ouvrir Himalaya Prospection <ExternalLink size={12} />
              </a>
              {filteredLeads.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportStoredLeadsToCsv()}
                  className="btn-outline"
                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                >
                  Exporter CSV
                </button>
              )}
            </div>
          </div>

          {filteredLeads.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Aucune demande enregistrée sur cet appareil pour le moment.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto' }}>
              {filteredLeads.slice(0, 15).map(lead => (
                <div
                  key={lead.id}
                  style={{
                    padding: '10px 12px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: '8px',
                    fontSize: '0.82rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                    <strong style={{ color: '#fff' }}>{lead.fullName || lead.nom || lead.name || 'Client'}</strong>
                    <span style={{ fontSize: '0.72rem', color: 'var(--gold)' }}>{(lead.type || 'WEB').toUpperCase()}</span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    {lead.dealTitle || lead.subject || lead.property_title || 'Demande générale'}
                  </div>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '0.76rem' }}>
                    {lead.phone && <a href={`tel:${String(lead.phone).replace(/[^\d+]/g, '')}`} style={{ color: '#fff' }}>{lead.phone}</a>}
                    {lead.email && <a href={`mailto:${lead.email}`} style={{ color: 'var(--gold-light)' }}>{lead.email}</a>}
                    <a href={buildLeadMailtoUrl(lead)} style={{ marginLeft: 'auto', color: 'var(--gold)' }}>Transférer →</a>
                  </div>
                </div>
              ))}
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
