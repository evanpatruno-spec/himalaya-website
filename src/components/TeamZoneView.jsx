import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import {
  Calculator,
  LogOut,
  FolderDown,
  Building2,
  KeyRound,
  HelpCircle,
  Home,
  Wrench,
  User,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  getStoredWebLeads,
  dealBelongsToBroker
} from '../utils/prospectionBridge';
import {
  fetchPortalSession,
  loginPortalBroker,
  logoutPortalBroker,
  fetchKitDocs,
  fetchCustomListings,
  fetchPortalHub,
  createAnnouncement,
  toggleAnnouncementPin,
  deleteAnnouncement,
  createBuyerRequest,
  updateBuyerRequest,
  deleteBuyerRequest,
  fetchAcademyItems,
  saveAcademyItem,
  deleteAcademyItem,
  fetchPortalLeads,
  updatePortalLead,
  deletePortalLead
} from '../utils/portalApi';
import BrokerLoginView from './portal/BrokerLoginView';
import CockpitTab from './portal/CockpitTab';
import NdaGeneratorModal from './portal/NdaGeneratorModal';
import HelpGuideModal from './portal/HelpGuideModal';

const KitDocsTab = lazy(() => import('./portal/KitDocsTab'));
const PrivateListingsTab = lazy(() => import('./portal/PrivateListingsTab'));
const MarketingStudioTab = lazy(() => import('./portal/MarketingStudioTab'));
const MatchmakingTab = lazy(() => import('./portal/MatchmakingTab'));
const AcademyTab = lazy(() => import('./portal/AcademyTab'));
const ProfileAdminTab = lazy(() => import('./portal/ProfileAdminTab'));

const TAB_TO_HASH = {
  home: 'accueil',
  docs: 'documents',
  properties: 'proprietes',
  tools: 'outils',
  profile: 'profil'
};

const HASH_TO_TAB = {
  accueil: 'home',
  documents: 'docs',
  proprietes: 'properties',
  outils: 'tools',
  profil: 'profile'
};

const STORAGE_TAB_KEY = 'himalaya_portal_active_tab';

function resolveInitialTab() {
  if (typeof window === 'undefined') return 'home';
  const rawHash = String(window.location.hash || '').replace(/^#/, '').toLowerCase();
  if (HASH_TO_TAB[rawHash]) return HASH_TO_TAB[rawHash];
  try {
    const saved = localStorage.getItem(STORAGE_TAB_KEY);
    if (saved && TAB_TO_HASH[saved]) return saved;
  } catch {
    // ignore
  }
  return 'home';
}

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

function TabLoaderFallback() {
  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '12px',
        padding: '36px 24px',
        textAlign: 'center',
        color: 'var(--text-secondary)',
        fontSize: '0.9rem'
      }}
    >
      Chargement du module...
    </div>
  );
}

export default function TeamZoneView({
  lang = 'FR',
  allDeals = [],
  webLeads = [],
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

  // Navigation interne du portail (5 onglets avec persistance #hash + localStorage)
  const [activeTab, setActiveTabState] = useState(resolveInitialTab);
  const [toolsSubTab, setToolsSubTab] = useState('studio');
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showMoreListingOptions, setShowMoreListingOptions] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Données chargées
  const [announcements, setAnnouncements] = useState([]);
  const [buyerRequests, setBuyerRequests] = useState([]);
  const [academyItems, setAcademyItems] = useState([]);
  const [studioPreselectedDeal, setStudioPreselectedDeal] = useState(null);
  const [ndaModalTarget, setNdaModalTarget] = useState(null);
  const [kitDocs, setKitDocs] = useState([]);
  const [kitLoading, setKitLoading] = useState(false);
  const [customDeals, setCustomDeals] = useState([]);
  const [dealsLoading, setDealsLoading] = useState(false);
  const [listingFormOpen, setListingFormOpen] = useState(false);
  const [listingForm, setListingForm] = useState(() => createEmptyListingForm());
  const [teamBrokers, setTeamBrokers] = useState([]);
  const [cloudLeads, setCloudLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);

  const setActiveTab = (nextTab, { syncHash = true } = {}) => {
    if (!TAB_TO_HASH[nextTab]) return;
    setActiveTabState(nextTab);
    try {
      localStorage.setItem(STORAGE_TAB_KEY, nextTab);
    } catch {
      // ignore
    }
    if (syncHash && typeof window !== 'undefined') {
      const targetHash = `#${TAB_TO_HASH[nextTab]}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
    }
  };

  useEffect(() => {
    const handleHashChange = () => {
      const raw = String(window.location.hash || '').replace(/^#/, '').toLowerCase();
      if (HASH_TO_TAB[raw]) {
        setActiveTabState(HASH_TO_TAB[raw]);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const notify = (text, type = 'success') => {
    setToastMsg({ id: Date.now(), type, text });
  };

  useEffect(() => {
    if (!toastMsg) return undefined;
    const timer = setTimeout(() => setToastMsg(null), 4500);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  const loadAuthenticatedData = async (activeBroker) => {
    if (!activeBroker) return;
    setKitLoading(true);
    setDealsLoading(true);
    setLeadsLoading(true);
    try {
      const [kitRes, dealsRes, hubRes, academyRes, leadsRes] = await Promise.all([
        fetchKitDocs(),
        fetchCustomListings({ mine: true }),
        fetchPortalHub().catch(() => ({ announcements: [], buyerRequests: [] })),
        fetchAcademyItems().catch(() => ({ items: [] })),
        fetchPortalLeads().catch(() => ({ leads: [] }))
      ]);
      setKitDocs(kitRes.docs || []);
      setCustomDeals(dealsRes.deals || []);
      setAnnouncements(hubRes.announcements || []);
      setBuyerRequests(hubRes.buyerRequests || []);
      setAcademyItems(academyRes.items || []);
      setCloudLeads(Array.isArray(leadsRes.leads) ? leadsRes.leads : []);
      if (activeBroker.role === 'admin') {
        const teamRes = await fetchPortalSession({ listBrokers: true }).catch(() => null);
        if (teamRes?.brokers) setTeamBrokers(teamRes.brokers);
      }
    } catch (err) {
      notify(err.message || 'Erreur lors du chargement du portail.', 'error');
    } finally {
      setKitLoading(false);
      setDealsLoading(false);
      setLeadsLoading(false);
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
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await loginPortalBroker(identifier, password);
      setBroker(res.broker);
      setPassword('');
      setToastMsg(null);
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
    setCloudLeads([]);
    setToastMsg(null);
  };

  const myCentrisDeals = useMemo(() => {
    return allDeals.filter(d => !d.custom_portal_listing && dealBelongsToBroker(d, broker?.name));
  }, [allDeals, broker?.name]);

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
    notify('Contenu enregistré dans les guides pratiques.');
  };

  const handleDeleteAcademyItem = async (id) => {
    await deleteAcademyItem(id);
    setAcademyItems(prev => prev.filter(i => i.id !== id));
    notify('Élément supprimé.');
  };

  const handleUpdateLeadStatus = async (leadId, nextStatus) => {
    const res = await updatePortalLead({ id: leadId, status: nextStatus });
    setCloudLeads(prev => prev.map(l => (l.id === res.lead.id ? res.lead : l)));
    notify(`Statut du prospect mis à jour : ${nextStatus}`);
  };

  const handleDeleteCloudLead = async (leadId) => {
    await deletePortalLead(leadId);
    setCloudLeads(prev => prev.filter(l => l.id !== leadId));
    notify('Prospect supprimé.');
  };

  const filteredLeads = useMemo(() => {
    const localList = Array.isArray(webLeads) ? webLeads : getStoredWebLeads();
    const seen = new Set(cloudLeads.map(l => String(l.id)));
    const merged = [...cloudLeads];
    for (const loc of localList) {
      if (!loc?.id || seen.has(String(loc.id))) continue;
      merged.push({ ...loc, is_local_only: true, status: loc.status || 'Nouveau' });
    }
    return merged;
  }, [cloudLeads, webLeads]);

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

  if (!broker) {
    return (
      <BrokerLoginView
        lang={lang}
        identifier={identifier}
        setIdentifier={setIdentifier}
        password={password}
        setPassword={setPassword}
        authError={authError}
        loggingIn={loggingIn}
        onSubmit={handleLogin}
      />
    );
  }

  const isAdmin = broker.role === 'admin';

  return (
    <main style={{ flex: 1, padding: '40px 0 80px' }}>
      <div className="container">
        {/* BARRE SUPÉRIEURE ÉPURÉE CONCEPT 1 */}
        <div className="portal-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingBottom: '10px' }}>
            <span
              style={{
                fontSize: '0.78rem',
                color: 'var(--gold)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.1em'
              }}
            >
              ESPACE COURTIER
            </span>
            {activeTab !== 'home' && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', paddingLeft: '12px', borderLeft: '1px solid rgba(255,255,255,0.14)' }}>
                <img
                  src={broker.photo || '/gx/00/defaut_courtier.jpg'}
                  alt={broker.name}
                  onError={e => { e.target.src = '/gx/00/defaut_courtier.jpg'; }}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '999px',
                    objectFit: 'cover',
                    objectPosition: 'top center',
                    border: '1.5px solid var(--gold)'
                  }}
                />
                <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#fff' }}>{broker.name}</span>
              </div>
            )}
          </div>

          <nav className="portal-nav-list" aria-label="Navigation Espace Courtier">
            {[
              { id: 'home', icon: Home, label: 'Accueil' },
              { id: 'docs', icon: FolderDown, label: 'Documents' },
              { id: 'properties', icon: Building2, label: 'Mes propriétés' },
              { id: 'tools', icon: Wrench, label: 'Outils' },
              { id: 'profile', icon: User, label: 'Mon profil' }
            ].map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`portal-nav-tab${active ? ' active' : ''}`}
                >
                  <Icon size={15} color={active ? 'var(--gold)' : 'currentColor'} /> {tab.label}
                </button>
              );
            })}
          </nav>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', paddingBottom: '10px' }}>
            {activeTab !== 'home' && (
              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="btn-outline"
                style={{ padding: '7px 12px', fontSize: '0.8rem', borderColor: 'var(--border-gold)', color: 'var(--gold-light)' }}
              >
                <HelpCircle size={14} color="var(--gold)" /> Besoin d’aide ?
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('outils', { toolTab: 'mortgage' })}
              className="btn-outline"
              style={{ padding: '7px 12px', fontSize: '0.8rem' }}
            >
              <Calculator size={14} color="var(--gold)" /> Calculateurs
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-outline"
              style={{ padding: '7px 12px', fontSize: '0.8rem', borderColor: 'rgba(239, 68, 68, 0.4)', color: '#fca5a5' }}
            >
              <LogOut size={14} /> Déconnexion
            </button>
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

        {/* ONGLET 1 : ACCUEIL MAGAZINE PRESTIGE (CONCEPT 1) */}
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
            onOpenHelp={() => setShowHelpModal(true)}
            onGoToTab={setActiveTab}
            notify={notify}
          />
        )}

        {/* ONGLET 2 : DOCUMENTS & MODÈLES (CONCEPT 2) */}
        {activeTab === 'docs' && (
          <Suspense fallback={<TabLoaderFallback />}>
            <KitDocsTab
              isAdmin={isAdmin}
              kitDocs={kitDocs}
              kitLoading={kitLoading}
              onDocCreated={(doc) => setKitDocs(prev => [doc, ...prev])}
              onDocDeleted={(id) => setKitDocs(prev => prev.filter(d => d.id !== id))}
              onDownloadTracked={(id, count) =>
                setKitDocs(prev => prev.map(d => (d.id === id ? { ...d, download_count: count } : d)))
              }
              onOpenNdaModal={() => setNdaModalTarget({ deal: null })}
              notify={notify}
            />
          </Suspense>
        )}

        {/* ONGLET 3 : MES PROPRIÉTÉS (CONCEPT 3) */}
        {activeTab === 'properties' && (
          <Suspense fallback={<TabLoaderFallback />}>
            <PrivateListingsTab
              broker={broker}
              customDeals={customDeals}
              centrisDeals={myCentrisDeals}
              dealsLoading={dealsLoading}
              listingFormOpen={listingFormOpen}
              setListingFormOpen={setListingFormOpen}
              listingForm={listingForm}
              setListingForm={setListingForm}
              showMoreListingOptions={showMoreListingOptions}
              setShowMoreListingOptions={setShowMoreListingOptions}
              onDealSaved={(deal, isEdit) => {
                setCustomDeals(prev =>
                  isEdit ? prev.map(d => (d.id === deal.id ? deal : d)) : [deal, ...prev]
                );
                if (onCustomListingsChanged) onCustomListingsChanged();
              }}
              onDealDeleted={(id) => {
                setCustomDeals(prev => prev.filter(d => d.id !== id));
                if (onCustomListingsChanged) onCustomListingsChanged();
              }}
              onOpenDeal={onOpenDeal}
              onOpenStudioForDeal={(d) => {
                setStudioPreselectedDeal(d);
                setToolsSubTab('studio');
                setActiveTab('tools');
              }}
              onOpenNdaModal={(d) => setNdaModalTarget({ deal: d })}
              onGoToHome={() => setActiveTab('home')}
              notify={notify}
            />
          </Suspense>
        )}

        {/* ONGLET 4 : OUTILS & ENTRAIDE */}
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

            <Suspense fallback={<TabLoaderFallback />}>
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
            </Suspense>
          </section>
        )}

        {/* ONGLET 5 : MON PROFIL & ADMIN */}
        {activeTab === 'profile' && (
          <Suspense fallback={<TabLoaderFallback />}>
            <ProfileAdminTab
              broker={broker}
              isAdmin={isAdmin}
              onBrokerUpdated={setBroker}
              teamBrokers={teamBrokers}
              setTeamBrokers={setTeamBrokers}
              filteredLeads={filteredLeads}
              leadsLoading={leadsLoading}
              onUpdateLeadStatus={handleUpdateLeadStatus}
              onDeleteLead={handleDeleteCloudLead}
              crmUrl={crmUrl}
              notify={notify}
            />
          </Suspense>
        )}
      </div>

      {/* TOAST FLOTTANT NON BLOQUANT */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className={`portal-toast${toastMsg.type === 'error' ? ' error' : ''}`}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {toastMsg.type === 'error' ? (
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
            ) : (
              <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
            )}
            <span>{toastMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            aria-label="Fermer"
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700, fontSize: '1rem', padding: '0 2px' }}
          >
            ×
          </button>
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
