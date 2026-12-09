import React, { useState, useEffect, useMemo } from 'react';
import {
  Lock,
  Sparkles,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  Database,
  Calculator,
  LogOut,
  Shield,
  Phone,
  Mail,
  FolderDown,
  FileText,
  Download,
  Upload,
  Plus,
  Trash2,
  Edit3,
  Globe,
  EyeOff,
  Building2,
  KeyRound,
  UserPlus,
  Image as ImageIcon,
  Star,
  AlertCircle,
  LayoutDashboard,
  Users,
  BookOpen,
  FileSignature,
  Search,
  Eye,
  X,
  HelpCircle,
  Home,
  Wrench,
  User,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { tr } from '../data/translations';
import {
  fetchCrmConnectionStatus,
  resyncPendingWebLeads,
  getStoredWebLeads,
  buildLeadMailtoUrl,
  exportStoredLeadsToCsv,
  dealBelongsToBroker
} from '../utils/prospectionBridge';
import {
  fetchPortalSession,
  loginPortalBroker,
  logoutPortalBroker,
  changePortalPassword,
  adminCreateBroker,
  adminResetBrokerPassword,
  adminToggleBroker,
  fetchKitDocs,
  uploadKitDoc,
  deleteKitDoc,
  trackKitDocDownload,
  fetchCustomListings,
  createCustomListing,
  updateCustomListing,
  deleteCustomListing,
  uploadPortalListingPhoto,
  readFileAsBase64,
  fetchPortalHub,
  createAnnouncement,
  toggleAnnouncementPin,
  deleteAnnouncement,
  createBuyerRequest,
  updateBuyerRequest,
  deleteBuyerRequest,
  fetchAcademyItems,
  saveAcademyItem,
  deleteAcademyItem
} from '../utils/portalApi';
import CockpitTab from './portal/CockpitTab';
import MarketingStudioTab from './portal/MarketingStudioTab';
import MatchmakingTab from './portal/MatchmakingTab';
import AcademyTab from './portal/AcademyTab';
import NdaGeneratorModal from './portal/NdaGeneratorModal';
import HelpGuideModal from './portal/HelpGuideModal';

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

function createEmptyListingForm() {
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

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n <= 0) return '';
  if (n < 1024) return `${n} o`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} Ko`;
  return `${(n / (1024 * 1024)).toFixed(1)} Mo`;
}

export default function TeamZoneView({
  lang = 'FR',
  allDeals = [],
  webLeads = [],
  onLeadsUpdated,
  activeDealsCount = 0,
  onCustomListingsChanged,
  onOpenDeal,
  onNavigate
}) {
  // État session portail cloud
  const [authLoading, setAuthLoading] = useState(true);
  const [broker, setBroker] = useState(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Navigation interne du portail (5 onglets épurés)
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'docs' | 'properties' | 'tools' | 'profile'
  const [toolsSubTab, setToolsSubTab] = useState('studio'); // 'studio' | 'matchmaking' | 'academy'
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showMoreListingOptions, setShowMoreListingOptions] = useState(false);
  const [bannerMsg, setBannerMsg] = useState(null); // { type: 'success' | 'error', text: string }

  // Hub (Babillard + Bourse Acheteurs), Académie, Studio & NDA
  const [announcements, setAnnouncements] = useState([]);
  const [buyerRequests, setBuyerRequests] = useState([]);
  const [academyItems, setAcademyItems] = useState([]);
  const [studioPreselectedDeal, setStudioPreselectedDeal] = useState(null);
  const [ndaModalTarget, setNdaModalTarget] = useState(null); // null | { deal }

  // Kit de base Himalaya
  const [kitDocs, setKitDocs] = useState([]);
  const [kitLoading, setKitLoading] = useState(false);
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

  // Mandats Hors-Centris & Internationaux
  const [customDeals, setCustomDeals] = useState([]);
  const [dealsLoading, setDealsLoading] = useState(false);
  const [listingFormOpen, setListingFormOpen] = useState(false);
  const [listingForm, setListingForm] = useState(() => createEmptyListingForm());
  const [savingListing, setSavingListing] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [confirmDeleteDealId, setConfirmDeleteDealId] = useState(null);

  // Prospects & CRM
  const [crmStatus, setCrmStatus] = useState({ online: false, loading: false, metrics: null });
  const [syncing, setSyncing] = useState(false);
  const [leadFilter, setLeadFilter] = useState('all');

  // Mon compte & Administration courtiers
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [teamBrokers, setTeamBrokers] = useState([]);
  const [newBrokerName, setNewBrokerName] = useState('');
  const [newBrokerEmail, setNewBrokerEmail] = useState('');
  const [newBrokerPhone, setNewBrokerPhone] = useState('');
  const [newBrokerRole, setNewBrokerRole] = useState('broker');
  const [newBrokerTempPwd, setNewBrokerTempPwd] = useState('');
  const [creatingBroker, setCreatingBroker] = useState(false);
  const [resetPwdDrafts, setResetPwdDrafts] = useState({});

  const notify = (text, type = 'success') => {
    setBannerMsg({ type, text });
  };

  const loadAuthenticatedData = async (activeBroker) => {
    if (!activeBroker) return;
    setKitLoading(true);
    setDealsLoading(true);
    try {
      const [kitRes, dealsRes, hubRes, academyRes] = await Promise.all([
        fetchKitDocs(),
        fetchCustomListings({ mine: true }),
        fetchPortalHub().catch(() => ({ announcements: [], buyerRequests: [] })),
        fetchAcademyItems().catch(() => ({ items: [] }))
      ]);
      setKitDocs(kitRes.docs || []);
      setCustomDeals(dealsRes.deals || []);
      setAnnouncements(hubRes.announcements || []);
      setBuyerRequests(hubRes.buyerRequests || []);
      setAcademyItems(academyRes.items || []);
      if (activeBroker.role === 'admin') {
        const teamRes = await fetchPortalSession({ listBrokers: true }).catch(() => null);
        if (teamRes?.brokers) setTeamBrokers(teamRes.brokers);
      }
    } catch (err) {
      notify(err.message || 'Erreur lors du chargement du portail.', 'error');
    } finally {
      setKitLoading(false);
      setDealsLoading(false);
    }
  };

  useEffect(() => {
    fetchPortalSession()
      .then(res => {
        if (res.authenticated && res.broker) {
          setBroker(res.broker);
          loadAuthenticatedData(res.broker);
        }
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));

    fetchCrmConnectionStatus()
      .then(st => setCrmStatus({ ...st, loading: false }))
      .catch(() => {});
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await loginPortalBroker(identifier, password);
      setBroker(res.broker);
      setPassword('');
      setBannerMsg(null);
      await loadAuthenticatedData(res.broker);
    } catch (err) {
      setAuthError(err.message || 'Identifiants invalides.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutPortalBroker().catch(() => {});
    setBroker(null);
    setKitDocs([]);
    setCustomDeals([]);
    setAnnouncements([]);
    setBuyerRequests([]);
    setAcademyItems([]);
    setTeamBrokers([]);
    setBannerMsg(null);
  };

  // --- Kit Himalaya ---
  const filteredKitDocs = useMemo(() => {
    const q = kitSearch.trim().toLowerCase();
    const activeGroup = SIMPLE_KIT_GROUPS.find(g => g.id === kitCatFilter);
    return kitDocs.filter(d => {
      if (activeGroup && activeGroup.cats && !activeGroup.cats.includes(d.category)) return false;
      if (!q) return true;
      return `${d.title} ${d.description || ''} ${d.category} ${d.file_name || ''}`.toLowerCase().includes(q);
    });
  }, [kitDocs, kitCatFilter, kitSearch]);

  const myCentrisDeals = useMemo(() => {
    return allDeals.filter(d => !d.custom_portal_listing && dealBelongsToBroker(d, broker?.name));
  }, [allDeals, broker?.name]);

  const handleKitDownload = (doc) => {
    if (!doc?.id) return;
    trackKitDocDownload(doc.id)
      .then(res => {
        if (res?.download_count != null) {
          setKitDocs(prev => prev.map(d => (d.id === doc.id ? { ...d, download_count: res.download_count } : d)));
        }
      })
      .catch(() => {});
  };

  // --- Hub (Babillard + Bourse Acheteurs) & Académie ---
  const handleCreateAnnouncement = async (payload) => {
    const res = await createAnnouncement(payload);
    setAnnouncements(prev => {
      const next = [res.announcement, ...prev];
      next.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
      return next;
    });
    notify('Annonce publiée sur le babillard de la Direction.');
  };

  const handleTogglePinAnnouncement = async (id, pinned) => {
    const res = await toggleAnnouncementPin(id, pinned);
    setAnnouncements(prev => {
      const next = prev.map(a => (a.id === id ? res.announcement : a));
      next.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
      return next;
    });
  };

  const handleDeleteAnnouncement = async (id) => {
    await deleteAnnouncement(id);
    setAnnouncements(prev => prev.filter(a => a.id !== id));
    notify('Annonce supprimée.');
  };

  const handleCreateBuyerRequest = async (payload) => {
    const res = await createBuyerRequest(payload);
    setBuyerRequests(prev => [res.buyerRequest, ...prev]);
    notify('Recherche acheteur publiée sur la bourse interne.');
  };

  const handleUpdateBuyerRequest = async (payload) => {
    const res = await updateBuyerRequest(payload);
    setBuyerRequests(prev => prev.map(r => (r.id === res.buyerRequest.id ? res.buyerRequest : r)));
    notify('Recherche acheteur mise à jour.');
  };

  const handleDeleteBuyerRequest = async (id) => {
    await deleteBuyerRequest(id);
    setBuyerRequests(prev => prev.filter(r => r.id !== id));
    notify('Recherche acheteur supprimée.');
  };

  const handleSaveAcademyItem = async (payload) => {
    const res = await saveAcademyItem(payload);
    setAcademyItems(prev => {
      const exists = prev.some(i => i.id === res.item.id);
      return exists ? prev.map(i => (i.id === res.item.id ? res.item : i)) : [...prev, res.item];
    });
    notify('Contenu enregistré dans l’Académie Himalaya.');
  };

  const handleDeleteAcademyItem = async (id) => {
    await deleteAcademyItem(id);
    setAcademyItems(prev => prev.filter(i => i.id !== id));
    notify('Élément supprimé de l’Académie.');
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
        const encoded = await readFileAsBase64(kitFile);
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
      setKitDocs(prev => [res.doc, ...prev]);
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
      setKitDocs(prev => prev.filter(d => d.id !== id));
      setConfirmDeleteKitId(null);
      notify('Document retiré du Kit.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  // --- Mandats Hors-Centris & Internationaux ---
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
    setActiveTab('properties');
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

      const res = listingForm.id
        ? await updateCustomListing(payload)
        : await createCustomListing(payload);

      if (listingForm.id) {
        setCustomDeals(prev => prev.map(d => (d.id === res.deal.id ? res.deal : d)));
        notify('Mandat mis à jour.');
      } else {
        setCustomDeals(prev => [res.deal, ...prev]);
        notify(
          res.deal.status === 'Actif sur le marché'
            ? 'Mandat publié immédiatement sur le site Himalaya !'
            : 'Brouillon enregistré.'
        );
      }

      setListingForm(createEmptyListingForm());
      setListingFormOpen(false);
      if (onCustomListingsChanged) onCustomListingsChanged();
    } catch (err) {
      notify(err.message || 'Erreur lors de l’enregistrement du mandat.', 'error');
    } finally {
      setSavingListing(false);
    }
  };

  const handleQuickStatus = async (deal, nextStatus) => {
    try {
      const res = await updateCustomListing({ id: deal.id, status: nextStatus, statusOnly: true });
      setCustomDeals(prev => prev.map(d => (d.id === res.deal.id ? res.deal : d)));
      if (onCustomListingsChanged) onCustomListingsChanged();
      notify(`Statut mis à jour : ${nextStatus}`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteListing = async (id) => {
    try {
      await deleteCustomListing(id);
      setCustomDeals(prev => prev.filter(d => d.id !== id));
      setConfirmDeleteDealId(null);
      if (onCustomListingsChanged) onCustomListingsChanged();
      notify('Mandat supprimé.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  // --- Compte & Admin ---
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPwd !== confirmPwd) {
      notify('Les deux nouveaux mots de passe ne correspondent pas.', 'error');
      return;
    }
    setPwdSaving(true);
    try {
      const res = await changePortalPassword(curPwd, newPwd);
      setBroker(res.broker);
      setCurPwd('');
      setNewPwd('');
      setConfirmPwd('');
      notify('Mot de passe mis à jour avec succès.');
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
    const tempPassword = (resetPwdDrafts[brokerId] || '').trim() || 'Himalaya2026!';
    try {
      const res = await adminResetBrokerPassword(brokerId, tempPassword);
      setTeamBrokers(prev => prev.map(b => (b.id === brokerId ? res.updated : b)));
      notify(`Mot de passe réinitialisé pour ${res.updated.name} (${tempPassword}).`);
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

  // --- CRM & Leads ---
  const handleResync = async () => {
    setSyncing(true);
    const { leads, newlySynced } = await resyncPendingWebLeads();
    if (onLeadsUpdated) onLeadsUpdated(leads);
    setSyncing(false);
    notify(
      newlySynced > 0
        ? `${newlySynced} prospect(s) synchronisé(s) avec Himalaya Prospection.`
        : 'Tous les prospects locaux sont déjà synchronisés.'
    );
  };

  const filteredLeads = useMemo(() => {
    const list = Array.isArray(webLeads) ? webLeads : getStoredWebLeads();
    if (leadFilter === 'all') return list;
    return list.filter(l => l.type === leadFilter);
  }, [webLeads, leadFilter]);

  const crmUrl =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
      ? 'http://localhost:5176'
      : 'https://himalaya-prospection.vercel.app';

  if (authLoading) {
    return (
      <main style={{ flex: 1, padding: '80px 0' }}>
        <div className="container" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          Vérification de votre session courtier Himalaya...
        </div>
      </main>
    );
  }

  // ÉCRAN DE CONNEXION COURTIER
  if (!broker) {
    return (
      <main style={{ flex: 1, padding: '56px 0 90px' }}>
        <div className="container" style={{ maxWidth: '540px' }}>
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-gold)',
              borderRadius: '14px',
              padding: '36px 32px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)'
            }}
          >
            <div className="badge-gold" style={{ marginBottom: '12px' }}>
              <Lock size={12} /> {tr(lang, 'ESPACE COURTIER HIMALAYA', 'HIMALAYA BROKER PORTAL', 'PORTAL DE CORREDORES', '喜马拉雅经纪人门户')}
            </div>

            <h1 className="serif-title" style={{ fontSize: '2.1rem', fontWeight: 600, marginBottom: '10px' }}>
              {tr(lang, 'Bienvenue dans votre Espace Courtier', 'Broker & Team Sign In', 'Inicio de sesión de corredores', '经纪人登录')}
            </h1>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', lineHeight: 1.6, marginBottom: '22px' }}>
              Retrouvez au même endroit vos <strong style={{ color: 'var(--gold-light)' }}>contrats, pancartes et logos</strong>, ajoutez vos <strong style={{ color: 'var(--gold-light)' }}>propriétés privées ou à l’étranger</strong>, et créez vos affiches en quelques clics.
            </p>

            {authError && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.45)',
                  color: '#fca5a5',
                  fontSize: '0.84rem',
                  marginBottom: '16px'
                }}
              >
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Courriel professionnel ou identifiant
                </label>
                <input
                  required
                  type="text"
                  className="form-control"
                  placeholder="ex. r.rheaume@himalayacorp.com ou evan"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Mot de passe
                </label>
                <input
                  required
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" disabled={loggingIn} className="btn-gold" style={{ width: '100%', marginTop: '4px' }}>
                <Shield size={15} />
                {loggingIn ? 'Connexion en cours...' : 'Se connecter à l’Espace Courtier'}
              </button>
            </form>

            <div style={{ marginTop: '22px', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Accès réservé aux courtiers accrédités Immobilier Himalaya Real Estate Corp. En cas d’oubli de mot de passe, contactez la direction.
            </div>
          </div>
        </div>
      </main>
    );
  }

  const isAdmin = broker.role === 'admin';

  return (
    <main style={{ flex: 1, padding: '40px 0 80px' }}>
      <div className="container">
        {/* EN-TÊTE ÉPURÉ PORTAIL COURTIER */}
        <div
          style={{
            borderTop: '1px solid var(--gold)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '22px 0',
            marginBottom: '24px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <img
                src={broker.photo || '/gx/00/defaut_courtier.jpg'}
                alt={broker.name}
                onError={e => { e.target.src = '/gx/00/defaut_courtier.jpg'; }}
                style={{
                  width: '54px',
                  height: '64px',
                  borderRadius: '8px',
                  objectFit: 'cover',
                  objectPosition: 'top center',
                  border: '1px solid var(--border-gold)'
                }}
              />
              <div>
                <div style={{ fontSize: '0.74rem', color: 'var(--gold)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '3px' }}>
                  {isAdmin ? 'Direction Himalaya' : 'Courtier Himalaya'}
                </div>
                <h1 className="serif-title" style={{ fontSize: '2rem', fontWeight: 600, lineHeight: 1.15 }}>
                  Bonjour, <span className="gold-gradient-text">{broker.name}</span>
                </h1>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="btn-outline"
                style={{ padding: '9px 14px', fontSize: '0.84rem', borderColor: 'var(--border-gold)', color: 'var(--gold-light)' }}
              >
                <HelpCircle size={15} color="var(--gold)" /> Besoin d’aide ?
              </button>
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('outils', { toolTab: 'mortgage' })}
                className="btn-outline"
                style={{ padding: '9px 14px', fontSize: '0.84rem' }}
              >
                <Calculator size={15} color="var(--gold)" /> Calculateurs
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-outline"
                style={{ padding: '9px 14px', fontSize: '0.84rem', borderColor: 'rgba(239, 68, 68, 0.4)', color: '#fca5a5' }}
              >
                <LogOut size={15} /> Déconnexion
              </button>
            </div>
          </div>
        </div>

        {/* Rappel changement mot de passe temporaire */}
        {broker.must_change_password && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '14px',
              flexWrap: 'wrap',
              padding: '12px 16px',
              borderRadius: '10px',
              background: 'rgba(200, 164, 93, 0.12)',
              border: '1px solid var(--border-gold)',
              marginBottom: '20px',
              fontSize: '0.88rem',
              color: 'var(--gold-light)'
            }}
          >
            <span>
              <strong>Sécurité :</strong> vous utilisez encore le mot de passe de départ. Pensez à le changer pour le vôtre.
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="btn-gold"
              style={{ padding: '7px 14px', fontSize: '0.82rem' }}
            >
              <KeyRound size={14} /> Changer mon mot de passe
            </button>
          </div>
        )}

        {/* Message d'état global */}
        {bannerMsg && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              padding: '11px 16px',
              borderRadius: '8px',
              marginBottom: '20px',
              fontSize: '0.85rem',
              background: bannerMsg.type === 'error' ? 'rgba(239, 68, 68, 0.14)' : 'rgba(16, 185, 129, 0.12)',
              border: bannerMsg.type === 'error' ? '1px solid rgba(239, 68, 68, 0.45)' : '1px solid rgba(52, 211, 153, 0.45)',
              color: bannerMsg.type === 'error' ? '#fca5a5' : '#6ee7b7'
            }}
          >
            <span>{bannerMsg.text}</span>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700 }}
            >
              ×
            </button>
          </div>
        )}

        {/* 5 ONGLETS SIMPLES ET LISIBLES */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '28px' }}>
          {[
            { id: 'home', icon: Home, label: 'Accueil' },
            { id: 'docs', icon: FolderDown, label: 'Documents & Modèles' },
            { id: 'properties', icon: Building2, label: 'Mes propriétés' },
            { id: 'tools', icon: Wrench, label: 'Outils & Entraide' },
            { id: 'profile', icon: User, label: 'Mon profil' }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={active ? 'btn-gold' : 'btn-outline'}
                style={{ padding: '10px 18px', fontSize: '0.9rem' }}
              >
                <Icon size={16} /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* ============================================================
            ONGLET 1 : ACCUEIL GUIDÉ
        ============================================================ */}
        {activeTab === 'home' && (
          <CockpitTab
            broker={broker}
            allDeals={allDeals}
            announcements={announcements}
            onCreateAnnouncement={handleCreateAnnouncement}
            onTogglePinAnnouncement={handleTogglePinAnnouncement}
            onDeleteAnnouncement={handleDeleteAnnouncement}
            onOpenNdaModal={(d) => setNdaModalTarget({ deal: d })}
            onOpenStudioForDeal={(d) => {
              setStudioPreselectedDeal(d);
              setToolsSubTab('studio');
              setActiveTab('tools');
            }}
            onStartNewPrivateListing={() => {
              setListingForm(createEmptyListingForm());
              setShowMoreListingOptions(false);
              setListingFormOpen(true);
              setActiveTab('properties');
            }}
            onOpenToolsSubTab={(sub) => {
              setToolsSubTab(sub);
              setActiveTab('tools');
            }}
            onGoToTab={setActiveTab}
            notify={notify}
          />
        )}

        {/* ============================================================
            ONGLET 2 : DOCUMENTS & MODÈLES
        ============================================================ */}
        {activeTab === 'docs' && (
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
              <div>
                <h2 className="serif-title" style={{ fontSize: '1.8rem', fontWeight: 600 }}>
                  Documents &amp; Modèles Himalaya
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Cliquez sur « Aperçu » pour voir un document ou sur « Télécharger » pour l’enregistrer.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setNdaModalTarget({ deal: null })}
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
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.svg,.doc,.docx,.xlsx,.xlsm,.html,.zip"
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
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
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '18px' }}>
                {filteredKitDocs.map(doc => (
                  <div
                    key={doc.id}
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '10px',
                      padding: '18px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '12px'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <span className="badge-gold">{doc.category}</span>
                        {isAdmin && Number(doc.download_count) > 0 && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {doc.download_count} téléchargement(s)
                          </span>
                        )}
                      </div>
                      <h3 style={{ fontSize: '1.02rem', fontWeight: 600, color: '#fff', marginBottom: '6px', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                        <FileText size={17} color="var(--gold)" style={{ flexShrink: 0, marginTop: '3px' }} />
                        <span>{doc.title}</span>
                      </h3>
                      {doc.description && (
                        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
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
                ))}
              </div>
            )}
          </section>
        )}

        {/* ============================================================
            ONGLET 3 : MES PROPRIÉTÉS (PRIVÉES & CENTRIS)
        ============================================================ */}
        {activeTab === 'properties' && (
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
              <div>
                <h2 className="serif-title" style={{ fontSize: '1.8rem', fontWeight: 600 }}>
                  Mes propriétés privées &amp; à l’étranger
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Ajoutez ici un client qui ne veut pas aller sur Centris ou un bien à l’étranger. Vos fiches Centris s’affichent déjà automatiquement sur le site.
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

                {/* NIVEAU 1 : L'ESSENTIEL EN 6 BLOCS CLAIRS */}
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

                {/* Photos */}
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: 600, color: 'var(--gold-light)', marginBottom: '8px' }}>
                    <ImageIcon size={16} /> 6. Choisir mes photos (vous pouvez en sélectionner plusieurs à la fois)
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

                {/* NIVEAU 2 REPLIABLE : PLUS D'OPTIONS */}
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

            {/* LISTE DES MANDATS HORS-CENTRIS / INTERNATIONAUX */}
            {dealsLoading ? (
              <p style={{ color: 'var(--text-secondary)' }}>Chargement des mandats...</p>
            ) : customDeals.length === 0 ? (
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '10px', padding: '28px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Aucun mandat hors-Centris ou international enregistré pour le moment. Cliquez sur <strong>« Nouveau mandat Hors-Centris / Intl »</strong> pour en publier un en 1 minute.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {customDeals.map(deal => (
                  <div
                    key={deal.id}
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '10px',
                      padding: '16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '16px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: '260px', flex: 1 }}>
                      <img
                        src={deal.main_photo || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&q=70'}
                        alt={deal.title}
                        style={{ width: '92px', height: '68px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                          <span className="badge-gold">
                            {deal.is_international ? 'INTERNATIONAL' : 'HORS-CENTRIS'}
                          </span>
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: deal.status === 'Actif sur le marché' ? 'rgba(16,185,129,0.16)' : 'rgba(255,255,255,0.08)',
                            color: deal.status === 'Actif sur le marché' ? '#6ee7b7' : 'var(--text-secondary)'
                          }}>
                            {deal.status}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {deal.mls_number}
                          </span>
                        </div>

                        <div className="serif-title" style={{ fontSize: '1.15rem', fontWeight: 600, color: '#fff' }}>
                          {deal.title}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {deal.city} ({deal.country}) • <strong style={{ color: 'var(--gold-light)' }}>{deal.price_raw}</strong> • {deal.assigned_broker}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                      {onOpenDeal && deal.status !== 'Brouillon' && deal.status !== 'Archivé' && (
                        <button
                          type="button"
                          onClick={() => onOpenDeal(deal)}
                          className="btn-outline"
                          style={{ padding: '6px 11px', fontSize: '0.76rem' }}
                        >
                          <Globe size={13} /> Voir fiche
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditListing(deal)}
                        className="btn-outline"
                        style={{ padding: '6px 11px', fontSize: '0.76rem' }}
                      >
                        <Edit3 size={13} /> Modifier
                      </button>
                      {deal.status !== 'Vendu' ? (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(deal, 'Vendu')}
                          className="btn-outline"
                          style={{ padding: '6px 11px', fontSize: '0.76rem' }}
                        >
                          Marquer Vendu
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(deal, 'Actif sur le marché')}
                          className="btn-outline"
                          style={{ padding: '6px 11px', fontSize: '0.76rem' }}
                        >
                          Remettre Actif
                        </button>
                      )}
                      {deal.status !== 'Archivé' && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(deal, 'Archivé')}
                          className="btn-outline"
                          style={{ padding: '6px 11px', fontSize: '0.76rem' }}
                        >
                          Archiver
                        </button>
                      )}

                      {confirmDeleteDealId === deal.id ? (
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            onClick={() => handleDeleteListing(deal.id)}
                            className="btn-outline"
                            style={{ padding: '6px 10px', fontSize: '0.74rem', borderColor: '#ef4444', color: '#fca5a5' }}
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDealId(null)}
                            className="btn-outline"
                            style={{ padding: '6px 8px', fontSize: '0.74rem' }}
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
                          style={{ padding: '6px 10px', borderColor: 'rgba(239, 68, 68, 0.35)', color: '#fca5a5' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Rappel des propriétés Centris synchronisées automatiquement */}
            {myCentrisDeals.length > 0 && (
              <div style={{ marginTop: '28px', padding: '18px 20px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <strong style={{ color: '#fff', fontSize: '0.96rem' }}>
                    + {myCentrisDeals.length} propriété(s) Centris déjà affichée(s) automatiquement
                  </strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Vos inscriptions Centris se mettent à jour toutes seules. Retrouvez-les dans l’onglet Accueil pour créer une affiche ou une entente NDA.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className="btn-outline"
                  style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                >
                  Voir à l’Accueil
                </button>
              </div>
            )}
          </section>
        )}

        {/* ============================================================
            ONGLET 4 : OUTILS & ENTRAIDE (3 BOUTONS SIMPLES)
        ============================================================ */}
        {activeTab === 'tools' && (
          <section>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '26px', paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
              {[
                { id: 'studio', label: 'Affiches, Signature & Code QR' },
                { id: 'matchmaking', label: `Entraide Équipe (${buyerRequests.filter(r => r.status === 'Actif').length} acheteurs)` },
                { id: 'academy', label: 'Guides & Messages types' }
              ].map(st => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setToolsSubTab(st.id)}
                  className={toolsSubTab === st.id ? 'btn-gold' : 'btn-outline'}
                  style={{ padding: '9px 16px', fontSize: '0.88rem' }}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {toolsSubTab === 'studio' && (
              <MarketingStudioTab
                broker={broker}
                allDeals={allDeals}
                preselectedDeal={studioPreselectedDeal}
                notify={notify}
              />
            )}

            {toolsSubTab === 'matchmaking' && (
              <MatchmakingTab
                broker={broker}
                buyerRequests={buyerRequests}
                onCreateRequest={handleCreateBuyerRequest}
                onUpdateRequest={handleUpdateBuyerRequest}
                onDeleteRequest={handleDeleteBuyerRequest}
                notify={notify}
              />
            )}

            {toolsSubTab === 'academy' && (
              <AcademyTab
                broker={broker}
                academyItems={academyItems}
                onSaveAcademyItem={handleSaveAcademyItem}
                onDeleteAcademyItem={handleDeleteAcademyItem}
                notify={notify}
              />
            )}
          </section>
        )}

        {/* ============================================================
            ONGLET 5 : MON PROFIL (MOT DE PASSE, DEMANDES WEB & ADMIN)
        ============================================================ */}
        {activeTab === 'profile' && (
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
                <input
                  required
                  type="password"
                  className="form-control"
                  placeholder="Mot de passe actuel"
                  value={curPwd}
                  onChange={e => setCurPwd(e.target.value)}
                />
                <input
                  required
                  minLength={8}
                  type="password"
                  className="form-control"
                  placeholder="Nouveau mot de passe (min 8 caractères)"
                  value={newPwd}
                  onChange={e => setNewPwd(e.target.value)}
                />
                <input
                  required
                  minLength={8}
                  type="password"
                  className="form-control"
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

            {/* Administration des courtiers (Direction uniquement) */}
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
                    placeholder="Mot de passe temp (défaut Himalaya2026!)"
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
        )}
      </div>

      {/* MODALE APERÇU INTÉGRÉ DOCUMENT KIT */}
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

            {(previewKitDoc.mime_type === 'application/pdf' || previewKitDoc.mime_type === 'text/html') && (
              <iframe
                src={previewKitDoc.file_url}
                title={previewKitDoc.title}
                style={{ width: '100%', height: '68vh', border: '1px solid var(--border-subtle)', borderRadius: '8px', background: '#fff' }}
              />
            )}
          </div>
        </div>
      )}

      {/* MODALE GÉNÉRATEUR NDA PDF PRÉ-REMPLI */}
      {ndaModalTarget && (
        <NdaGeneratorModal
          deal={ndaModalTarget.deal}
          allDeals={allDeals}
          broker={broker}
          onClose={() => setNdaModalTarget(null)}
        />
      )}

      {/* MODALE BESOIN D'AIDE */}
      {showHelpModal && (
        <HelpGuideModal onClose={() => setShowHelpModal(false)} />
      )}
    </main>
  );
}
