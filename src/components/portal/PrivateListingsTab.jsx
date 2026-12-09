import React, { useState, useMemo } from 'react';
import {
  Plus,
  Image as ImageIcon,
  Star,
  ChevronUp,
  ChevronDown,
  EyeOff,
  Lock,
  Globe,
  Edit3,
  Trash2,
  Sparkles,
  FileSignature,
  MapPin
} from 'lucide-react';
import {
  createCustomListing,
  updateCustomListing,
  deleteCustomListing,
  uploadPortalListingPhoto
} from '../../utils/portalApi';

const LISTING_CATEGORIES = [
  'Commercial',
  'Commercial & Industriel',
  'Terrain Commercial & Foncier',
  'Hôtellerie & Auberge',
  'Camping & Plein Air',
  'Multilogement',
  'Résidentiel',
  'Franchise'
];

export function createEmptyListingForm() {
  return {
    id: null,
    listing_kind: 'off_market',
    status: 'Actif sur le marché',
    title: '',
    title_en: '',
    transaction_type: 'Vente',
    category: 'Commercial',
    price: '',
    price_currency: 'CAD',
    price_add_taxes: false,
    hide_exact_address: false,
    require_nda: false,
    country: 'Canada',
    region: '',
    city: '',
    address: '',
    postal_code: '',
    description: '',
    description_en: '',
    inclusions: '',
    exclusions: '',
    spec_lot: '',
    spec_building: '',
    spec_zoning: '',
    spec_year: '',
    spec_units: '',
    photos: []
  };
}

export default function PrivateListingsTab({
  broker,
  customDeals = [],
  centrisDeals = [],
  dealsLoading = false,
  listingFormOpen,
  setListingFormOpen,
  listingForm,
  setListingForm,
  showMoreListingOptions,
  setShowMoreListingOptions,
  onDealSaved,
  onDealDeleted,
  onOpenDeal,
  onOpenStudioForDeal,
  onOpenNdaModal,
  onGoToHome,
  notify
}) {
  const [viewMode, setViewMode] = useState('private'); // 'private' | 'centris' | 'all'
  const [savingListing, setSavingListing] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [confirmDeleteDealId, setConfirmDeleteDealId] = useState(null);

  const visibleDeals = useMemo(() => {
    if (viewMode === 'centris') return centrisDeals;
    if (viewMode === 'all') return [...customDeals, ...centrisDeals];
    return customDeals;
  }, [viewMode, customDeals, centrisDeals]);

  const handlePhotosSelect = async (fileList) => {
    const files = Array.from(fileList || []).slice(0, 10);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const uploadedUrls = [];
      for (const f of files) {
        const res = await uploadPortalListingPhoto(f);
        if (res.url) uploadedUrls.push(res.url);
      }
      setListingForm(prev => ({
        ...prev,
        photos: [...prev.photos, ...uploadedUrls]
      }));
      notify(`${uploadedUrls.length} photo(s) téléversée(s) avec succès.`);
    } catch (err) {
      notify(err.message || 'Erreur lors du téléversement photo.', 'error');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const setMainListingPhoto = (idx) => {
    setListingForm(prev => {
      const list = [...prev.photos];
      if (idx <= 0 || idx >= list.length) return prev;
      const [chosen] = list.splice(idx, 1);
      list.unshift(chosen);
      return { ...prev, photos: list };
    });
  };

  const removeListingPhoto = (idx) => {
    setListingForm(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== idx)
    }));
  };

  const startEditListing = (deal) => {
    const specs = deal.specs || {};
    setListingForm({
      id: deal.id,
      listing_kind: deal.listing_kind || (deal.is_international ? 'international' : 'off_market'),
      status: deal.status || 'Actif sur le marché',
      title: deal.title || '',
      title_en: deal.title_en === deal.title ? '' : (deal.title_en || ''),
      transaction_type: deal.transaction_type || 'Vente',
      category: deal.category || 'Commercial',
      price: deal.price > 0 ? String(deal.price) : '',
      price_currency: deal.price_currency || 'CAD',
      price_add_taxes: Boolean(deal.price_add_taxes),
      hide_exact_address: Boolean(deal.hide_exact_address),
      require_nda: Boolean(deal.require_nda),
      country: deal.country || specs['Pays'] || 'Canada',
      region: deal.region || '',
      city: deal.city || '',
      address: deal.raw_address ?? deal.address ?? '',
      postal_code: deal.postal_code || '',
      description: deal.description || '',
      description_en: deal.description_en === deal.description ? '' : (deal.description_en || ''),
      inclusions: deal.inclusions || '',
      exclusions: deal.exclusions || '',
      spec_lot: specs['Superficie du terrain'] || '',
      spec_building: specs['Superficie habitable'] || '',
      spec_zoning: specs['Zonage'] || '',
      spec_year: specs['Année de construction'] || '',
      spec_units: specs["Nombre d'unités au total"] || '',
      photos: Array.isArray(deal.photos) ? deal.photos : []
    });
    setListingFormOpen(true);
    setShowMoreListingOptions(true);
  };

  const handleSaveListing = async (e) => {
    e.preventDefault();
    setSavingListing(true);
    try {
      const specs = {};
      if (listingForm.spec_lot.trim()) specs['Superficie du terrain'] = listingForm.spec_lot.trim();
      if (listingForm.spec_building.trim()) specs['Superficie habitable'] = listingForm.spec_building.trim();
      if (listingForm.spec_zoning.trim()) specs['Zonage'] = listingForm.spec_zoning.trim();
      if (listingForm.spec_year.trim()) specs['Année de construction'] = listingForm.spec_year.trim();
      if (listingForm.spec_units.trim()) specs["Nombre d'unités au total"] = listingForm.spec_units.trim();

      const payload = {
        ...(listingForm.id ? { id: listingForm.id } : {}),
        listing_kind: listingForm.listing_kind,
        status: listingForm.status,
        title: listingForm.title.trim(),
        title_en: listingForm.title_en.trim() || listingForm.title.trim(),
        transaction_type: listingForm.transaction_type,
        category: listingForm.category,
        price: Number(String(listingForm.price).replace(/\s+/g, '').replace(',', '.')) || 0,
        price_currency: listingForm.price_currency,
        price_add_taxes: listingForm.price_add_taxes,
        hide_exact_address: listingForm.hide_exact_address,
        require_nda: listingForm.require_nda,
        country: listingForm.country.trim() || 'Canada',
        region: listingForm.region.trim() || listingForm.city.trim(),
        city: listingForm.city.trim(),
        address: listingForm.address.trim(),
        postal_code: listingForm.postal_code.trim(),
        description: listingForm.description.trim(),
        description_en: listingForm.description_en.trim(),
        inclusions: listingForm.inclusions.trim(),
        exclusions: listingForm.exclusions.trim(),
        specs,
        photos: listingForm.photos
      };

      const isEdit = Boolean(listingForm.id);
      const res = isEdit
        ? await updateCustomListing(payload)
        : await createCustomListing(payload);

      if (onDealSaved) onDealSaved(res.deal, isEdit);
      notify(
        isEdit
          ? 'Propriété mise à jour.'
          : res.deal.status === 'Actif sur le marché'
          ? 'Propriété publiée immédiatement sur le site Himalaya !'
          : 'Brouillon enregistré.'
      );

      setListingForm(createEmptyListingForm());
      setListingFormOpen(false);
    } catch (err) {
      notify(err.message || 'Erreur lors de l’enregistrement de la propriété.', 'error');
    } finally {
      setSavingListing(false);
    }
  };

  const handleQuickStatus = async (deal, nextStatus) => {
    try {
      const res = await updateCustomListing({ id: deal.id, status: nextStatus, statusOnly: true });
      if (onDealSaved) onDealSaved(res.deal, true);
      notify(`Statut mis à jour : ${nextStatus}`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteListing = async (id) => {
    try {
      await deleteCustomListing(id);
      if (onDealDeleted) onDealDeleted(id);
      setConfirmDeleteDealId(null);
      notify('Propriété supprimée.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
        <div>
          <h2 className="serif-title" style={{ fontSize: '1.8rem', fontWeight: 600 }}>
            Mes propriétés privées &amp; en ligne
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Ajoutez ici un client qui ne veut pas aller sur Centris ou un bien à l’étranger. Vos fiches Centris s’affichent automatiquement.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (listingFormOpen) {
              setListingFormOpen(false);
              setShowMoreListingOptions(false);
              setListingForm(createEmptyListingForm());
            } else {
              setListingForm(createEmptyListingForm());
              setShowMoreListingOptions(false);
              setListingFormOpen(true);
            }
          }}
          className="btn-gold"
          style={{ padding: '10px 18px', fontSize: '0.88rem' }}
        >
          <Plus size={16} /> {listingFormOpen ? 'Fermer le formulaire' : 'Ajouter une propriété privée'}
        </button>
      </div>

      {/* FORMULAIRE SIMPLIFIÉ EN 2 NIVEAUX */}
      {listingFormOpen && (
        <form
          onSubmit={handleSaveListing}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-gold)',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '12px' }}>
            <h3 className="serif-title" style={{ fontSize: '1.45rem', fontWeight: 600 }}>
              {listingForm.id ? 'Modifier la propriété' : 'Nouvelle propriété privée ou à l’étranger'}
            </h3>
            <span style={{ fontSize: '0.82rem', color: 'var(--gold-light)' }}>
              Courtier : <strong>{broker.name}</strong>
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                1. Où se situe la propriété ?
              </label>
              <select
                className="form-control"
                value={listingForm.listing_kind}
                onChange={e => {
                  const kind = e.target.value;
                  setListingForm(prev => ({
                    ...prev,
                    listing_kind: kind,
                    country: kind === 'international' && prev.country === 'Canada' ? '' : (kind === 'off_market' && !prev.country ? 'Canada' : prev.country)
                  }));
                }}
              >
                <option value="off_market">Au Québec / Canada (Confidentiel, sans Centris)</option>
                <option value="international">À l’étranger (International)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                2. Titre de la fiche *
              </label>
              <input
                required
                type="text"
                className="form-control"
                placeholder="ex. Auberge confidentielle ou Villa Las Terrenas"
                value={listingForm.title}
                onChange={e => setListingForm(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                3. Catégorie
              </label>
              <select
                className="form-control"
                value={listingForm.category}
                onChange={e => setListingForm(prev => ({ ...prev, category: e.target.value }))}
              >
                {LISTING_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                À vendre ou à louer ?
              </label>
              <select
                className="form-control"
                value={listingForm.transaction_type}
                onChange={e => setListingForm(prev => ({ ...prev, transaction_type: e.target.value }))}
              >
                <option value="Vente">À vendre</option>
                <option value="Location">À louer</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                4. Ville *
              </label>
              <input
                required
                type="text"
                className="form-control"
                placeholder="ex. Saint-Sauveur, Las Terrenas..."
                value={listingForm.city}
                onChange={e => setListingForm(prev => ({ ...prev, city: e.target.value }))}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                Prix demandé (vide = Sur demande)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                className="form-control"
                placeholder="ex. 2450000"
                value={listingForm.price}
                onChange={e => setListingForm(prev => ({ ...prev, price: e.target.value }))}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                Devise
              </label>
              <select
                className="form-control"
                value={listingForm.price_currency}
                onChange={e => setListingForm(prev => ({ ...prev, price_currency: e.target.value }))}
              >
                <option value="CAD">CAD $</option>
                <option value="USD">USD $</option>
                <option value="EUR">EUR €</option>
              </select>
            </div>

            {listingForm.listing_kind === 'international' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                  Pays *
                </label>
                <input
                  required
                  type="text"
                  className="form-control"
                  placeholder="ex. République Dominicaine, France..."
                  value={listingForm.country}
                  onChange={e => setListingForm(prev => ({ ...prev, country: e.target.value }))}
                />
              </div>
            )}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
              5. Description de la propriété
            </label>
            <textarea
              rows={4}
              className="form-control"
              placeholder="Décrivez les points forts, revenus, potentiel, conditions..."
              value={listingForm.description}
              onChange={e => setListingForm(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: 600, color: 'var(--gold-light)', marginBottom: '8px' }}>
              <ImageIcon size={16} /> 6. Choisir mes photos (compression automatique pour mobile)
            </label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="form-control"
              disabled={uploadingPhotos}
              onChange={e => handlePhotosSelect(e.target.files)}
            />
            {uploadingPhotos && (
              <div style={{ fontSize: '0.82rem', color: 'var(--gold-light)', marginTop: '8px' }}>
                Envoi des photos en cours...
              </div>
            )}
            {listingForm.photos.length > 0 && (
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '12px' }}>
                {listingForm.photos.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    style={{
                      position: 'relative',
                      width: '120px',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      border: idx === 0 ? '2px solid var(--gold)' : '1px solid var(--border-subtle)'
                    }}
                  >
                    <img src={url} alt={`Photo ${idx + 1}`} style={{ width: '100%', height: '82px', objectFit: 'cover', display: 'block' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px', background: 'rgba(9,9,11,0.9)', fontSize: '0.68rem' }}>
                      <button
                        type="button"
                        onClick={() => setMainListingPhoto(idx)}
                        style={{ background: 'none', border: 'none', color: idx === 0 ? 'var(--gold)' : 'var(--text-secondary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                      >
                        <Star size={11} /> {idx === 0 ? 'Principale' : 'Mettre 1re'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeListingPhoto(idx)}
                        style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
            <button
              type="button"
              onClick={() => setShowMoreListingOptions(prev => !prev)}
              className="btn-outline"
              style={{ padding: '7px 14px', fontSize: '0.82rem' }}
            >
              {showMoreListingOptions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {showMoreListingOptions
                ? 'Masquer les options avancées'
                : '+ Plus d’options (adresse cachée, version anglaise, détails techniques)'}
            </button>

            {showMoreListingOptions && (
              <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px', background: 'rgba(9,9,11,0.55)', borderRadius: '10px', border: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                      Publication
                    </label>
                    <select
                      className="form-control"
                      value={listingForm.status}
                      onChange={e => setListingForm(prev => ({ ...prev, status: e.target.value }))}
                    >
                      <option value="Actif sur le marché">Publier sur le site immédiatement</option>
                      <option value="Brouillon">Garder en brouillon (privé)</option>
                      <option value="Vendu">Vendu</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', cursor: 'pointer', color: '#fff' }}>
                      <input
                        type="checkbox"
                        checked={listingForm.hide_exact_address}
                        onChange={e => setListingForm(prev => ({ ...prev, hide_exact_address: e.target.checked }))}
                      />
                      <EyeOff size={14} color="var(--gold)" /> Cacher l’adresse exacte au public
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', cursor: 'pointer', color: '#fff' }}>
                      <input
                        type="checkbox"
                        checked={listingForm.require_nda}
                        onChange={e => setListingForm(prev => ({ ...prev, require_nda: e.target.checked }))}
                      />
                      <Lock size={14} color="var(--gold)" /> Demander une entente NDA
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', cursor: 'pointer', color: '#fff' }}>
                      <input
                        type="checkbox"
                        checked={listingForm.price_add_taxes}
                        onChange={e => setListingForm(prev => ({ ...prev, price_add_taxes: e.target.checked }))}
                      />
                      + TPS / TVQ
                    </label>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Pays (défaut Canada)"
                    value={listingForm.country}
                    onChange={e => setListingForm(prev => ({ ...prev, country: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Région / Province"
                    value={listingForm.region}
                    onChange={e => setListingForm(prev => ({ ...prev, region: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Adresse civique"
                    value={listingForm.address}
                    onChange={e => setListingForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Code postal"
                    value={listingForm.postal_code}
                    onChange={e => setListingForm(prev => ({ ...prev, postal_code: e.target.value }))}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Titre en anglais (optionnel)"
                    value={listingForm.title_en}
                    onChange={e => setListingForm(prev => ({ ...prev, title_en: e.target.value }))}
                  />
                  <textarea
                    rows={2}
                    className="form-control"
                    placeholder="Description en anglais (optionnel)"
                    value={listingForm.description_en}
                    onChange={e => setListingForm(prev => ({ ...prev, description_en: e.target.value }))}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '10px' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Superficie terrain"
                    value={listingForm.spec_lot}
                    onChange={e => setListingForm(prev => ({ ...prev, spec_lot: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Superficie bâtiment"
                    value={listingForm.spec_building}
                    onChange={e => setListingForm(prev => ({ ...prev, spec_building: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Zonage"
                    value={listingForm.spec_zoning}
                    onChange={e => setListingForm(prev => ({ ...prev, spec_zoning: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Année construction"
                    value={listingForm.spec_year}
                    onChange={e => setListingForm(prev => ({ ...prev, spec_year: e.target.value }))}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Nb d'unités"
                    value={listingForm.spec_units}
                    onChange={e => setListingForm(prev => ({ ...prev, spec_units: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '6px' }}>
            <button
              type="button"
              onClick={() => {
                setListingFormOpen(false);
                setShowMoreListingOptions(false);
                setListingForm(createEmptyListingForm());
              }}
              className="btn-outline"
            >
              Annuler
            </button>
            <button type="submit" disabled={savingListing || uploadingPhotos} className="btn-gold">
              {savingListing
                ? 'Enregistrement...'
                : listingForm.id
                ? 'Enregistrer les modifications'
                : listingForm.status === 'Actif sur le marché'
                ? 'Publier sur le site maintenant'
                : 'Enregistrer le brouillon'}
            </button>
          </div>
        </form>
      )}

      {/* FILTRES GALERIE PROPRIÉTÉS */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {[
          { id: 'private', label: `Privées & Internationales (${customDeals.length})` },
          { id: 'centris', label: `Mes fiches Centris (${centrisDeals.length})` },
          { id: 'all', label: `Toutes (${customDeals.length + centrisDeals.length})` }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewMode(tab.id)}
            className={viewMode === tab.id ? 'btn-gold' : 'btn-outline'}
            style={{ padding: '7px 14px', fontSize: '0.82rem' }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* CONCEPT 3 : GALERIE MAGAZINE 16:9 */}
      {dealsLoading ? (
        <p style={{ color: 'var(--text-secondary)' }}>Chargement des propriétés...</p>
      ) : visibleDeals.length === 0 ? (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '12px', padding: '28px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          {viewMode === 'centris'
            ? 'Aucune inscription Centris rattachée à votre nom pour le moment.'
            : <>Aucune propriété privée ou internationale enregistrée pour le moment. Cliquez sur <strong>« Ajouter une propriété privée »</strong> pour en publier une en 1 minute.</>}
        </div>
      ) : (
        <div className="portal-prop-grid">
          {visibleDeals.map(deal => {
            const isCustom = Boolean(deal.custom_portal_listing);
            const fallbackImg = '/gx/portal/tile-private-listing.jpg';
            const ribbonText = !isCustom
              ? `CENTRIS #${deal.mls_number}`
              : deal.is_international
              ? 'INTERNATIONAL'
              : 'PRIVÉ HORS-CENTRIS';

            return (
              <div key={deal.id || deal.mls_number} className="portal-prop-card">
                {/* Grande photo 16:9 avec badges et prix lisible */}
                <div className="portal-prop-media">
                  <img
                    src={deal.main_photo || fallbackImg}
                    alt={deal.title}
                    onError={e => { e.target.src = fallbackImg; }}
                  />
                  <div className="portal-prop-media-overlay" />

                  <div style={{ position: 'absolute', top: '12px', left: '12px', right: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', zIndex: 2 }}>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: !isCustom ? 'rgba(16, 185, 129, 0.22)' : 'rgba(212, 175, 95, 0.24)',
                        backdropFilter: 'blur(8px)',
                        border: !isCustom ? '1px solid rgba(52, 211, 153, 0.5)' : '1px solid rgba(212, 175, 95, 0.55)',
                        color: !isCustom ? '#a7f3d0' : 'var(--gold-light)'
                      }}
                    >
                      {ribbonText}
                    </span>

                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '4px 9px',
                        borderRadius: '999px',
                        background: 'rgba(9, 9, 11, 0.7)',
                        backdropFilter: 'blur(8px)',
                        border: '1px solid rgba(255,255,255,0.14)',
                        color: deal.status === 'Vendu' ? '#fca5a5' : '#e2e8f0'
                      }}
                    >
                      {deal.status || 'Actif'}
                    </span>
                  </div>

                  <div style={{ position: 'absolute', bottom: '12px', left: '14px', right: '14px', zIndex: 2 }}>
                    <div style={{ fontSize: '1.22rem', fontWeight: 700, color: 'var(--gold-light)', textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
                      {deal.price_raw || 'Prix sur demande'}
                    </div>
                    <h3
                      className="serif-title"
                      style={{
                        fontSize: '1.08rem',
                        fontWeight: 600,
                        color: '#ffffff',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        textShadow: '0 2px 10px rgba(0,0,0,0.9)'
                      }}
                    >
                      {deal.title}
                    </h3>
                    <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.82)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={12} color="var(--gold)" /> {deal.city}{deal.country && deal.country !== 'Canada' ? ` (${deal.country})` : ''}
                    </div>
                  </div>
                </div>

                {/* 2 actions principales claires */}
                <div style={{ padding: '14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => onOpenStudioForDeal && onOpenStudioForDeal(deal)}
                    className="btn-gold"
                    style={{ padding: '8px 10px', fontSize: '0.8rem', justifyContent: 'center' }}
                  >
                    <Sparkles size={13} /> Créer affiche
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenNdaModal && onOpenNdaModal(deal)}
                    className="btn-outline"
                    style={{ padding: '8px 10px', fontSize: '0.8rem', justifyContent: 'center' }}
                  >
                    <FileSignature size={13} /> Entente NDA
                  </button>
                </div>

                {/* Gestion rapide */}
                <div
                  style={{
                    padding: '10px 14px 14px',
                    borderTop: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '6px',
                    alignItems: 'center'
                  }}
                >
                  {onOpenDeal && deal.status !== 'Brouillon' && deal.status !== 'Archivé' && (
                    <button
                      type="button"
                      onClick={() => onOpenDeal(deal)}
                      className="btn-outline"
                      style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                    >
                      <Globe size={12} /> Voir fiche
                    </button>
                  )}

                  {isCustom && (
                    <>
                      <button
                        type="button"
                        onClick={() => startEditListing(deal)}
                        className="btn-outline"
                        style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                      >
                        <Edit3 size={12} /> Modifier
                      </button>

                      {deal.status !== 'Vendu' ? (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(deal, 'Vendu')}
                          className="btn-outline"
                          style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                        >
                          Vendu
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(deal, 'Actif sur le marché')}
                          className="btn-outline"
                          style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                        >
                          Actif
                        </button>
                      )}

                      {deal.status !== 'Archivé' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(deal, 'Archivé')}
                          className="btn-outline"
                          style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                        >
                          Archiver
                        </button>
                      )}

                      {confirmDeleteDealId === deal.id ? (
                        <div style={{ display: 'flex', gap: '4px', marginLeft: 'auto' }}>
                          <button
                            type="button"
                            onClick={() => handleDeleteListing(deal.id)}
                            className="btn-outline"
                            style={{ padding: '5px 9px', fontSize: '0.72rem', borderColor: '#ef4444', color: '#fca5a5' }}
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDealId(null)}
                            className="btn-outline"
                            style={{ padding: '5px 8px', fontSize: '0.72rem' }}
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDealId(deal.id)}
                          className="btn-outline"
                          title="Supprimer"
                          style={{ padding: '5px 9px', marginLeft: 'auto', borderColor: 'rgba(239, 68, 68, 0.35)', color: '#fca5a5' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'private' && centrisDeals.length > 0 && (
        <div style={{ marginTop: '24px', padding: '16px 20px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <strong style={{ color: '#fff', fontSize: '0.94rem' }}>
              + {centrisDeals.length} propriété(s) Centris déjà synchronisée(s)
            </strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Cliquez sur « Mes fiches Centris » ci-dessus pour préparer leurs affiches ou ententes NDA.
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setViewMode('centris')}
              className="btn-outline"
              style={{ padding: '7px 14px', fontSize: '0.82rem' }}
            >
              Voir mes fiches Centris
            </button>
            {onGoToHome && (
              <button
                type="button"
                onClick={onGoToHome}
                className="btn-outline"
                style={{ padding: '7px 14px', fontSize: '0.82rem' }}
              >
                Accueil
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
