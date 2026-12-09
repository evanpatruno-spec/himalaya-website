import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  MessageSquareText,
  CheckSquare,
  Search,
  Copy,
  Check,
  Plus,
  Trash2,
  RotateCcw
} from 'lucide-react';
import { PORTAL_CHECKLISTS } from '../../data/portalChecklists';

export default function AcademyTab({
  broker,
  academyItems = [],
  onSaveAcademyItem,
  onDeleteAcademyItem,
  notify
}) {
  const isAdmin = broker?.role === 'admin';
  const [subTab, setSubTab] = useState('sop'); // 'sop' | 'scripts' | 'checklists'
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [copiedId, setCopiedId] = useState('');

  // Personnalisation rapide des scripts
  const [ownerPlaceholder, setOwnerPlaceholder] = useState('');
  const [assetPlaceholder, setAssetPlaceholder] = useState('');
  const [regionPlaceholder, setRegionPlaceholder] = useState('');

  // Ajout Admin SOP / Script
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [newKind, setNewKind] = useState('sop');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Prospection & Mandats');
  const [newBadge, setNewBadge] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newBodyText, setNewBodyText] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Checklists interactives persistées par courtier
  const storageKey = `himalaya_portal_chk_${broker?.id || 'default'}`;
  const [checkedMap, setCheckedMap] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(checkedMap));
    } catch {
      // ignore
    }
  }, [checkedMap, storageKey]);

  const sops = useMemo(() => academyItems.filter(i => i.kind === 'sop'), [academyItems]);
  const scripts = useMemo(() => academyItems.filter(i => i.kind === 'script'), [academyItems]);

  const categories = useMemo(() => {
    const list = subTab === 'sop' ? sops : scripts;
    return Array.from(new Set(list.map(i => i.category).filter(Boolean)));
  }, [subTab, sops, scripts]);

  const visibleItems = useMemo(() => {
    const list = subTab === 'sop' ? sops : scripts;
    const q = search.trim().toLowerCase();
    return list.filter(item => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (!q) return true;
      return `${item.title} ${item.summary} ${item.category}`.toLowerCase().includes(q);
    });
  }, [subTab, sops, scripts, catFilter, search]);

  const personalizeScript = (rawTemplate) => {
    let text = String(rawTemplate || '');
    text = text.replace(/\[Courtier Himalaya\]/g, broker?.name || '[Courtier Himalaya]');
    text = text.replace(/\[Téléphone\]/g, broker?.phone || '[Téléphone]');
    if (ownerPlaceholder.trim()) {
      text = text.replace(/\[Nom du Propriétaire\]/g, ownerPlaceholder.trim());
    }
    if (assetPlaceholder.trim()) {
      text = text.replace(/\[Nom de l'Actif\]/g, assetPlaceholder.trim());
    }
    if (regionPlaceholder.trim()) {
      text = text.replace(/\[Région\]/g, regionPlaceholder.trim());
    }
    return text;
  };

  const handleCopyScript = (item) => {
    const finalTxt = personalizeScript(item.content_json?.template || '');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(finalTxt);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(''), 2000);
    }
  };

  const handleAddAcademyItem = async (e) => {
    e.preventDefault();
    setSavingItem(true);
    try {
      const contentJson =
        newKind === 'script'
          ? { template: newBodyText.trim() }
          : {
              keyTakeaways: [],
              sections: [
                {
                  heading: 'Procédure détaillée',
                  points: newBodyText
                    .split('\n')
                    .map(l => l.trim())
                    .filter(Boolean)
                }
              ]
            };

      await onSaveAcademyItem({
        kind: newKind,
        title: newTitle.trim(),
        category: newCategory.trim(),
        badge: newBadge.trim() || (newKind === 'sop' ? 'SOP' : 'Script'),
        summary: newSummary.trim(),
        content_json: contentJson
      });

      setNewTitle('');
      setNewBadge('');
      setNewSummary('');
      setNewBodyText('');
      setAddFormOpen(false);
    } catch (err) {
      notify(err.message || 'Erreur lors de l’ajout.', 'error');
    } finally {
      setSavingItem(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
        <div>
          <h2 className="serif-title" style={{ fontSize: '1.75rem', fontWeight: 600 }}>
            Guides pratiques &amp; Modèles de messages
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Nos méthodes maison, des messages prêts à envoyer (avec votre nom et téléphone déjà remplis) et des listes de vérification.
          </p>
        </div>

        {isAdmin && subTab !== 'checklists' && (
          <button
            type="button"
            onClick={() => {
              setNewKind(subTab === 'scripts' ? 'script' : 'sop');
              setAddFormOpen(prev => !prev);
            }}
            className="btn-gold"
            style={{ padding: '8px 14px', fontSize: '0.82rem' }}
          >
            <Plus size={14} /> {addFormOpen ? 'Fermer' : `Ajouter un ${subTab === 'scripts' ? 'modèle' : 'guide'}`}
          </button>
        )}
      </div>

      {/* Sous-onglets */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {[
          { id: 'sop', icon: BookOpen, label: `Guides pratiques (${sops.length})` },
          { id: 'scripts', icon: MessageSquareText, label: `Modèles d’appels & courriels (${scripts.length})` },
          { id: 'checklists', icon: CheckSquare, label: `Listes de vérification (${PORTAL_CHECKLISTS.length})` }
        ].map(t => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => { setSubTab(t.id); setCatFilter('all'); }}
              className={active ? 'btn-gold' : 'btn-outline'}
              style={{ padding: '7px 14px', fontSize: '0.8rem' }}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {isAdmin && addFormOpen && subTab !== 'checklists' && (
        <form
          onSubmit={handleAddAcademyItem}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-gold)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '22px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px'
          }}
        >
          <select className="form-control" value={newKind} onChange={e => setNewKind(e.target.value)}>
            <option value="sop">Guide SOP</option>
            <option value="script">Script / Modèle courriel</option>
          </select>
          <input
            required
            type="text"
            className="form-control"
            placeholder="Titre *"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
          />
          <input
            type="text"
            className="form-control"
            placeholder="Catégorie (ex. Prospection & Mandats)"
            value={newCategory}
            onChange={e => setNewCategory(e.target.value)}
          />
          <input
            type="text"
            className="form-control"
            placeholder="Badge court (ex. SOP #05)"
            value={newBadge}
            onChange={e => setNewBadge(e.target.value)}
          />
          <input
            type="text"
            className="form-control"
            style={{ gridColumn: '1 / -1' }}
            placeholder="Résumé court"
            value={newSummary}
            onChange={e => setNewSummary(e.target.value)}
          />
          <textarea
            required
            rows={5}
            className="form-control"
            style={{ gridColumn: '1 / -1' }}
            placeholder={
              newKind === 'script'
                ? 'Texte du script (utilisez [Courtier Himalaya], [Téléphone], [Nom du Propriétaire], [Nom de l\'Actif], [Région])'
                : 'Points de la procédure (1 point par ligne)'
            }
            value={newBodyText}
            onChange={e => setNewBodyText(e.target.value)}
          />
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" disabled={savingItem} className="btn-gold">
              {savingItem ? 'Enregistrement...' : 'Enregistrer dans l’Académie'}
            </button>
          </div>
        </form>
      )}

      {/* Recherche & filtres SOP / Scripts */}
      {subTab !== 'checklists' && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setCatFilter('all')}
              className={catFilter === 'all' ? 'btn-gold' : 'btn-outline'}
              style={{ padding: '5px 11px', fontSize: '0.75rem' }}
            >
              Tous
            </button>
            {categories.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={catFilter === c ? 'btn-gold' : 'btn-outline'}
                style={{ padding: '5px 11px', fontSize: '0.75rem' }}
              >
                {c}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: '240px' }}>
            <Search size={14} color="var(--gold)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              className="form-control"
              placeholder="Rechercher un guide ou script..."
              style={{ paddingLeft: '32px', fontSize: '0.82rem' }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* VUE 1 : GUIDES SOP */}
      {subTab === 'sop' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {visibleItems.map(sop => {
            const takeaways = Array.isArray(sop.content_json?.keyTakeaways) ? sop.content_json.keyTakeaways : [];
            const sections = Array.isArray(sop.content_json?.sections) ? sop.content_json.sections : [];
            return (
              <article
                key={sop.id}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '12px',
                  padding: '22px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <span className="badge-gold">{sop.category}</span>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {sop.read_time} • {sop.author}
                      </span>
                    </div>
                    <h3 className="serif-title" style={{ fontSize: '1.45rem', fontWeight: 600, color: '#fff' }}>
                      {sop.title}
                    </h3>
                  </div>

                  {isAdmin && (
                    confirmDeleteId === sop.id ? (
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          type="button"
                          onClick={() => { onDeleteAcademyItem(sop.id); setConfirmDeleteId(null); }}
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
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(sop.id)}
                        className="btn-outline"
                        title="Supprimer ce SOP"
                        style={{ padding: '5px 9px', borderColor: 'rgba(239,68,68,0.35)', color: '#fca5a5' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )
                  )}
                </div>

                {sop.summary && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '14px' }}>
                    {sop.summary}
                  </p>
                )}

                {takeaways.length > 0 && (
                  <div style={{ background: 'rgba(200,164,93,0.08)', borderLeft: '3px solid var(--gold)', padding: '12px 16px', borderRadius: '6px', marginBottom: '16px' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Points clés à retenir
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.84rem', color: '#fff', lineHeight: 1.55 }}>
                      {takeaways.map((kt, idx) => (
                        <li key={idx} style={{ marginBottom: '4px' }}>{kt}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                  {sections.map((sec, idx) => (
                    <div key={idx} style={{ paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--gold-light)', marginBottom: '8px' }}>
                        {sec.heading}
                      </h4>
                      <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                        {(sec.points || []).map((pt, pIdx) => (
                          <li key={pIdx} style={{ marginBottom: '5px' }}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* VUE 2 : MODÈLES D'APPELS & COURRIELS */}
      {subTab === 'scripts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ background: 'rgba(200,164,93,0.07)', border: '1px solid rgba(200,164,93,0.3)', borderRadius: '10px', padding: '11px 16px', fontSize: '0.84rem', color: 'var(--gold-light)' }}>
            Votre nom (<strong>{broker?.name}</strong>) et votre téléphone sont déjà remplis dans chaque modèle. Ajoutez simplement le nom du client ou le secteur ci-dessous si vous le souhaitez :
          </div>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-gold)', borderRadius: '10px', padding: '14px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Nom du propriétaire (optionnel)"
              value={ownerPlaceholder}
              onChange={e => setOwnerPlaceholder(e.target.value)}
            />
            <input
              type="text"
              className="form-control"
              placeholder="Nom de l'actif / adresse"
              value={assetPlaceholder}
              onChange={e => setAssetPlaceholder(e.target.value)}
            />
            <input
              type="text"
              className="form-control"
              placeholder="Région (ex. Estrie)"
              value={regionPlaceholder}
              onChange={e => setRegionPlaceholder(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            {visibleItems.map(sc => {
              const text = personalizeScript(sc.content_json?.template || '');
              return (
                <div
                  key={sc.id}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span className="badge-gold">{sc.category}</span>
                      {sc.badge && <span style={{ fontSize: '0.7rem', color: '#6ee7b7', fontWeight: 600 }}>{sc.badge}</span>}
                    </div>
                    <h3 className="serif-title" style={{ fontSize: '1.15rem', fontWeight: 600, color: '#fff', marginBottom: '10px' }}>
                      {sc.title}
                    </h3>
                    <div style={{ background: '#09090b', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '8px', padding: '12px', fontSize: '0.8rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.55, maxHeight: '240px', overflowY: 'auto' }}>
                      {text}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => handleCopyScript(sc)}
                      className="btn-gold"
                      style={{ flex: 1, justifyContent: 'center', padding: '7px 12px', fontSize: '0.78rem' }}
                    >
                      {copiedId === sc.id ? <Check size={14} /> : <Copy size={14} />}
                      {copiedId === sc.id ? 'Copié avec vos coordonnées !' : 'Copier le message personnalisé'}
                    </button>
                    {isAdmin && (
                      confirmDeleteId === sc.id ? (
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            onClick={() => { onDeleteAcademyItem(sc.id); setConfirmDeleteId(null); }}
                            className="btn-outline"
                            style={{ padding: '6px 10px', fontSize: '0.72rem', borderColor: '#ef4444', color: '#fca5a5' }}
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="btn-outline"
                            style={{ padding: '6px 8px', fontSize: '0.72rem' }}
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(sc.id)}
                          className="btn-outline"
                          title="Supprimer ce modèle"
                          style={{ padding: '7px 10px', borderColor: 'rgba(239,68,68,0.35)', color: '#fca5a5' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VUE 3 : CHECKLISTS DUE DILIGENCE */}
      {subTab === 'checklists' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {PORTAL_CHECKLISTS.map(chk => {
            const doneCount = chk.items.filter(it => checkedMap[it.id]).length;
            const pct = Math.round((doneCount / chk.items.length) * 100);
            return (
              <div
                key={chk.id}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '12px',
                  padding: '20px 22px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '10px' }}>
                  <div>
                    <h3 className="serif-title" style={{ fontSize: '1.35rem', fontWeight: 600, color: '#fff' }}>
                      {chk.title}
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{chk.subtitle}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span className="badge-gold">{doneCount} / {chk.items.length} ({pct} %)</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...checkedMap };
                        chk.items.forEach(it => { delete next[it.id]; });
                        setCheckedMap(next);
                      }}
                      className="btn-outline"
                      style={{ padding: '5px 10px', fontSize: '0.72rem' }}
                    >
                      <RotateCcw size={12} /> Réinit.
                    </button>
                  </div>
                </div>

                <div style={{ height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden', marginBottom: '14px' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--gold)', transition: 'width 0.25s ease' }} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {chk.items.map(it => {
                    const checked = Boolean(checkedMap[it.id]);
                    return (
                      <label
                        key={it.id}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          background: checked ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.02)',
                          cursor: 'pointer',
                          fontSize: '0.84rem',
                          color: checked ? '#6ee7b7' : 'var(--text-secondary)'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setCheckedMap(prev => ({ ...prev, [it.id]: !prev[it.id] }))}
                          style={{ marginTop: '3px' }}
                        />
                        <span style={{ flex: 1, textDecoration: checked ? 'line-through' : 'none' }}>{it.text}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>{it.category}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
