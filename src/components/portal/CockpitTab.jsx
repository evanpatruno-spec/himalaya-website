import React, { useState, useMemo } from 'react';
import {
  Megaphone,
  Pin,
  Trash2,
  Plus,
  Sparkles,
  FileSignature,
  Copy,
  Check,
  ExternalLink,
  Users,
  Building2,
  ArrowRight
} from 'lucide-react';
import { dealBelongsToBroker } from '../../utils/prospectionBridge';
import { getPropertyUrlPath } from '../../utils/seoRouter';

export default function CockpitTab({
  broker,
  allDeals = [],
  announcements = [],
  buyerRequests = [],
  onCreateAnnouncement,
  onTogglePinAnnouncement,
  onDeleteAnnouncement,
  onOpenDeal,
  onOpenNdaModal,
  onOpenStudioForDeal,
  onGoToTab,
  notify
}) {
  const isAdmin = broker?.role === 'admin';
  const [scope, setScope] = useState('mine'); // 'mine' | 'agency'
  const [annFormOpen, setAnnFormOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPriority, setAnnPriority] = useState('normal');
  const [annPinned, setAnnPinned] = useState(false);
  const [savingAnn, setSavingAnn] = useState(false);
  const [copiedMls, setCopiedMls] = useState('');

  const myDeals = useMemo(() => {
    return allDeals.filter(d => dealBelongsToBroker(d, broker?.name));
  }, [allDeals, broker?.name]);

  const displayedDeals = scope === 'mine' ? myDeals : allDeals;

  const stats = useMemo(() => {
    const active = myDeals.filter(d => d.status !== 'Vendu' && d.status !== 'Archivé');
    const totalVolume = active.reduce((sum, d) => sum + (Number(d.price) || 0), 0);
    const forSale = active.filter(d => d.transaction_type !== 'Location').length;
    const forRent = active.filter(d => d.transaction_type === 'Location').length;
    return { activeCount: active.length, totalVolume, forSale, forRent };
  }, [myDeals]);

  const activeBuyerRequests = useMemo(() => {
    return buyerRequests.filter(r => r.status === 'Actif').slice(0, 3);
  }, [buyerRequests]);

  const handlePublishAnnouncement = async (e) => {
    e.preventDefault();
    setSavingAnn(true);
    try {
      await onCreateAnnouncement({
        title: annTitle.trim(),
        body: annBody.trim(),
        priority: annPriority,
        pinned: annPinned
      });
      setAnnTitle('');
      setAnnBody('');
      setAnnPriority('normal');
      setAnnPinned(false);
      setAnnFormOpen(false);
    } catch (err) {
      notify(err.message || 'Erreur lors de la publication.', 'error');
    } finally {
      setSavingAnn(false);
    }
  };

  const handleCopyDealLink = (deal) => {
    const fullUrl = `${window.location.origin}${getPropertyUrlPath(deal)}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(fullUrl);
      setCopiedMls(deal.mls_number);
      setTimeout(() => setCopiedMls(''), 2000);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      {/* 1. BABILLARD DE LA DIRECTION */}
      <section
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-gold)',
          borderRadius: '12px',
          padding: '20px 22px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Megaphone size={17} color="var(--gold)" />
            <h2 className="serif-title" style={{ fontSize: '1.4rem', fontWeight: 600 }}>
              Babillard de la Direction
            </h2>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setAnnFormOpen(prev => !prev)}
              className="btn-gold"
              style={{ padding: '6px 13px', fontSize: '0.78rem' }}
            >
              <Plus size={14} /> {annFormOpen ? 'Fermer' : 'Publier une annonce'}
            </button>
          )}
        </div>

        {isAdmin && annFormOpen && (
          <form
            onSubmit={handlePublishAnnouncement}
            style={{
              background: 'rgba(9,9,11,0.75)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '10px',
              padding: '16px',
              marginBottom: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <input
              required
              type="text"
              className="form-control"
              placeholder="Titre de l’annonce (ex. Réunion mensuelle, Salon de la Franchise...)"
              value={annTitle}
              onChange={e => setAnnTitle(e.target.value)}
            />
            <textarea
              required
              rows={2}
              className="form-control"
              placeholder="Message pour les courtiers..."
              value={annBody}
              onChange={e => setAnnBody(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <select
                  className="form-control"
                  style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
                  value={annPriority}
                  onChange={e => setAnnPriority(e.target.value)}
                >
                  <option value="normal">Priorité : Normale</option>
                  <option value="important">Priorité : Importante (Or)</option>
                </select>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={annPinned} onChange={e => setAnnPinned(e.target.checked)} />
                  Épingler en haut
                </label>
              </div>
              <button type="submit" disabled={savingAnn} className="btn-gold" style={{ padding: '7px 14px', fontSize: '0.8rem' }}>
                {savingAnn ? 'Publication...' : 'Diffuser à l’équipe'}
              </button>
            </div>
          </form>
        )}

        {announcements.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>Aucune annonce publiée pour le moment.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {announcements.slice(0, 5).map(ann => (
              <div
                key={ann.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  background: ann.priority === 'important' ? 'rgba(200, 164, 93, 0.08)' : 'rgba(255,255,255,0.02)',
                  border: ann.priority === 'important' ? '1px solid rgba(200, 164, 93, 0.35)' : '1px solid rgba(255,255,255,0.06)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '12px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    {ann.pinned && (
                      <span className="badge-gold" style={{ padding: '2px 7px', fontSize: '0.65rem' }}>
                        <Pin size={10} /> ÉPINGLÉ
                      </span>
                    )}
                    <strong style={{ color: '#fff', fontSize: '0.94rem' }}>{ann.title}</strong>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      • {ann.author_name} ({new Date(ann.created_at).toLocaleDateString('fr-CA')})
                    </span>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{ann.body}</p>
                </div>

                {isAdmin && (
                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => onTogglePinAnnouncement(ann.id, !ann.pinned)}
                      className="btn-outline"
                      title={ann.pinned ? 'Désépingler' : 'Épingler'}
                      style={{ padding: '5px 8px', fontSize: '0.72rem' }}
                    >
                      <Pin size={12} color={ann.pinned ? 'var(--gold)' : 'currentColor'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(ann.id)}
                      className="btn-outline"
                      title="Supprimer"
                      style={{ padding: '5px 8px', fontSize: '0.72rem', borderColor: 'rgba(239,68,68,0.35)', color: '#fca5a5' }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. KPI PERSONNELS */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '16px' }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '10px', padding: '16px 18px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mes mandats actifs</div>
          <div className="serif-title gold-gradient-text" style={{ fontSize: '1.9rem', fontWeight: 700 }}>{stats.activeCount}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{stats.forSale} vente • {stats.forRent} location</div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '10px', padding: '16px 18px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Volume actif personnel</div>
          <div className="serif-title" style={{ fontSize: '1.9rem', fontWeight: 700, color: '#fff' }}>
            {stats.totalVolume > 0 ? `${(stats.totalVolume / 1000000).toFixed(2)} M$` : '—'}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Centris + Hors-Centris</div>
        </div>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '10px', padding: '16px 18px' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Recherches Acheteurs actives</div>
          <div className="serif-title" style={{ fontSize: '1.9rem', fontWeight: 700, color: '#fff' }}>
            {buyerRequests.filter(r => r.status === 'Actif').length}
          </div>
          <button
            type="button"
            onClick={() => onGoToTab('matchmaking')}
            style={{ background: 'none', border: 'none', padding: 0, color: 'var(--gold-light)', fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            Ouvrir la bourse <ArrowRight size={12} />
          </button>
        </div>
      </section>

      {/* 3. MES MANDATS EN DIRECT + RACCOURCIS STUDIO / NDA */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h2 className="serif-title" style={{ fontSize: '1.65rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={18} color="var(--gold)" />
              {scope === 'mine' ? `Mes Mandats en direct (${myDeals.length})` : `Tous les mandats Himalaya (${allDeals.length})`}
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Générez un visuel Instagram/LinkedIn, un NDA PDF pré-rempli ou copiez le lien SEO en 1 clic.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={scope === 'mine' ? 'btn-gold' : 'btn-outline'}
              style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            >
              Mes mandats ({myDeals.length})
            </button>
            <button
              type="button"
              onClick={() => setScope('agency')}
              className={scope === 'agency' ? 'btn-gold' : 'btn-outline'}
              style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            >
              Toute l’agence ({allDeals.length})
            </button>
          </div>
        </div>

        {displayedDeals.length === 0 ? (
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '10px', padding: '24px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Aucun mandat trouvé sous votre nom pour l’instant. Vous pouvez publier un mandat Hors-Centris ou afficher tous les mandats de l’agence ci-dessus.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '16px' }}>
            {displayedDeals.slice(0, 12).map(deal => (
              <div
                key={deal.id || deal.mls_number}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <div style={{ display: 'flex', gap: '12px', padding: '14px' }}>
                  <img
                    src={deal.main_photo || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&q=70'}
                    alt={deal.title}
                    style={{ width: '88px', height: '72px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <span className="badge-gold" style={{ fontSize: '0.64rem', padding: '2px 7px' }}>
                        {deal.is_off_market ? 'HORS-CENTRIS' : deal.is_international ? 'INTERNATIONAL' : `MLS ${deal.mls_number}`}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{deal.transaction_type}</span>
                    </div>
                    <div className="serif-title" style={{ fontSize: '1.05rem', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {deal.title}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {deal.city} • <strong style={{ color: 'var(--gold-light)' }}>{deal.price_raw}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', padding: '10px 14px 14px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <button
                    type="button"
                    onClick={() => onOpenStudioForDeal(deal)}
                    className="btn-gold"
                    style={{ padding: '6px 8px', fontSize: '0.74rem', justifyContent: 'center' }}
                  >
                    <Sparkles size={12} /> Visuel Promo
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenNdaModal(deal)}
                    className="btn-outline"
                    style={{ padding: '6px 8px', fontSize: '0.74rem', justifyContent: 'center' }}
                  >
                    <FileSignature size={12} /> Générer NDA
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyDealLink(deal)}
                    className="btn-outline"
                    style={{ padding: '6px 8px', fontSize: '0.74rem', justifyContent: 'center' }}
                  >
                    {copiedMls === deal.mls_number ? <Check size={12} color="#6ee7b7" /> : <Copy size={12} />}
                    {copiedMls === deal.mls_number ? 'Copié !' : 'Copier lien'}
                  </button>
                  {onOpenDeal && (
                    <button
                      type="button"
                      onClick={() => onOpenDeal(deal)}
                      className="btn-outline"
                      style={{ padding: '6px 8px', fontSize: '0.74rem', justifyContent: 'center' }}
                    >
                      <ExternalLink size={12} /> Fiche site
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. APERÇU BOURSE ACHETEURS */}
      <section style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '12px', padding: '20px 22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
          <h3 className="serif-title" style={{ fontSize: '1.35rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={16} color="var(--gold)" /> Derniers acheteurs en recherche (Interne)
          </h3>
          <button
            type="button"
            onClick={() => onGoToTab('matchmaking')}
            className="btn-outline"
            style={{ padding: '6px 12px', fontSize: '0.76rem' }}
          >
            Voir tout / Publier un acheteur <ArrowRight size={12} />
          </button>
        </div>

        {activeBuyerRequests.length === 0 ? (
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Aucune recherche active publiée. Publiez un mandat de recherche acheteur dans l’onglet <strong>Bourse Acheteurs</strong> pour alerter les autres courtiers Himalaya.
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
            {activeBuyerRequests.map(req => (
              <div key={req.id} style={{ padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px', marginBottom: '4px' }}>
                  <span className="badge-gold" style={{ fontSize: '0.64rem', padding: '2px 7px' }}>{req.asset_type}</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--gold-light)', fontWeight: 600 }}>
                    {req.budget_max > 0 ? `Jusqu’à ${(req.budget_max / 1000000).toFixed(1)} M$` : 'Budget flexible'}
                  </span>
                </div>
                <div style={{ fontWeight: 600, color: '#fff', fontSize: '0.9rem', marginBottom: '4px' }}>{req.title}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  {req.regions || 'Québec'} • Courtier : <strong>{req.broker_name}</strong>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
