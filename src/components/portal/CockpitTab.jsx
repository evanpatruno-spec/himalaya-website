import React, { useState, useMemo } from 'react';
import {
  Megaphone,
  Pin,
  Trash2,
  Plus,
  Sparkles,
  FileSignature,
  FileText,
  Building2,
  ArrowRight,
  HelpCircle,
  Home
} from 'lucide-react';
import { dealBelongsToBroker } from '../../utils/prospectionBridge';
import { INITIAL_HIMALAYA_BROKERS } from '../../data/brokersData';

export default function CockpitTab({
  broker,
  allDeals = [],
  announcements = [],
  onCreateAnnouncement,
  onTogglePinAnnouncement,
  onDeleteAnnouncement,
  onOpenNdaModal,
  onOpenStudioForDeal,
  onStartNewPrivateListing,
  onOpenToolsSubTab,
  onOpenHelp,
  onGoToTab,
  notify
}) {
  const isAdmin = broker?.role === 'admin';
  const officialBroker = useMemo(() => {
    const norm = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const bid = norm(broker?.id);
    const bemail = norm(broker?.email);
    const bname = norm(broker?.name);
    return INITIAL_HIMALAYA_BROKERS.find(
      (b) => (bid && norm(b.id) === bid) || (bemail && norm(b.email) === bemail) || (bname && norm(b.name) === bname)
    ) || null;
  }, [broker?.id, broker?.email, broker?.name]);
  const isDirection =
    officialBroker?.category === 'direction' ||
    (Array.isArray(officialBroker?.categories) && officialBroker.categories.includes('direction'));
  const heroEyebrow = isDirection ? 'Direction • Immobilier Himalaya' : 'Courtier • Immobilier Himalaya';
  const heroSubtitle = officialBroker?.shortTitle || officialBroker?.title || 'Courtier immobilier';
  const [annFormOpen, setAnnFormOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPriority, setAnnPriority] = useState('normal');
  const [annPinned, setAnnPinned] = useState(false);
  const [savingAnn, setSavingAnn] = useState(false);

  const myDeals = useMemo(() => {
    return allDeals.filter(d => dealBelongsToBroker(d, broker?.name));
  }, [allDeals, broker?.name]);

  const previewDeals = myDeals.length > 0 ? myDeals.slice(0, 6) : allDeals.slice(0, 6);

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

  const quickActions = [
    {
      icon: FileText,
      image: '/gx/portal/tile-documents.jpg',
      fallbackImage: '/gx/partage.jpg',
      title: 'Documents & Modèles',
      desc: 'Contrats, pancartes, logos officiels et calculateurs',
      onClick: () => onGoToTab('docs')
    },
    {
      icon: Building2,
      image: '/gx/portal/tile-private-listing.jpg',
      fallbackImage: '/gx/01/specialite3.jpg',
      title: 'Ajouter une propriété privée',
      desc: 'Publiez hors-Centris ou à l’étranger sans passer par Centris',
      onClick: () => (onStartNewPrivateListing ? onStartNewPrivateListing() : onGoToTab('properties'))
    },
    {
      icon: Sparkles,
      image: '/gx/portal/tile-marketing-poster.jpg',
      fallbackImage: '/gx/01/specialite1.jpg',
      title: 'Créer une affiche pub',
      desc: 'Visuels prêts pour Facebook, Instagram, LinkedIn et signature',
      onClick: () => (onOpenToolsSubTab ? onOpenToolsSubTab('studio') : onGoToTab('tools'))
    },
    {
      icon: FileSignature,
      image: '/gx/portal/tile-nda-contract.jpg',
      fallbackImage: '/gx/01/specialite6.jpg',
      title: 'Créer une entente NDA',
      desc: 'Entente de confidentialité pré-remplie prête à signer en PDF',
      onClick: () => onOpenNdaModal(null)
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '34px' }}>
      {/* 1. HERO BANNER PANORAMIQUE CONCEPT 1 */}
      <section className="portal-hero">
        <img
          src="/gx/portal/hero-waterfront.jpg"
          alt="Propriété prestige Immobilier Himalaya"
          onError={e => { e.target.src = '/gx/01/specialite2.jpg'; }}
          className="portal-hero-bg"
        />
        <div className="portal-hero-overlay" />

        <div className="portal-hero-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: '22px', flexWrap: 'wrap' }}>
            <img
              src={broker?.photo || '/gx/00/defaut_courtier.jpg'}
              alt={broker?.name || 'Courtier Himalaya'}
              onError={e => { e.target.src = '/gx/00/defaut_courtier.jpg'; }}
              className="portal-hero-avatar"
            />
            <div>
              <div
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'var(--gold-light)',
                  marginBottom: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Home size={13} color="var(--gold)" />
                {heroEyebrow}
              </div>
              <h1
                className="serif-title"
                style={{
                  fontSize: 'clamp(1.7rem, 3vw, 2.45rem)',
                  fontWeight: 600,
                  color: '#ffffff',
                  lineHeight: 1.12,
                  textShadow: '0 4px 20px rgba(0, 0, 0, 0.65)',
                  marginBottom: '6px'
                }}
              >
                Bonjour, {broker?.name}
              </h1>
              <p
                style={{
                  fontSize: '0.96rem',
                  color: 'rgba(255, 255, 255, 0.84)',
                  textShadow: '0 2px 10px rgba(0, 0, 0, 0.7)'
                }}
              >
                {heroSubtitle}
              </p>
            </div>
          </div>

          {onOpenHelp && (
            <button
              type="button"
              onClick={onOpenHelp}
              className="portal-help-pill"
            >
              <HelpCircle size={17} /> Besoin d’aide ?
            </button>
          )}
        </div>
      </section>

      {/* 2. GRILLE 2x2 DES TUILES PHOTO PRESTIGE */}
      <section>
        <div className="portal-action-grid">
          {quickActions.map((act, idx) => {
            const Icon = act.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={act.onClick}
                className="portal-action-tile"
              >
                <img
                  src={act.image}
                  alt={act.title}
                  onError={e => {
                    if (act.fallbackImage && !e.target.dataset.fb) {
                      e.target.dataset.fb = '1';
                      e.target.src = act.fallbackImage;
                    }
                  }}
                  className="portal-action-tile-bg"
                />
                <div className="portal-action-tile-overlay" />

                <div className="portal-action-icon">
                  <Icon size={21} color="var(--gold-light)" />
                </div>

                <div className="portal-action-text">
                  <div
                    className="serif-title"
                    style={{
                      fontSize: 'clamp(1.22rem, 1.8vw, 1.52rem)',
                      fontWeight: 600,
                      color: '#ffffff',
                      lineHeight: 1.2,
                      marginBottom: '5px',
                      textShadow: '0 2px 14px rgba(0, 0, 0, 0.8)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px'
                    }}
                  >
                    <span>{act.title}</span>
                    <ArrowRight size={18} color="var(--gold-light)" className="portal-action-arrow" />
                  </div>
                  <div
                    style={{
                      fontSize: '0.86rem',
                      color: 'rgba(255, 255, 255, 0.8)',
                      lineHeight: 1.45,
                      textShadow: '0 1px 10px rgba(0, 0, 0, 0.85)'
                    }}
                  >
                    {act.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. MESSAGES DE LA DIRECTION */}
      <section
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '12px',
          padding: '22px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Megaphone size={18} color="var(--gold)" />
            <h2 className="serif-title" style={{ fontSize: '1.45rem', fontWeight: 600 }}>
              Messages de la Direction
            </h2>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setAnnFormOpen(prev => !prev)}
              className="btn-gold"
              style={{ padding: '7px 14px', fontSize: '0.82rem' }}
            >
              <Plus size={14} /> {annFormOpen ? 'Fermer' : 'Publier un message'}
            </button>
          )}
        </div>

        {isAdmin && annFormOpen && (
          <form
            onSubmit={handlePublishAnnouncement}
            style={{
              background: 'rgba(9,9,11,0.75)',
              border: '1px solid var(--border-gold)',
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
              placeholder="Titre du message..."
              value={annTitle}
              onChange={e => setAnnTitle(e.target.value)}
            />
            <textarea
              required
              rows={2}
              className="form-control"
              placeholder="Écrivez votre message pour toute l’équipe..."
              value={annBody}
              onChange={e => setAnnBody(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <select
                  className="form-control"
                  style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
                  value={annPriority}
                  onChange={e => setAnnPriority(e.target.value)}
                >
                  <option value="normal">Message normal</option>
                  <option value="important">Message important</option>
                </select>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={annPinned} onChange={e => setAnnPinned(e.target.checked)} />
                  Garder en haut
                </label>
              </div>
              <button type="submit" disabled={savingAnn} className="btn-gold" style={{ padding: '8px 16px', fontSize: '0.84rem' }}>
                {savingAnn ? 'Envoi...' : 'Publier'}
              </button>
            </div>
          </form>
        )}

        {announcements.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>Aucun message pour le moment.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {announcements.slice(0, 3).map(ann => (
              <div
                key={ann.id}
                style={{
                  padding: '14px 16px',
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
                      <span className="badge-gold" style={{ padding: '2px 7px', fontSize: '0.68rem' }}>
                        <Pin size={10} /> IMPORTANT
                      </span>
                    )}
                    <strong style={{ color: '#fff', fontSize: '0.96rem' }}>{ann.title}</strong>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      • {ann.author_name}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{ann.body}</p>
                </div>

                {isAdmin && (
                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => onTogglePinAnnouncement(ann.id, !ann.pinned)}
                      className="btn-outline"
                      title={ann.pinned ? 'Ne plus garder en haut' : 'Garder en haut'}
                      style={{ padding: '6px 9px', fontSize: '0.75rem' }}
                    >
                      <Pin size={12} color={ann.pinned ? 'var(--gold)' : 'currentColor'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(ann.id)}
                      className="btn-outline"
                      title="Supprimer"
                      style={{ padding: '6px 9px', fontSize: '0.75rem', borderColor: 'rgba(239,68,68,0.35)', color: '#fca5a5' }}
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

      {/* 3. APERÇU CALME DE MES PROPRIÉTÉS EN LIGNE */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h2 className="serif-title" style={{ fontSize: '1.55rem', fontWeight: 600 }}>
              {myDeals.length > 0 ? `Vos propriétés en ligne (${myDeals.length})` : `Propriétés Himalaya en ligne (${allDeals.length})`}
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Préparez une affiche publicitaire ou une entente de confidentialité en un clic.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onGoToTab('properties')}
            className="btn-outline"
            style={{ padding: '8px 14px', fontSize: '0.84rem' }}
          >
            Voir toutes mes propriétés <ArrowRight size={14} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {previewDeals.map(deal => (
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
                  src={deal.main_photo || '/gx/portal/tile-private-listing.jpg'}
                  alt={deal.title}
                  onError={e => { e.target.src = '/gx/portal/tile-private-listing.jpg'; }}
                  style={{ width: '88px', height: '72px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--gold)', fontWeight: 700, marginBottom: '3px' }}>
                    {deal.is_off_market ? 'Privé (Hors-Centris)' : deal.is_international ? 'À l’étranger' : `Centris #${deal.mls_number}`}
                  </div>
                  <div className="serif-title" style={{ fontSize: '1.08rem', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {deal.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {deal.city} • <strong style={{ color: 'var(--gold-light)' }}>{deal.price_raw}</strong>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '10px 14px 14px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <button
                  type="button"
                  onClick={() => onOpenStudioForDeal(deal)}
                  className="btn-gold"
                  style={{ padding: '7px 10px', fontSize: '0.8rem', justifyContent: 'center' }}
                >
                  <Sparkles size={13} /> Créer une affiche
                </button>
                <button
                  type="button"
                  onClick={() => onOpenNdaModal(deal)}
                  className="btn-outline"
                  style={{ padding: '7px 10px', fontSize: '0.8rem', justifyContent: 'center' }}
                >
                  <FileSignature size={13} /> Entente NDA
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
