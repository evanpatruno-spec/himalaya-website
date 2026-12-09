import React, { useState, useMemo } from 'react';
import {
  Megaphone,
  Pin,
  Trash2,
  Plus,
  Sparkles,
  FileSignature,
  FolderDown,
  Building2,
  ArrowRight
} from 'lucide-react';
import { dealBelongsToBroker } from '../../utils/prospectionBridge';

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
  onGoToTab,
  notify
}) {
  const isAdmin = broker?.role === 'admin';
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
      icon: FolderDown,
      title: 'Télécharger un document ou un logo',
      desc: 'Contrats, formulaires, charte de pancartes et logos officiels.',
      onClick: () => onGoToTab('docs')
    },
    {
      icon: Building2,
      title: 'Ajouter une propriété privée ou à l’étranger',
      desc: 'Publiez directement sur le site sans passer par Centris.',
      onClick: () => (onStartNewPrivateListing ? onStartNewPrivateListing() : onGoToTab('properties'))
    },
    {
      icon: Sparkles,
      title: 'Créer une affiche ou ma signature courriel',
      desc: 'Images prêtes pour Facebook/LinkedIn et signature en 3 clics.',
      onClick: () => (onOpenToolsSubTab ? onOpenToolsSubTab('studio') : onGoToTab('tools'))
    },
    {
      icon: FileSignature,
      title: 'Préparer une entente de confidentialité (NDA)',
      desc: 'Prête à imprimer ou enregistrer en PDF pour vos acheteurs.',
      onClick: () => onOpenNdaModal(null)
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '34px' }}>
      {/* 1. QUE VOULEZ-VOUS FAIRE AUJOURD'HUI ? */}
      <section>
        <h2 className="serif-title" style={{ fontSize: '1.75rem', fontWeight: 600, marginBottom: '6px' }}>
          Que voulez-vous faire aujourd’hui ?
        </h2>
        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginBottom: '18px' }}>
          Choisissez simplement l’action dont vous avez besoin ci-dessous.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(245px, 1fr))', gap: '16px' }}>
          {quickActions.map((act, idx) => {
            const Icon = act.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={act.onClick}
                style={{
                  textAlign: 'left',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-gold)',
                  borderRadius: '12px',
                  padding: '20px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  transition: 'transform 0.18s ease, background 0.18s ease'
                }}
              >
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(200,164,93,0.14)', border: '1px solid var(--border-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={20} color="var(--gold)" />
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#fff', lineHeight: 1.3 }}>
                  {act.title}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {act.desc}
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
                  src={deal.main_photo || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&q=70'}
                  alt={deal.title}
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
