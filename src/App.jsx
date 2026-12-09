import React, { useState, useMemo, useEffect, useCallback, Suspense, lazy } from 'react';
import initialLiveDealsData from './data/himalayaLiveDeals.json';
import { INITIAL_HIMALAYA_BROKERS } from './data/brokersData';
import { TRANSLATIONS, tr } from './data/translations';
import {
  normalizeText,
  dealBelongsToBroker,
  submitLeadToProspection,
  getStoredWebLeads
} from './utils/prospectionBridge';
import { useExchangeRates } from './utils/currencyService';
import {
  getPropertyUrlPath,
  getBrokerUrlPath,
  getPageUrlPath,
  parseRouteFromLocation,
  updateDynamicSEO
} from './utils/seoRouter';
import HeaderNav from './components/HeaderNav';
import FooterSection from './components/FooterSection';
import HomeView from './components/HomeView';
import Law25ConsentBanner from './components/Law25ConsentBanner';
import { OPEN_LEGAL_EVENT } from './utils/consentManager';
import { getBrokerLanguages } from './utils/brokerLanguages';

// Code-splitting & Lazy Loading des vues et modales (#16)
const PropertiesView = lazy(() => import('./components/PropertiesView'));
const BrokersView = lazy(() => import('./components/BrokersView'));
const AgenciesView = lazy(() => import('./components/AgenciesView'));
const NewsEventsView = lazy(() => import('./components/NewsEventsView'));
const PodcastsView = lazy(() => import('./components/PodcastsView'));
const PressPublicationsView = lazy(() => import('./components/PressPublicationsView'));
const VideosView = lazy(() => import('./components/VideosView'));
const ContactView = lazy(() => import('./components/ContactView'));
const AboutPageView = lazy(() => import('./components/AboutPageView'));
const ToolsHubView = lazy(() => import('./components/ToolsHubView'));
const TeamZoneView = lazy(() => import('./components/TeamZoneView'));

const PropertyDetailModal = lazy(() => import('./components/PropertyDetailModal'));
const BuyerNDAModal = lazy(() => import('./components/BuyerNDAModal'));
const BrokerDetailModal = lazy(() => import('./components/BrokerDetailModal'));

const isInternationalDeal = (d) => {
  const pays = normalizeText(d?.specs?.Pays || d?.country || '');
  const region = normalizeText(d?.region || '');
  const isCanada = !pays || pays === 'canada' || pays === 'ca' || pays === 'can';
  return !isCanada || region === 'republique dominicaine';
};

const enrichDealBrokers = (rawBrokers, assignedBroker) => {
  const baseList =
    Array.isArray(rawBrokers) && rawBrokers.length > 0
      ? rawBrokers
      : assignedBroker
      ? [{ name: assignedBroker }]
      : [];

  return baseList
    .filter(b => b && b.name)
    .map(b => {
      const norm = normalizeText(b.name);
      const matched = INITIAL_HIMALAYA_BROKERS.find(hb => {
        const hn = normalizeText(hb.name);
        return hn === norm || (norm && (hn.includes(norm) || norm.includes(hn)));
      });
      return {
        name: matched?.name || b.name,
        phone: b.phone || matched?.phone || '',
        email: b.email || matched?.email || '',
        photo: b.photo || matched?.photo || '/gx/00/defaut_courtier.jpg'
      };
    });
};

export default function App() {
  const [centrisState, setCentrisState] = useState({ live: false, deals: [] });
  const [customPortalDeals, setCustomPortalDeals] = useState([]);
  const [activePage, setActivePage] = useState('home');

  const refreshCustomListings = useCallback(() => {
    fetch('/api/custom-listings')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && Array.isArray(data.deals)) {
          setCustomPortalDeals(
            data.deals.map(item => {
              const brokersDetails = enrichDealBrokers(item.brokers_details, item.assigned_broker);
              return {
                ...item,
                assigned_broker: brokersDetails[0]?.name || item.assigned_broker,
                brokers_details: brokersDetails
              };
            })
          );
        }
      })
      .catch(() => {});
  }, []);

  // Synchronisation automatique en arrière-plan : Centris RESO + Mandats Hors-Centris/Internationaux
  useEffect(() => {
    const initialByMls = new Map(
      initialLiveDealsData
        .filter(d => d && d.mls_number)
        .map(d => [String(d.mls_number), d])
    );

    refreshCustomListings();

    fetch('/api/centris-sync')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!data || !Array.isArray(data.deals) || data.deals.length === 0) return;

        const enrichedDeals = data.deals
          .filter(item => item && item.mls_number)
          .map(item => {
            const existing = initialByMls.get(String(item.mls_number)) || {};
            const curatedI18n = {
              ...(existing.title_es ? { title_es: existing.title_es } : {}),
              ...(existing.title_zh ? { title_zh: existing.title_zh } : {}),
              ...(existing.description_es ? { description_es: existing.description_es } : {}),
              ...(existing.description_zh ? { description_zh: existing.description_zh } : {}),
              ...(existing.category_es ? { category_es: existing.category_es } : {}),
              ...(existing.category_zh ? { category_zh: existing.category_zh } : {}),
              ...(existing.subcategory_es ? { subcategory_es: existing.subcategory_es } : {}),
              ...(existing.subcategory_zh ? { subcategory_zh: existing.subcategory_zh } : {}),
              ...(existing.price_raw_es ? { price_raw_es: existing.price_raw_es } : {}),
              ...(existing.price_raw_zh ? { price_raw_zh: existing.price_raw_zh } : {}),
              ...(existing.pdf_url ? { pdf_url: existing.pdf_url } : {})
            };

            const brokersDetails = enrichDealBrokers(item.brokers_details, item.assigned_broker);
            const photos =
              Array.isArray(item.photos) && item.photos.length > 0
                ? item.photos
                : existing.photos || [];
            const mainPhoto = item.main_photo || photos[0] || existing.main_photo || '';

            return {
              ...existing,
              ...curatedI18n,
              ...item,
              assigned_broker: brokersDetails[0]?.name || item.assigned_broker || existing.assigned_broker,
              brokers_details: brokersDetails.length > 0 ? brokersDetails : existing.brokers_details || [],
              photos,
              main_photo: mainPhoto,
              specs: { ...(existing.specs || {}), ...(item.specs || {}) }
            };
          });

        setCentrisState({
          live: Boolean(data.centris_live),
          deals: enrichedDeals
        });
      })
      .catch(() => {});
  }, [refreshCustomListings]);

  const liveDealsData = useMemo(() => {
    const customMlsSet = new Set(customPortalDeals.map(d => String(d.mls_number)));

    if (centrisState.live && centrisState.deals.length > 0) {
      const centrisMlsSet = new Set(centrisState.deals.map(d => String(d.mls_number)));
      const internationalFallback = initialLiveDealsData.filter(
        d =>
          isInternationalDeal(d) &&
          !centrisMlsSet.has(String(d.mls_number)) &&
          !customMlsSet.has(String(d.mls_number))
      );
      return [
        ...customPortalDeals,
        ...centrisState.deals.filter(d => !customMlsSet.has(String(d.mls_number))),
        ...internationalFallback
      ];
    }

    const byMls = new Map(initialLiveDealsData.map(d => [String(d.mls_number), d]));
    centrisState.deals.forEach(item => {
      byMls.set(String(item.mls_number), item);
    });
    const baseDeals = Array.from(byMls.values()).filter(d => !customMlsSet.has(String(d.mls_number)));
    return [...customPortalDeals, ...baseDeals];
  }, [centrisState, customPortalDeals]);
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('himalaya_site_lang');
      if (saved === 'FR' || saved === 'EN' || saved === 'ES' || saved === 'ZH') return saved;
    } catch {}
    return 'FR';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.FR;

  // Taux de change en direct de la Banque du Canada (#11 : CAD, EUR, USD, CNY)
  const exchangeRates = useExchangeRates();
  const [currency, setCurrency] = useState('CAD');

  const handleLanguageChange = (code) => {
    setLang(code);
    try {
      localStorage.setItem('himalaya_site_lang', code);
      document.documentElement.lang = code.toLowerCase();
    } catch {}
  };

  // Filtres de recherche Propriétés
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filtrePropriete, setFiltrePropriete] = useState('all');
  const [rechercheBut, setRechercheBut] = useState('all');
  const [filtreRegion, setFiltreRegion] = useState('all');
  const [filtreCourtier, setFiltreCourtier] = useState('all');
  const [filtreBudget, setFiltreBudget] = useState('all');
  const [sortBy, setSortBy] = useState('price_desc');
  const [propertiesViewMode, setPropertiesViewMode] = useState('grid');

  // Filtres Courtiers
  const [brokerCategoryFilter, setBrokerCategoryFilter] = useState('all');
  const [brokerLanguageFilter, setBrokerLanguageFilter] = useState('all');
  const [brokerSearch, setBrokerSearch] = useState('');

  // Modales & États de navigation
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [selectedBroker, setSelectedBroker] = useState(null);
  const [ndaModalDeal, setNdaModalDeal] = useState(undefined);
  const [toolPreselectedDeal, setToolPreselectedDeal] = useState(null);
  const [toolInitialTab, setToolInitialTab] = useState('valuation');
  const [aboutInitialTab, setAboutInitialTab] = useState('qui-nous-sommes');
  const [preselectedFranchiseId, setPreselectedFranchiseId] = useState(null);
  const [newsYearFilter, setNewsYearFilter] = useState('all');
  const [selectedNewsArticle, setSelectedNewsArticle] = useState(null);
  const [legalModalType, setLegalModalType] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);

  // Lecteur Balados
  const [playingPodcastId, setPlayingPodcastId] = useState(null);
  const [podcastSeriesFilter, setPodcastSeriesFilter] = useState('all');

  // Formulaire Nous joindre & Évaluation Vendeur
  const [contactTab, setContactTab] = useState('general');
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactForm, setContactForm] = useState({
    selectedBrokerId: '',
    subject: 'Acquérir une propriété / Dossiers hors-marché',
    assetType: 'Pourvoirie / Camping / Villégiature',
    preferredTime: 'Matin (8h–12h)',
    fullName: '',
    phone: '',
    email: '',
    city: '',
    revenue: '',
    message: ''
  });
  const [webLeads, setWebLeads] = useState(() => getStoredWebLeads());

  // Détection du défilement avec hystérésis + Barre de progression dorée
  useEffect(() => {
    let bar = document.getElementById('hm-reading-progress');
    if (!bar && document.body) {
      bar = document.createElement('div');
      bar.id = 'hm-reading-progress';
      document.body.prepend(bar);
    }
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled(prev => (prev ? y > 35 : y > 110));
      if (bar) {
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const pct = height > 0 ? Math.min(100, Math.max(0, (y / height) * 100)) : 0;
        bar.style.width = pct + '%';
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Moteur global d'animations au défilement (Scroll Reveal + Stagger) & Anti-orphelins typographiques
  useEffect(() => {
    let revealObs = null;

    const applyMotionAndTypography = () => {
      // 1. Liens insécables sur ponctuations françaises (?, !, :, ;, », %, $) et derniers mots courts des titres/paragraphes
      const textTargets = document.querySelectorAll('h1, h2, h3, h4, p, li, a, button, .badge-gold');
      textTargets.forEach(el => {
        if (el.dataset.hmTypoBound === '1') return;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
        const nodes = [];
        let n;
        while ((n = walker.nextNode())) nodes.push(n);
        nodes.forEach(textNode => {
          let v = textNode.nodeValue;
          if (!v || !v.trim()) return;
          v = v.replace(/\s+([?!:;»%$→])/g, '\u00A0$1');
          textNode.nodeValue = v;
        });
        if (el.matches('h1, h2, h3, h4') && nodes.length > 0) {
          const lastNode = nodes[nodes.length - 1];
          const lv = lastNode.nodeValue;
          if (lv && lv.trim().length > 0) {
            lastNode.nodeValue = lv.replace(/\s+(\S{1,10}\s*)$/, '\u00A0$1');
          }
        }
        el.dataset.hmTypoBound = '1';
      });

      // 2. Enregistrement des éléments animés au scroll
      const toObserve = [];
      const register = (el, variant = 'hm-anim-up', delayMs = 0) => {
        if (!el || el.classList.contains('hm-anim') || el.closest('.modal-backdrop') || el.closest('.main-header')) return;
        el.classList.add('hm-anim', variant);
        if (delayMs > 0) el.style.setProperty('--hm-delay', `${delayMs}ms`);
        toObserve.push(el);
      };

      // Grilles avec effet cascade (Stagger)
      document.querySelectorAll('.specialty-grid, .properties-grid, .brokers-grid').forEach(grid => {
        Array.from(grid.children).forEach((card, idx) => {
          register(card, 'hm-anim-up', (idx % 4) * 85);
        });
      });

      // Grilles CSS inline (chiffres clés, franchises, cartes d'outils, agences, balados)
      document.querySelectorAll('main section .container > div').forEach(block => {
        const st = block.getAttribute('style') || '';
        if (st.includes('grid')) {
          Array.from(block.children).forEach((child, idx) => {
            register(child, 'hm-anim-up', (idx % 4) * 85);
          });
        }
      });

      // Titres de sections & en-têtes éditoriaux
      document.querySelectorAll('main section h2, main section h3, .gold-hairline').forEach(el => {
        register(el, 'hm-anim-up', 0);
      });

      if (!revealObs && typeof IntersectionObserver !== 'undefined') {
        revealObs = new IntersectionObserver(
          entries => {
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                entry.target.classList.add('hm-in-view');
                revealObs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
        );
      }

      toObserve.forEach(el => {
        if (revealObs) {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.92) {
            el.classList.add('hm-in-view');
          } else {
            revealObs.observe(el);
          }
        } else {
          el.classList.add('hm-in-view');
        }
      });
    };

    const t1 = setTimeout(applyMotionAndTypography, 40);
    const t2 = setTimeout(applyMotionAndTypography, 350);

    const mutObs = new MutationObserver(() => {
      applyMotionAndTypography();
    });
    const rootEl = document.getElementById('root');
    if (rootEl) {
      mutObs.observe(rootEl, { childList: true, subtree: true });
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      mutObs.disconnect();
      if (revealObs) revealObs.disconnect();
    };
  }, [activePage, lang, filtrePropriete, rechercheBut, filtreRegion, brokerCategoryFilter, aboutInitialTab, toolInitialTab, contactTab]);

  // Synchronisation URL propre (/proprietes/slug, /courtiers/slug, /investisseurs-internationaux, etc.) + rétrocompatibilité ?propriete= & #hash (#15)
  useEffect(() => {
    const syncFromUrl = () => {
      const parsed = parseRouteFromLocation(liveDealsData, INITIAL_HIMALAYA_BROKERS);
      setActivePage(parsed.page || 'home');
      setSelectedDeal(parsed.deal || null);
      setSelectedBroker(parsed.broker || null);
    };

    syncFromUrl();
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  // Mise à jour dynamique SEO, OpenGraph & Schema.org JSON-LD (#15)
  useEffect(() => {
    updateDynamicSEO({
      page: activePage,
      deal: selectedDeal,
      broker: selectedBroker,
      lang
    });
  }, [activePage, selectedDeal, selectedBroker, lang]);

  // Ouverture des documents légaux (Loi 25) depuis les formulaires ou le bandeau témoins
  useEffect(() => {
    const onOpenLegal = (e) => {
      if (e?.detail) setLegalModalType(e.detail);
    };
    window.addEventListener(OPEN_LEGAL_EVENT, onOpenLegal);
    return () => window.removeEventListener(OPEN_LEGAL_EVENT, onOpenLegal);
  }, []);

  // Régions uniques nettoyées
  const availableRegions = useMemo(() => {
    const s = new Set();
    liveDealsData.forEach(d => {
      if (d.region) s.add(d.region);
    });
    return Array.from(s).sort();
  }, [liveDealsData]);

  // Filtrage des propriétés (#14 : distinction stricte Actif vs Vendu)
  const filteredProperties = useMemo(() => {
    const qNorm = normalizeText(searchKeyword);

    return liveDealsData
      .filter(d => {
        if (rechercheBut === 'Vendu') {
          if (d.status !== 'Vendu') return false;
        } else if (rechercheBut === 'Vente') {
          if (d.transaction_type !== 'Vente' || d.status === 'Vendu') return false;
        } else if (rechercheBut === 'Location') {
          if (d.transaction_type !== 'Location' || d.status === 'Vendu') return false;
        }

        if (filtrePropriete !== 'all') {
          const cat = normalizeText(d.category);
          const desc = normalizeText(d.description);
          const title = normalizeText(d.title);
          const zonage = normalizeText(d.specs?.Zonage || '');
          const pays = normalizeText(d.specs?.Pays || d.country || '');
          const txType = normalizeText(d.transaction_type);
          const f = normalizeText(filtrePropriete);
          const isCommercialCat =
            !cat.includes('terrain') &&
            ['commercial', 'industriel', 'entreprise', 'investissement', 'restaurant', 'resto-bar', 'commerce de detail', 'boutique', 'bureaux', 'clinique', 'franchise'].some(k => cat.includes(k));

          if (f === 'vente_commercial' || f === 'commercial') {
            if (!isCommercialCat || txType === 'location') return false;
          } else if (f === 'location_commercial') {
            if (txType !== 'location' || !isCommercialCat) return false;
          } else if (f === 'pourvoirie') {
            if (!cat.includes('camping') && !cat.includes('pourvoirie') && !cat.includes('hotellerie') && !cat.includes('domaine') && !cat.includes('villegiature') && !desc.includes('camping') && !desc.includes('pourvoirie') && !desc.includes('auberge') && !desc.includes('chalet') && !desc.includes('villegiature')) {
              return false;
            }
          } else if (f === 'camping') {
            if (!cat.includes('camping') && !title.includes('camping') && !desc.includes('camping')) {
              return false;
            }
          } else if (f === 'terrain') {
            if (!cat.includes('terrain') && !title.includes('terrain') && !desc.includes('terrain vacant') && !desc.includes('terrain constructible') && !desc.includes('terrain commercial')) {
              return false;
            }
          } else if (f === 'residentiel') {
            if (!cat.includes('residentiel') && !desc.includes('residentiel') && !desc.includes('maison') && !desc.includes('condo')) {
              return false;
            }
          } else if (f === 'international') {
            const isCanada = !pays || pays === 'canada' || pays === 'ca' || pays === 'can';
            const isIntl = !isCanada || normalizeText(d.region) === 'republique dominicaine';
            if (!isIntl) return false;
          } else if (f === 'franchise') {
            if (!cat.includes('franchise') && !title.includes('franchise') && !desc.includes('franchise')) {
              return false;
            }
          } else if (f === 'multilogement') {
            const isMulti =
              ['multilogement', 'multi-logement', 'multifamilial', 'plex'].some(k => cat.includes(k) || title.includes(k)) ||
              zonage.includes('multifamilial') ||
              ['multilogement', 'multi-logement', 'multiresidentiel', 'duplex', 'triplex', 'quadruplex', 'immeuble a revenus'].some(k => desc.includes(k));
            if (!isMulti) return false;
          }
        }

        if (filtreRegion !== 'all') {
          if (normalizeText(d.region) !== normalizeText(filtreRegion)) {
            return false;
          }
        }

        if (filtreCourtier !== 'all') {
          if (!dealBelongsToBroker(d, filtreCourtier)) return false;
        }

        if (filtreBudget !== 'all') {
          const p = Number(d.price) || 0;
          if (filtreBudget === 'under500k' && !(p > 0 && p < 500000)) return false;
          if (filtreBudget === '500k_1500k' && !(p >= 500000 && p <= 1500000)) return false;
          if (filtreBudget === '1500k_5000k' && !(p > 1500000 && p <= 5000000)) return false;
          if (filtreBudget === 'over5000k' && !(p > 5000000 || p === 0)) return false;
        }

        if (qNorm) {
          const haystack = normalizeText(
            `${d.title} ${d.city} ${d.region} ${d.mls_number} ${d.description} ${d.assigned_broker}`
          );
          if (!haystack.includes(qNorm)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0);
        if (sortBy === 'price_asc') return (a.price || 0) - (b.price || 0);
        return (a.title || '').localeCompare(b.title || '');
      });
  }, [liveDealsData, rechercheBut, filtrePropriete, filtreRegion, filtreCourtier, filtreBudget, searchKeyword, sortBy]);

  const filteredBrokers = useMemo(() => {
    const q = normalizeText(brokerSearch);
    return INITIAL_HIMALAYA_BROKERS.filter(b => {
      if (brokerCategoryFilter !== 'all') {
        const cats = Array.isArray(b.categories) ? b.categories : [b.category];
        if (!cats.includes(brokerCategoryFilter)) return false;
      }
      if (brokerLanguageFilter !== 'all') {
        if (!getBrokerLanguages(b).includes(brokerLanguageFilter)) {
          return false;
        }
      }
      if (q) {
        const hay = normalizeText(`${b.name} ${b.title} ${b.shortTitle} ${b.city}`);
        return hay.includes(q);
      }
      return true;
    });
  }, [brokerCategoryFilter, brokerLanguageFilter, brokerSearch, lang]);

  // Navigation avec URLs dédiées propres (#15)
  const navigateTo = (page, options = {}) => {
    if (options.filtrePropriete !== undefined) setFiltrePropriete(options.filtrePropriete);
    if (options.filtreCourtier !== undefined) setFiltreCourtier(options.filtreCourtier);
    if (options.rechercheBut !== undefined) setRechercheBut(options.rechercheBut);
    if (options.propertiesViewMode !== undefined) setPropertiesViewMode(options.propertiesViewMode);
    if (options.brokerCategoryFilter !== undefined) setBrokerCategoryFilter(options.brokerCategoryFilter);
    if (options.contactTab !== undefined) setContactTab(options.contactTab);
    if (options.aboutTab !== undefined) setAboutInitialTab(options.aboutTab);
    if (options.toolTab !== undefined) setToolInitialTab(options.toolTab);
    if (options.preselectedFranchiseId !== undefined) {
      setPreselectedFranchiseId(options.preselectedFranchiseId);
    } else {
      setPreselectedFranchiseId(null);
    }

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setSelectedDeal(null);
    setSelectedBroker(null);
    setActivePage(page);
    setMobileMenuOpen(false);

    const targetPath = getPageUrlPath(page);
    if (window.location.pathname !== targetPath || window.location.search || window.location.hash) {
      window.history.pushState({ page }, '', targetPath);
    }
    if (!options.preselectedFranchiseId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openDealModal = (deal) => {
    setSelectedDeal(deal);
    if (deal) {
      const cleanPath = getPropertyUrlPath(deal);
      window.history.pushState({ dealId: deal.id, mls: deal.mls_number }, '', cleanPath);
    }
  };

  const closeDealModal = () => {
    setSelectedDeal(null);
    const targetPath = getPageUrlPath(activePage);
    window.history.replaceState({ page: activePage }, '', targetPath);
  };

  const openBrokerModal = (broker) => {
    setSelectedBroker(broker);
    if (broker) {
      const cleanPath = getBrokerUrlPath(broker);
      window.history.pushState({ brokerId: broker.id }, '', cleanPath);
    }
  };

  const closeBrokerModal = () => {
    setSelectedBroker(null);
    const targetPath = getPageUrlPath(activePage);
    window.history.replaceState({ page: activePage }, '', targetPath);
  };

  const internalBannerTitle = useMemo(() => {
    switch (activePage) {
      case 'a-propos': return t.nav.about;
      case 'proprietes': return t.nav.properties;
      case 'franchises': return tr(lang, 'Franchises', 'Franchises', 'Franquicias', '特许经营');
      case 'courtiers': return t.nav.brokers;
      case 'agences': return t.nav.agencies;
      case 'outils': return t.nav.tools;
      case 'evenements': return t.nav.news;
      case 'balados': return t.nav.podcasts;
      case 'presse': return t.nav.press;
      case 'videos': return t.nav.videos;
      case 'nous-joindre': return t.nav.contact;
      default: return '';
    }
  }, [activePage, t, lang]);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    const chosenBroker = INITIAL_HIMALAYA_BROKERS.find(b => b.id === contactForm.selectedBrokerId) || null;
    await submitLeadToProspection({
      type: contactTab === 'valuation' ? 'valuation' : 'contact',
      source: contactTab === 'valuation' ? 'Évaluation immobilière (Nous joindre)' : 'Formulaire Nous joindre',
      name: contactForm.fullName,
      subject: contactTab === 'valuation' ? `Évaluation : ${contactForm.assetType}` : contactForm.subject,
      assetType: contactForm.assetType,
      preferredTime: contactForm.preferredTime,
      fullName: contactForm.fullName,
      phone: contactForm.phone,
      email: contactForm.email,
      city: contactForm.city,
      revenue: contactForm.revenue,
      assigned_broker: chosenBroker ? chosenBroker.name : 'Direction générale — Immobilier Himalaya',
      broker_email: chosenBroker ? chosenBroker.email : 'info@himalayacorp.com',
      broker_id: chosenBroker ? chosenBroker.id : '',
      message: contactForm.message
        ? `[Rappel souhaité : ${contactForm.preferredTime}] ${contactForm.message}`
        : `[Rappel souhaité : ${contactForm.preferredTime}]`
    });
    setWebLeads(getStoredWebLeads());
    setContactSubmitted(true);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* HEADER PRINCIPAL */}
      <HeaderNav
        activePage={activePage}
        activeToolTab={toolInitialTab}
        lang={lang}
        t={t}
        isScrolled={isScrolled}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        handleLanguageChange={handleLanguageChange}
        navigateTo={navigateTo}
        setContactForm={setContactForm}
        setNdaModalDeal={setNdaModalDeal}
        liveDealsCount={liveDealsData.length}
      />

      {/* BANDEAU PANORAMIQUE MONTAGNE ENNEIGÉE NOIR & BLANC SOUS LE LOSANGE */}
      {activePage !== 'home' && (
        <section className="internal-mountain-banner">
          <h1 className="internal-banner-title">{internalBannerTitle}</h1>
        </section>
      )}

      {/* PAGE 1 : ACCUEIL */}
      {activePage === 'home' && (
        <HomeView
          lang={lang}
          t={t}
          liveDealsData={liveDealsData}
          filteredProperties={filteredProperties}
          searchKeyword={searchKeyword}
          setSearchKeyword={setSearchKeyword}
          filtrePropriete={filtrePropriete}
          setFiltrePropriete={setFiltrePropriete}
          filtreRegion={filtreRegion}
          setFiltreRegion={setFiltreRegion}
          availableRegions={availableRegions}
          currency={currency}
          setCurrency={setCurrency}
          exchangeRates={exchangeRates}
          navigateTo={navigateTo}
          openDealModal={openDealModal}
          setNdaModalDeal={setNdaModalDeal}
        />
      )}

      {/* VUES SECONDAIRES AVEC LAZY LOADING (#16) */}
      <Suspense fallback={<div style={{ padding: '60px', textAlign: 'center', color: 'var(--gold-light)' }}>Chargement...</div>}>
        {activePage === 'proprietes' && (
          <PropertiesView
            lang={lang}
            t={t}
            liveDealsData={liveDealsData}
            filteredProperties={filteredProperties}
            searchKeyword={searchKeyword}
            setSearchKeyword={setSearchKeyword}
            filtrePropriete={filtrePropriete}
            setFiltrePropriete={setFiltrePropriete}
            rechercheBut={rechercheBut}
            setRechercheBut={setRechercheBut}
            filtreBudget={filtreBudget}
            setFiltreBudget={setFiltreBudget}
            filtreRegion={filtreRegion}
            setFiltreRegion={setFiltreRegion}
            availableRegions={availableRegions}
            filtreCourtier={filtreCourtier}
            setFiltreCourtier={setFiltreCourtier}
            sortBy={sortBy}
            setSortBy={setSortBy}
            propertiesViewMode={propertiesViewMode}
            setPropertiesViewMode={setPropertiesViewMode}
            currency={currency}
            setCurrency={setCurrency}
            exchangeRates={exchangeRates}
            openDealModal={openDealModal}
            setNdaModalDeal={setNdaModalDeal}
          />
        )}

        {activePage === 'a-propos' && (
          <AboutPageView
            lang={lang}
            directors={INITIAL_HIMALAYA_BROKERS.filter(b => b.category === 'direction')}
            onSelectBroker={openBrokerModal}
            onNavigate={navigateTo}
            initialTab={aboutInitialTab}
            preselectedFranchiseId={preselectedFranchiseId}
            onClearPreselectedFranchise={() => setPreselectedFranchiseId(null)}
          />
        )}

        {activePage === 'franchises' && (
          <AboutPageView
            lang={lang}
            directors={INITIAL_HIMALAYA_BROKERS.filter(b => b.category === 'direction')}
            onSelectBroker={openBrokerModal}
            onNavigate={navigateTo}
            initialTab="franchises"
            standaloneFranchisePage={true}
            preselectedFranchiseId={preselectedFranchiseId}
            onClearPreselectedFranchise={() => setPreselectedFranchiseId(null)}
          />
        )}

        {activePage === 'outils' && (
          <ToolsHubView
            lang={lang}
            onNavigate={navigateTo}
            preselectedDeal={toolPreselectedDeal}
            onClearPreselectedDeal={() => setToolPreselectedDeal(null)}
            initialTool={toolInitialTab}
            onToolChange={setToolInitialTab}
          />
        )}

        {activePage === 'agences' && (
          <AgenciesView
            lang={lang}
            t={t}
            brokers={INITIAL_HIMALAYA_BROKERS}
            onSelectBroker={openBrokerModal}
          />
        )}

        {activePage === 'courtiers' && (
          <BrokersView
            lang={lang}
            t={t}
            liveDealsData={liveDealsData}
            filteredBrokers={filteredBrokers}
            brokerSearch={brokerSearch}
            setBrokerSearch={setBrokerSearch}
            brokerCategoryFilter={brokerCategoryFilter}
            setBrokerCategoryFilter={setBrokerCategoryFilter}
            brokerLanguageFilter={brokerLanguageFilter}
            setBrokerLanguageFilter={setBrokerLanguageFilter}
            openBrokerModal={openBrokerModal}
          />
        )}

        {activePage === 'evenements' && (
          <NewsEventsView
            lang={lang}
            t={t}
            newsYearFilter={newsYearFilter}
            setNewsYearFilter={setNewsYearFilter}
            selectedNewsArticle={selectedNewsArticle}
            setSelectedNewsArticle={setSelectedNewsArticle}
            navigateTo={navigateTo}
          />
        )}

        {activePage === 'balados' && (
          <PodcastsView
            lang={lang}
            podcastSeriesFilter={podcastSeriesFilter}
            setPodcastSeriesFilter={setPodcastSeriesFilter}
            playingPodcastId={playingPodcastId}
            setPlayingPodcastId={setPlayingPodcastId}
            navigateTo={navigateTo}
          />
        )}

        {activePage === 'presse' && (
          <PressPublicationsView lang={lang} navigateTo={navigateTo} />
        )}

        {activePage === 'videos' && (
          <VideosView lang={lang} navigateTo={navigateTo} />
        )}

        {activePage === 'nous-joindre' && (
          <ContactView
            lang={lang}
            t={t}
            contactTab={contactTab}
            setContactTab={setContactTab}
            contactSubmitted={contactSubmitted}
            setContactSubmitted={setContactSubmitted}
            contactForm={contactForm}
            setContactForm={setContactForm}
            handleContactSubmit={handleContactSubmit}
          />
        )}

        {activePage === 'espace-courtier' && (
          <TeamZoneView
            lang={lang}
            t={t}
            allDeals={liveDealsData}
            webLeads={webLeads}
            onLeadsUpdated={setWebLeads}
            activeDealsCount={liveDealsData.length}
            onCustomListingsChanged={refreshCustomListings}
            onOpenDeal={openDealModal}
            onNavigate={navigateTo}
          />
        )}
      </Suspense>

      {/* FOOTER ARCHITECTURAL & BARRE MOBILE */}
      <FooterSection
        lang={lang}
        t={t}
        activePage={activePage}
        isScrolled={isScrolled}
        navigateTo={navigateTo}
        legalModalType={legalModalType}
        setLegalModalType={setLegalModalType}
      />

      <Law25ConsentBanner
        lang={lang}
        onGrantTranslateConsent={(item) =>
          window.dispatchEvent(new CustomEvent('himalaya:apply-google-translate', { detail: item }))
        }
      />

      {/* MODALES AVEC LAZY LOADING */}
      <Suspense fallback={null}>
        {selectedDeal && (
          <PropertyDetailModal
            deal={selectedDeal}
            allDeals={liveDealsData}
            t={t}
            currency={currency}
            rates={exchangeRates}
            onCurrencyChange={setCurrency}
            onSelectDeal={deal => openDealModal(deal)}
            onClose={closeDealModal}
            onOpenNDA={deal => setNdaModalDeal(deal)}
            onFilterByBroker={brokerName => navigateTo('proprietes', { filtreCourtier: brokerName })}
            onOpenCalculator={price => {
              const dealWithPrice = { ...selectedDeal, price: price || selectedDeal.price };
              closeDealModal();
              setToolPreselectedDeal(dealWithPrice);
              navigateTo('outils', { toolTab: 'mortgage' });
            }}
            onSimulateInTools={deal => {
              closeDealModal();
              setToolPreselectedDeal(deal);
              navigateTo('outils', { toolTab: 'mortgage' });
            }}
          />
        )}

        {selectedBroker && (
          <BrokerDetailModal
            broker={selectedBroker}
            deals={liveDealsData.filter(d => dealBelongsToBroker(d, selectedBroker.name))}
            t={t}
            onClose={closeBrokerModal}
            onSelectDeal={deal => openDealModal(deal)}
          />
        )}

        {ndaModalDeal !== undefined && (
          <BuyerNDAModal
            deal={ndaModalDeal}
            t={t}
            onClose={() => {
              setWebLeads(getStoredWebLeads());
              setNdaModalDeal(undefined);
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
