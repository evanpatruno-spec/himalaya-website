import { neon } from '@neondatabase/serverless';
import { hashPassword } from './_portalAuth.js';

const SEED_BROKERS = [
  { id: 'roger_rheaume', name: 'Roger Rhéaume', email: 'r.rheaume@himalayacorp.com', phone: '(514) 585-2605', photo: '/DATA/COURTIERINFOSUP/99_courtierGrand.jpg', role: 'admin' },
  { id: 'geniev_mondoux', name: 'Geniev Mondoux', email: 'g.mondoux@himalayacorp.com', phone: '(514) 884-1052', photo: '/DATA/COURTIERINFOSUP/11_courtierGrand.JPG', role: 'admin' },
  { id: 'evan_patruno', name: 'Evan Patruno', email: 'epatrunocourtier@gmail.com', phone: '514 567 3249', photo: '/DATA/COURTIERINFOSUP/132_courtierGrand.jpg', role: 'admin' },
  { id: 'mike_ainajian', name: 'Mike Ainajian', email: 'm.ainajian@himalayacorp.com', phone: '(514) 898-4898', photo: '/DATA/COURTIERINFOSUP/147_courtierGrand.jpg', role: 'broker' },
  { id: 'lucie_bourbeau', name: 'Lucie Bourbeau', email: 'l.bourbeau@himalayacorp.com', phone: '(514) 884-1209', photo: '/DATA/COURTIERINFOSUP/76_courtierGrand.jpg', role: 'broker' },
  { id: 'sylvie_castonguay', name: 'Sylvie Castonguay', email: 's.castonguay@himalayacorp.com', phone: '(514) 945-4090', photo: '/DATA/COURTIERINFOSUP/104_courtierGrand.jpg', role: 'broker' },
  { id: 'marie_cristelle_comeau', name: 'Marie-Cristelle Comeau', email: 'mc.comeau@himalayacorp.com', phone: '(514) 773-7359', photo: '/DATA/COURTIERINFOSUP/4_courtierGrand.jpg', role: 'broker' },
  { id: 'shella_hubert', name: 'Shella Hubert', email: 'Shellahubert.immo@gmail.com', phone: '(514) 746-2305', photo: '/DATA/COURTIERINFOSUP/151_courtierGrand.jpeg', role: 'broker' },
  { id: 'joseph_jacob', name: 'Joseph Jacob', email: 'j.jacob@himalayacorp.com', phone: '(514) 449-1137', photo: '/DATA/COURTIERINFOSUP/8_courtierGrand.jpg', role: 'broker' },
  { id: 'sylvain_lessard', name: 'Sylvain Lessard', email: 'immoslessard@gmail.com', phone: '(418) 805-5683', photo: '/DATA/COURTIERINFOSUP/133_courtierGrand.jpg', role: 'broker' },
  { id: 'olivier_meunier', name: 'Olivier Meunier', email: 'o.meunier@himalayacorp.com', phone: '(514) 299-4490', photo: '/DATA/COURTIERINFOSUP/92_courtierGrand.jpg', role: 'broker' },
  { id: 'taline_ovayan', name: 'Taline Ovayan', email: 't.ovayan@himalayacorp.com', phone: '(514) 574-8282', photo: '/DATA/COURTIERINFOSUP/129_courtierGrand.jpg', role: 'broker' },
  { id: 'michel_potvin', name: 'Michel Potvin', email: 'm.potvin@himalayacorp.com', phone: '(819) 664-9984', photo: '/DATA/COURTIERINFOSUP/47_courtierGrand.jpg', role: 'broker' },
  { id: 'nagatharsini_rajartnam', name: 'Nagatharsini Rajartnam', email: 'chellam80@hotmail.com', phone: '514.823.2332', photo: '/DATA/COURTIERINFOSUP/136_courtierGrand.jpg', role: 'broker' },
  { id: 'hemkesh_nivan_ramgolam', name: 'Hemkesh Nivan Ramgolam', email: 'nivan.ramgolam@gmail.com', phone: '514-458-4236', photo: '/DATA/COURTIERINFOSUP/144_courtierGrand.png', role: 'broker' },
  { id: 'nathan_therien', name: 'Nathan Thérien', email: 'n.therien@himalayacorp.com', phone: '(418) 906-7929', photo: '/DATA/COURTIERINFOSUP/119_courtierGrand.jpg', role: 'broker' },
  { id: 'yun_zhang', name: 'Yun Zhang', email: 'yun_zr@icloud.com', phone: '514-518-6188', photo: '/DATA/COURTIERINFOSUP/140_courtierGrand.jpeg', role: 'broker' },
  { id: 'pengbo_zhao', name: 'Pengbo Zhao', email: 'zhaopengbo28@gmail.com', phone: '(514) 803-8803', photo: '/DATA/COURTIERINFOSUP/127_courtierGrand.jpg', role: 'broker' },
  { id: 'eric_barelier', name: 'Éric Barelier', email: 'ebcaraibes@gmail.com', phone: '1 809 890 1174', photo: '/DATA/COURTIERINFOSUP/44_courtierGrand.JPG', role: 'broker' }
];

const SEED_KIT_DOCS = [
  {
    id: 'kit_oaciq_amf',
    title: 'Avis de divulgation OACIQ / AMF (Himalaya & Multi-Prêts)',
    category: 'NDA & OACIQ',
    description: 'Formulaire officiel de divulgation courtage et partenaire hypothécaire Multi-Prêts.',
    file_name: 'Avis_Divulgation_OACIQ_AMF_Himalaya_MultiPrets_V2_Epure.pdf',
    file_url: '/kit/Avis_Divulgation_OACIQ_AMF_Himalaya_MultiPrets_V2_Epure.pdf',
    file_size: 46000,
    mime_type: 'application/pdf'
  },
  {
    id: 'kit_vendeur_comm',
    title: 'Liste des documents vendeur — Commercial (Remplissable)',
    category: 'Contrats & Mandats',
    description: 'Aide-mémoire complet des pièces requises lors d’un mandat commercial (baux, états financiers, environnement, etc.).',
    file_name: 'Liste_Documents_Vendeur_Commercial_Himalaya_Remplissable.pdf',
    file_url: '/kit/Liste_Documents_Vendeur_Commercial_Himalaya_Remplissable.pdf',
    file_size: 62000,
    mime_type: 'application/pdf'
  },
  {
    id: 'kit_vendeur_res',
    title: 'Liste des documents vendeur — Résidentiel (Remplissable)',
    category: 'Contrats & Mandats',
    description: 'Liste officielle des documents à préparer avec le vendeur pour une inscription résidentielle.',
    file_name: 'Liste_Documents_Vendeur_Residentiel_Himalaya_Remplissable.pdf',
    file_url: '/kit/Liste_Documents_Vendeur_Residentiel_Himalaya_Remplissable.pdf',
    file_size: 58000,
    mime_type: 'application/pdf'
  },
  {
    id: 'kit_logo_svg',
    title: 'Logo Officiel Himalaya Immobilier (Vectoriel SVG)',
    category: 'Logos & Charte',
    description: 'Fichier vectoriel haute précision pour pancartes, imprimés grand format et présentations.',
    file_name: 'himalaya-immobilier-logo.svg',
    file_url: '/gx/himalaya-immobilier-logo.svg',
    file_size: 24000,
    mime_type: 'image/svg+xml'
  },
  {
    id: 'kit_logo_dark_svg',
    title: 'Logo Officiel Himalaya — Fond Sombre (SVG)',
    category: 'Logos & Charte',
    description: 'Déclinaison vectorielle optimisée pour fonds noirs, cartes d’affaires et bannières web.',
    file_name: 'himalaya-immobilier-logo-dark.svg',
    file_url: '/gx/himalaya-immobilier-logo-dark.svg',
    file_size: 24000,
    mime_type: 'image/svg+xml'
  },
  {
    id: 'kit_logo_png',
    title: 'Logo Officiel Himalaya (PNG Transparent)',
    category: 'Logos & Charte',
    description: 'Image PNG prête à insérer dans Word, PowerPoint, courriels et réseaux sociaux.',
    file_name: 'himalaya-immobilier-logo.png',
    file_url: '/gx/himalaya-immobilier-logo.png',
    file_size: 48000,
    mime_type: 'image/png'
  },
  {
    id: 'kit_mrex_excel',
    title: 'Chiffrier Modèle Immobilier MREX (Excel Macro)',
    category: 'Outils & Chiffriers',
    description: 'Classeur d’analyse financière immobilière MREX complet (flux de trésorerie, RNE, ratios bancaires et scénarios).',
    file_name: 'Modele_Immobilier_MREX_Himalaya.xlsm',
    file_url: '/kit/Modele_Immobilier_MREX_Himalaya.xlsm',
    file_size: 4310000,
    mime_type: 'application/vnd.ms-excel.sheet.macroenabled.12'
  },
  {
    id: 'kit_charte_pancartes',
    title: 'Charte Imprimeur — Pancartes & Signalétique Himalaya',
    category: 'Pancartes & Visuels',
    description: 'Fiche technique imprimable (PDF) : codes couleurs Pantone/CMYK/HEX, formats 4×8 et 24×32, fond perdu et mentions OACIQ.',
    file_name: 'Charte_Imprimeur_Pancartes_Himalaya.html',
    file_url: '/kit/Charte_Imprimeur_Pancartes_Himalaya.html',
    file_size: 8500,
    mime_type: 'text/html'
  },
  {
    id: 'kit_video_corp',
    title: 'Vidéo Corporative Officielle Himalaya (MP4)',
    category: 'Médias & Franchises',
    description: 'Vidéo de présentation officielle Immobilier Himalaya à joindre à vos présentations vendeurs et réseaux sociaux.',
    file_name: 'Himalaya_Corporate_Video.mp4',
    file_url: '/gx/video/Himalaya.mp4',
    file_size: 5515000,
    mime_type: 'video/mp4'
  },
  {
    id: 'kit_banniere_social',
    title: 'Bannière Officielle Réseaux Sociaux / LinkedIn',
    category: 'Médias & Franchises',
    description: 'Visuel de couverture officiel Himalaya haute définition pour LinkedIn, Facebook et présentations.',
    file_name: 'Himalaya_Banniere_Officielle.jpg',
    file_url: '/gx/partage.jpg',
    file_size: 240000,
    mime_type: 'image/jpeg'
  },
  {
    id: 'kit_logo_multiprets',
    title: 'Logo Partenaire Multi-Prêts Hypothèques (PNG)',
    category: 'Logos & Charte',
    description: 'Logo officiel de notre partenaire hypothécaire Multi-Prêts pour vos fiches et présentations.',
    file_name: 'Multi_Prets.png',
    file_url: '/gx/m/Multi_Prets.png',
    file_size: 32000,
    mime_type: 'image/png'
  },
  {
    id: 'kit_logo_hbcaraibes',
    title: 'Logo Partenaire HB Caraïbes — République Dominicaine',
    category: 'Médias & Franchises',
    description: 'Logo officiel de notre bureau partenaire international à Las Terrenas (République Dominicaine).',
    file_name: 'hb-caraibes-logo.png',
    file_url: '/DATA/AGENCE/hb-caraibes-logo.png',
    file_size: 42000,
    mime_type: 'image/png'
  },
  {
    id: 'kit_franchise_pacini',
    title: 'Logo Franchise Partenaire — Pacini (SVG)',
    category: 'Médias & Franchises',
    description: 'Logo vectoriel officiel Pacini pour dossiers d’expansion et présentation d’emplacements commerciaux.',
    file_name: 'pacini-logo.svg',
    file_url: '/gx/franchises/pacini-logo.svg',
    file_size: 18000,
    mime_type: 'image/svg+xml'
  },
  {
    id: 'kit_franchise_arabian',
    title: 'Logo Franchise Partenaire — Arabian Oud (PNG)',
    category: 'Médias & Franchises',
    description: 'Logo officiel Arabian Oud pour présentations d’emplacements commerciaux et centres d’achats.',
    file_name: 'arabian-oud-logo.png',
    file_url: '/gx/franchises/arabian-oud-logo.png',
    file_size: 28000,
    mime_type: 'image/png'
  },
  {
    id: 'kit_franchise_torino',
    title: 'Logo Franchise Partenaire — Grillades Torino (SVG)',
    category: 'Médias & Franchises',
    description: 'Logo vectoriel officiel Grillades Torino pour dossiers de location commerciale.',
    file_name: 'torino-logo.svg',
    file_url: '/gx/franchises/torino-logo.svg',
    file_size: 16000,
    mime_type: 'image/svg+xml'
  },
  {
    id: 'kit_franchise_lafayette',
    title: 'Logo Franchise Partenaire — Moulin La Fayette (SVG)',
    category: 'Médias & Franchises',
    description: 'Logo vectoriel officiel Moulin La Fayette pour dossiers de développement de franchises.',
    file_name: 'moulin-lafayette-logo.svg',
    file_url: '/gx/franchises/moulin-lafayette-logo.svg',
    file_size: 19000,
    mime_type: 'image/svg+xml'
  },
  {
    id: 'kit_franchise_cotard',
    title: 'Logo Franchise Partenaire — Boulangerie Cotard (PNG)',
    category: 'Médias & Franchises',
    description: 'Logo officiel Cotard pour dossiers de prospection d’emplacements.',
    file_name: 'cotard-logo.png',
    file_url: '/gx/franchises/cotard-logo.png',
    file_size: 26000,
    mime_type: 'image/png'
  },
  {
    id: 'kit_franchise_daoust',
    title: 'Logo Franchise Partenaire — Nettoyeurs Daoust (PNG)',
    category: 'Médias & Franchises',
    description: 'Logo officiel Daoust pour dossiers d’expansion commerciale.',
    file_name: 'daoust-logo.png',
    file_url: '/gx/franchises/daoust-logo.png',
    file_size: 26000,
    mime_type: 'image/png'
  }
];

const SEED_ANNOUNCEMENTS = [
  {
    id: 'ann_welcome_portal',
    title: 'Bienvenue dans le nouveau Portail Courtier Himalaya V2.5',
    body: 'Votre espace centralisé est désormais connecté en direct à nos 59+ mandats Centris et permet de publier des mandats Hors-Centris ou Internationaux immédiatement. Pensez à personnaliser votre mot de passe dans « Mon compte ».',
    priority: 'important',
    pinned: true,
    author_id: 'evan_patruno',
    author_name: 'Direction Himalaya'
  },
  {
    id: 'ann_studio_nda',
    title: 'Nouveau : Studio Marketing, Signatures Courriel & Générateur NDA PDF',
    body: 'Utilisez le Studio Marketing pour générer vos affiches Instagram/LinkedIn en 1 clic, copier votre signature courriel HTML et créer des Ententes de Confidentialité (NDA) pré-remplies par mandat.',
    priority: 'normal',
    pinned: false,
    author_id: 'roger_rheaume',
    author_name: 'Roger Rhéaume'
  }
];

const SEED_ACADEMY_ITEMS = [
  {
    id: 'sop-mandat-exclusif',
    kind: 'sop',
    title: 'SOP #01 — Prise de Mandat Exclusif (Pourvoiries, Auberges & Domaines)',
    category: 'Prospection & Mandats',
    badge: 'SOP #01',
    author: 'Roger Rhéaume & Evan Patruno',
    read_time: '6 min',
    summary: 'Protocole complet en 5 étapes pour convertir un propriétaire vendeur (FSBO ou hors-marché) en contrat de courtage exclusif OACIQ chez Immobilier Himalaya Corp.',
    content_json: {
      keyTakeaways: [
        'Ne jamais annoncer d’évaluation de prix au premier appel : vendre la rencontre d’analyse financière confidentielle.',
        'Toujours faire signer l’Entente de Confidentialité (NDA Himalaya) aux acheteurs qualifiés avant l’envoi du Cahier Vendeur.',
        'Présenter la force du réseau international Himalaya (Canada, France, Europe, investisseurs institutionnels).'
      ],
      sections: [
        {
          heading: '1. Pré-qualification avant l’appel (10 minutes)',
          points: [
            'Vérifier la fiche dans Himalaya Prospection (CRM) et l’historique de prix dans Himalaya Scraper.',
            'Consulter le registre foncier et le rôle d’évaluation municipale pour connaître la date d’acquisition et la dette hypothécaire résiduelle.',
            'Préparer une pré-modélisation rapide dans Himalaya Chiffrier (TGA actuel vs TGA optimisé).'
          ]
        },
        {
          heading: '2. L’Approche "Valeur & Confidentialité" (Positionnement Himalaya)',
          points: [
            'Les propriétaires de pourvoiries et d’auberges craignent que leurs employés, clients ou fournisseurs apprennent que l’entreprise est à vendre.',
            'Mettre de l’avant notre processus de mise en marché sous pli confidentiel (Pocket Listing / Hors-Centris) réservé aux acheteurs pré-qualifiés financièrement.',
            'Démontrer que 78 % des acheteurs institutionnels ou étrangers exigent un dossier normalisé (BAIIA/RNE retraité) que seul un courtier spécialisé prépare.'
          ]
        },
        {
          heading: '3. Retraitement du RNE / BAIIA (La clé de la valorisation)',
          points: [
            'Retraiter les dépenses personnelles passées dans la société (véhicules personnels, assurances-vie, salaires familiaux non-opérationnels, amortissement comptable).',
            'Chaque 10 000 $ de dépenses retraitées légitimement à un TGA de 10 % ajoute 100 000 $ à la valeur marchande défendable devant la banque (BDC, Desjardins Entreprises, Roynat).'
          ]
        }
      ]
    }
  },
  {
    id: 'sop-aph-select',
    kind: 'sop',
    title: 'SOP #02 — Ingénierie Financière Multilogement & Optimisation SCHL APH Select',
    category: 'Ingénierie Financière',
    badge: 'SOP #02',
    author: 'Nathan Thérien & Geniev Mondoux',
    read_time: '8 min',
    summary: 'Guide technique d’utilisation du Chiffrier Himalaya pour structurer une acquisition multilogement (5+ portes) avec effet de levier maximal via le programme APH Select de la SCHL.',
    content_json: {
      keyTakeaways: [
        '50 points = RPV (LTV) jusqu’à 85 % et amortissement 40 ans.',
        '70 points = RPV jusqu’à 90 % et amortissement 45 ans.',
        '100 points = RPV jusqu’à 95 % (seulement 5 % de mise de fonds !) et amortissement 50 ans.'
      ],
      sections: [
        {
          heading: '1. Les 3 Piliers de Pointage SCHL APH Select',
          points: [
            'Abordabilité (50 à 100 pts) : Au moins 10 % à 25 % des unités louées à <= 30 % du revenu médian des ménages locataires (engagement minimal de 10 à 20 ans).',
            'Efficacité Énergétique (30 à 100 pts) : Réduction de la consommation énergétique et des GES d’au moins 25 % à 40 % par rapport à l’état initial (thermopompes, isolation toiture/fenêtres) attestée par un professionnel.',
            'Accessibilité (20 à 30 pts) : Unités entièrement accessibles (norme CSA B651) ou conception universelle.'
          ]
        },
        {
          heading: '2. Formules Maîtresses du Chiffrier Himalaya',
          points: [
            'RBE (Revenu Brut Effectif) = Revenu Brut Potentiel (Loyers + Buanderie + Stationnements) - Pertes d’inoccupation et mauvaises créances (3 % à 5 %).',
            'RNE / NOI (Revenu Net d’Exploitation) = RBE - Dépenses d’exploitation normalisées SCHL (Taxes, Assurances, Énergie, Entretien/Porte, Gestion 4-5 %, Conciergerie).',
            'TGA (Cap Rate) = (RNE ÷ Prix d’Acquisition) × 100.',
            'Valeur Économique = RNE ÷ Taux global d’actualisation du marché (ou selon le RCD minimal exigé par le prêteur, généralement 1.15x à 1.25x en conventionnel et 1.10x en APH Select).'
          ]
        },
        {
          heading: '3. Structuration Créative : Balance de Prix de Vente (BPV)',
          points: [
            'Lorsque la valeur économique SCHL est inférieure au prix demandé, combler l’écart de mise de fonds par une BPV (financement vendeur en 2e rang) de 10 % à 25 % sur 3 à 5 ans à taux avantageux (ex : 4.5 % intérêt seulement).',
            'S’assurer que le ratio de couverture de la dette combiné (1er rang + BPV) respecte les exigences de souscription de la SCHL.'
          ]
        }
      ]
    }
  },
  {
    id: 'sop-conformite-oaciq',
    kind: 'sop',
    title: 'SOP #03 — Conformité OACIQ, Règles de Confidentialité & Splits d’Agence',
    category: 'Légal & Conformité OACIQ',
    badge: 'SOP #03',
    author: 'Roger Rhéaume, Geniev Mondoux & Mike Ainajian',
    read_time: '5 min',
    summary: 'Règles strictes d’exercice au sein d’Immobilier Himalaya Real Estate Corp. : tenue de dossier, vérification d’identité, clauses types et protection des mandats.',
    content_json: {
      keyTakeaways: [
        'Aucun document financier détaillé (États financiers, baux, liste d’actifs) n’est transmis sans NDA signé et pièce d’identité vérifiée.',
        'Isolation stricte des mandats exclusifs dans le CRM : seuls les courtiers mandataires inscrits et la Direction (DA) ont accès aux conditions de rétribution.',
        'Toujours documenter par écrit (courriel de suivi) toute présentation d’acheteur pour protéger le droit à la rétribution.'
      ],
      sections: [
        {
          heading: '1. Pièces Obligatoires à l’Ouverture d’un Dossier Vendeur',
          points: [
            'Contrat de courtage exclusif Vente (Commercial ou Immeuble) dûment signé par tous les signataires autorisés.',
            'Résolution du Conseil d’Administration (si le vendeur est une société par actions) autorisant la signature du mandat.',
            'État certifié du Registraire des entreprises du Québec (REQ) et fiche de vérification d’identité avec pièce gouvernementale valide.',
            'Déclarations du vendeur sur l’immeuble (ou annexe d’informations environnementales / opérationnelles en commercial).'
          ]
        },
        {
          heading: '2. Clauses Protectrices dans la Promesse d’Achat (PA)',
          points: [
            'Clause de vérification diligente claire (généralement 21 à 45 jours ouvrables débutant à la réception complète des documents demandés, et non à la simple signature de la PA).',
            'Clause de financement précisant le montant, le taux maximal, l’amortissement et le délai d’engagement bancaire.',
            'Clause d’allocation du prix d’achat (Terrain, Bâtiments, Équipements roulants, Achalandage) validée par les fiscalistes des deux parties.'
          ]
        }
      ]
    }
  },
  {
    id: 'sop-negociation-bpv',
    kind: 'sop',
    title: 'SOP #04 — Structurer une Vente d’Actions vs Vente d’Actifs (Fiscalité QC)',
    category: 'Ingénierie Financière',
    badge: 'SOP #04',
    author: 'Équipe Direction Himalaya',
    read_time: '7 min',
    summary: 'Comprendre les enjeux fiscaux entre le vendeur (qui préfère souvent vendre ses actions pour l’exonération du gain en capital) et l’acheteur (qui préfère acheter les actifs pour amortir au coût plein).',
    content_json: {
      keyTakeaways: [
        'L’exonération cumulative des gains en capital (ECGC) sur les actions admissibles de petite entreprise (AAPE) dépasse 1,25 M$ par actionnaire.',
        'Critère crucial AAPE : Au moins 90 % de la juste valeur marchande des actifs doit être utilisée dans une entreprise exploitée activement au Canada.',
        'En vente d’actions, l’acheteur hérite de l’historique fiscal et légal de la société : une convention d’achat d’actions avec garanties et retenue en fidéicommis est indispensable.'
      ],
      sections: [
        {
          heading: '1. Pourquoi le Vendeur de Pourvoirie ou d’Auberge veut vendre ses Actions',
          points: [
            'Éviter la récupération d’amortissement (DPA) sur les bâtiments et équipements qui ont été amortis depuis 15 ou 25 ans.',
            'Utiliser l’Exonération du Gain en Capital (et la multiplier si le conjoint ou une fiducie familiale détient des actions).',
            'Éviter les droits de mutation immobilière ("Taxe de bienvenue") dans plusieurs cas de transfert d’actions.'
          ]
        },
        {
          heading: '2. Comment réconcilier Acheteur et Vendeur (Transaction Hybride)',
          points: [
            'Utiliser le Chiffrier Himalaya pour chiffrer l’économie d’impôt du vendeur lors d’une vente d’actions.',
            'Négocier un partage de cette économie fiscale : l’acheteur accepte d’acheter les actions en échange d’un escompte de 6 % à 10 % sur le prix d’achat et d’une retenue de garantie.'
          ]
        }
      ]
    }
  },
  {
    id: 'script-coldcall-pourvoirie',
    kind: 'script',
    title: 'Appel à Froid (Cold Call) — Propriétaire de Pourvoirie / Auberge (Hors-Marché)',
    category: 'Appel Téléphonique',
    badge: 'Taux de RDV élevé',
    author: 'Direction Himalaya',
    read_time: '2 min',
    summary: 'Approche confidentielle directe pour obtenir un rendez-vous d’analyse financière sans braquer le propriétaire.',
    content_json: {
      template: `Bonjour [Nom du Propriétaire], ici [Courtier Himalaya] du cabinet Immobilier Himalaya Corp.\n\nJe vous appelle directement et en toute confidentialité concernant [Nom de l'Actif] à [Région].\n\nNous accompagnons actuellement un groupe d'acquéreurs qualifiés (et de fonds privés) qui cherchent spécifiquement à acquérir un domaine récréotouristique rentable dans le secteur de [Région] d'ici les 6 prochains mois.\n\nJe sais que la discrétion est primordiale dans votre secteur pour ne pas inquiéter votre clientèle ni votre personnel. Est-ce que vous seriez ouvert à une discussion confidentielle de 10 minutes cette semaine si le prix et les conditions (notamment sur le plan fiscal) correspondent à vos attentes ?`
    }
  },
  {
    id: 'script-objection-fsbo',
    kind: 'script',
    title: 'Traitement d’Objection — « Je vends par moi-même / Sans courtier »',
    category: 'Gestion d’Objections',
    badge: 'Conversion Mandat',
    author: 'Direction Himalaya',
    read_time: '2 min',
    summary: 'Réponse structurée démontrant la valeur du NDA, du retraitement BAIIA et du réseau international Himalaya.',
    content_json: {
      template: `Je vous comprends totalement [Nom du Propriétaire], et c'est tout à votre honneur de vouloir protéger votre équité.\n\nLa raison pour laquelle les propriétaires de domaines comme [Nom de l'Actif] finissent par travailler avec notre division commerciale chez Himalaya, ce n'est pas pour mettre une pancarte devant le chemin — au contraire.\n\nC'est pour 3 raisons très concrètes :\n1. Sur les sites publics sans courtier, vous attirez surtout des curieux qui n'ont pas les 35 % à 40 % de mise de fonds exigés par les banques commerciales. Chez nous, chaque acheteur est pré-qualifié et signe un NDA avant même de connaître le nom de votre établissement.\n2. Nous retraitons vos états financiers dans notre Chiffrier d'ingénierie financière pour justifier un BAIIA supérieur auprès de la BDC ou Desjardins — ce qui fait souvent grimper le prix net dans vos poches bien au-delà de notre rétribution.\n3. Nous avons accès aux acheteurs européens et aux groupes d'investissement qui ne regardent jamais les petites annonces locales.\n\nPermettez-moi de vous préparer gratuitement l'évaluation financière retraitée de [Nom de l'Actif] d'ici jeudi : vous verrez noir sur blanc combien nous pouvons aller chercher de plus pour vous.`
    }
  },
  {
    id: 'script-email-nda-acheteur',
    kind: 'script',
    title: 'Courriel — Approche Confidentielle Vendeur (Actif en ligne > 180 jours)',
    category: 'Courriel Prospection',
    badge: 'Cible Scraper',
    author: 'Direction Himalaya',
    read_time: '2 min',
    summary: 'Modèle de courriel ciblant les propriétés commerciales ou touristiques stagnantes avec angle ingénierie financière.',
    content_json: {
      template: `Objet : Dossier confidentiel — Analyse de valorisation pour [Nom de l'Actif] ([Région])\n\nBonjour [Nom du Propriétaire],\n\nJ'ai suivi avec attention l'évolution de [Nom de l'Actif] sur le marché de [Région].\n\nChez Immobilier Himalaya Real Estate Corp., nous sommes spécialisés dans la transaction d'actifs commerciaux, de villégiature et de portefeuilles multilogements d'envergure au Québec et à l'international.\n\nLorsqu'un actif de la qualité du vôtre demeure sur le marché plusieurs mois, le problème n'est presque jamais la qualité de l'immeuble, mais la façon dont son financement (TGA, retraitement du BAIIA, levier bancaire ou structure d'actions) est présenté aux acheteurs institutionnels.\n\nJ'ai pris l'initiative de modéliser [Nom de l'Actif] dans notre Chiffrier d'Ingénierie Financière Himalaya afin d'illustrer comment un acheteur qualifié peut structurer l'acquisition tout en maximisant votre net après impôt.\n\nSeriez-vous disponible ce mardi ou jeudi pour un court appel confidentiel de 15 minutes ?\n\nCordialement,\n\n[Courtier Himalaya]\nImmobilier Himalaya Real Estate Corp.\nTél. : [Téléphone]`
    }
  },
  {
    id: 'script-loi-structure',
    kind: 'script',
    title: 'Modèle de Courriel — Présentation d’une Promesse d’Achat / LOI qualifiée',
    category: 'Négociation & Offre',
    badge: 'Closing',
    author: 'Direction Himalaya',
    read_time: '2 min',
    summary: 'Courriel professionnel pour accompagner le dépôt d’une Promesse d’Achat ou Lettre d’Intention structurée.',
    content_json: {
      template: `Objet : CONFIDENTIEL — Dépôt d'une Promesse d'Achat qualifiée pour [Nom de l'Actif]\n\nBonjour [Nom du Propriétaire],\n\nFaisant suite à notre analyse financière et aux visites effectuées sous entente de confidentialité, j'ai le plaisir de vous informer que nous détenons une Promesse d'Achat officielle accompagnée d'une preuve de mise de fonds vérifiée pour [Nom de l'Actif].\n\nVoici les faits saillants de la structure proposée :\n• Acheteur pré-qualifié avec capacité financière démontrée ;\n• Calendrier de vérification diligente (Due Diligence) structuré et encadré ;\n• Structure fiscale optimisée pour protéger votre produit net de cession.\n\nJe vous propose qu'on se rencontre (en personne ou par visioconférence) aujourd'hui à 16 h afin de passer en revue chacune des clauses et les scénarios de notre Chiffrier financier.\n\nBien à vous,\n\n[Courtier Himalaya]\nImmobilier Himalaya Real Estate Corp.\nTél. : [Téléphone]`
    }
  }
];

let _sqlInstance = null;
let _schemaPromise = null;

export function getSql() {
  if (!_sqlInstance) {
    const connStr = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!connStr) {
      throw new Error('DATABASE_URL / POSTGRES_URL non configurée sur Vercel.');
    }
    _sqlInstance = neon(connStr);
  }
  return _sqlInstance;
}

export async function ensurePortalSchema() {
  if (_schemaPromise) return _schemaPromise;

  _schemaPromise = (async () => {
    const sql = getSql();

    await sql`
      CREATE TABLE IF NOT EXISTS portal_brokers (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        phone TEXT DEFAULT '',
        photo TEXT DEFAULT '',
        role TEXT NOT NULL DEFAULT 'broker',
        password_hash TEXT NOT NULL,
        must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        token_version INTEGER NOT NULL DEFAULT 1,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_web_leads (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL DEFAULT 'Portail Web Himalaya',
        lead_type TEXT NOT NULL DEFAULT 'WEB',
        full_name TEXT NOT NULL DEFAULT 'Visiteur Web',
        email TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        city TEXT DEFAULT '',
        franchise_name TEXT DEFAULT '',
        property_title TEXT DEFAULT '',
        mls_number TEXT DEFAULT '',
        message TEXT DEFAULT '',
        assigned_broker TEXT DEFAULT '',
        broker_id TEXT DEFAULT '',
        broker_emails_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL DEFAULT 'Nouveau',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      ALTER TABLE portal_brokers
      ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 1
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_login_attempts (
        ip_key TEXT PRIMARY KEY,
        fail_count INTEGER NOT NULL DEFAULT 0,
        locked_until TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_kit_docs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT DEFAULT '',
        file_name TEXT NOT NULL,
        file_url TEXT NOT NULL,
        file_size BIGINT DEFAULT 0,
        mime_type TEXT DEFAULT 'application/octet-stream',
        uploaded_by TEXT DEFAULT 'direction',
        is_builtin BOOLEAN NOT NULL DEFAULT FALSE,
        download_count INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      ALTER TABLE portal_kit_docs
      ADD COLUMN IF NOT EXISTS download_count INTEGER NOT NULL DEFAULT 0
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_announcements (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        priority TEXT NOT NULL DEFAULT 'normal',
        pinned BOOLEAN NOT NULL DEFAULT FALSE,
        author_id TEXT NOT NULL,
        author_name TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_buyer_requests (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        asset_type TEXT NOT NULL DEFAULT 'Commercial',
        regions TEXT DEFAULT '',
        budget_min NUMERIC DEFAULT 0,
        budget_max NUMERIC DEFAULT 0,
        financing_status TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Actif',
        broker_id TEXT NOT NULL,
        broker_name TEXT NOT NULL,
        broker_phone TEXT DEFAULT '',
        broker_email TEXT DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_web_leads (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL DEFAULT 'Portail Web Himalaya',
        lead_type TEXT NOT NULL DEFAULT 'WEB',
        full_name TEXT NOT NULL DEFAULT 'Visiteur Web',
        email TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        city TEXT DEFAULT '',
        franchise_name TEXT DEFAULT '',
        property_title TEXT DEFAULT '',
        mls_number TEXT DEFAULT '',
        message TEXT DEFAULT '',
        assigned_broker TEXT DEFAULT '',
        broker_id TEXT DEFAULT '',
        broker_emails_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL DEFAULT 'Nouveau',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_academy_items (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL DEFAULT 'sop',
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        badge TEXT DEFAULT '',
        author TEXT DEFAULT 'Direction Himalaya',
        read_time TEXT DEFAULT '5 min',
        summary TEXT DEFAULT '',
        content_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_web_leads (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL DEFAULT 'Portail Web Himalaya',
        lead_type TEXT NOT NULL DEFAULT 'WEB',
        full_name TEXT NOT NULL DEFAULT 'Visiteur Web',
        email TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        city TEXT DEFAULT '',
        franchise_name TEXT DEFAULT '',
        property_title TEXT DEFAULT '',
        mls_number TEXT DEFAULT '',
        message TEXT DEFAULT '',
        assigned_broker TEXT DEFAULT '',
        broker_id TEXT DEFAULT '',
        broker_emails_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL DEFAULT 'Nouveau',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_custom_listings (
        id TEXT PRIMARY KEY,
        mls_number TEXT UNIQUE NOT NULL,
        listing_kind TEXT NOT NULL DEFAULT 'off_market',
        status TEXT NOT NULL DEFAULT 'Actif sur le marché',
        title TEXT NOT NULL,
        title_en TEXT DEFAULT '',
        transaction_type TEXT NOT NULL DEFAULT 'Vente',
        category TEXT NOT NULL DEFAULT 'Commercial',
        category_en TEXT DEFAULT 'Commercial',
        price NUMERIC DEFAULT 0,
        price_currency TEXT NOT NULL DEFAULT 'CAD',
        price_add_taxes BOOLEAN NOT NULL DEFAULT FALSE,
        price_raw TEXT DEFAULT '',
        price_raw_en TEXT DEFAULT '',
        hide_exact_address BOOLEAN NOT NULL DEFAULT FALSE,
        require_nda BOOLEAN NOT NULL DEFAULT FALSE,
        address TEXT DEFAULT '',
        city TEXT NOT NULL,
        region TEXT DEFAULT '',
        country TEXT NOT NULL DEFAULT 'Canada',
        postal_code TEXT DEFAULT '',
        description TEXT DEFAULT '',
        description_en TEXT DEFAULT '',
        inclusions TEXT DEFAULT '',
        exclusions TEXT DEFAULT '',
        specs_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        photos_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        broker_id TEXT NOT NULL,
        assigned_broker TEXT NOT NULL,
        broker_phone TEXT DEFAULT '',
        broker_email TEXT DEFAULT '',
        broker_photo TEXT DEFAULT '',
        lat DOUBLE PRECISION DEFAULT 45.5017,
        lng DOUBLE PRECISION DEFAULT -73.5673,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_web_leads (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL DEFAULT 'Portail Web Himalaya',
        lead_type TEXT NOT NULL DEFAULT 'WEB',
        full_name TEXT NOT NULL DEFAULT 'Visiteur Web',
        email TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        city TEXT DEFAULT '',
        franchise_name TEXT DEFAULT '',
        property_title TEXT DEFAULT '',
        mls_number TEXT DEFAULT '',
        message TEXT DEFAULT '',
        assigned_broker TEXT DEFAULT '',
        broker_id TEXT DEFAULT '',
        broker_emails_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL DEFAULT 'Nouveau',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    const existingBrokers = await sql`SELECT id FROM portal_brokers`;
    const existingBrokerIds = new Set(existingBrokers.map((r) => r.id));
    const initialPassword = process.env.BROKER_INITIAL_PASSWORD || 'Himalaya2026!';

    for (const b of SEED_BROKERS) {
      if (existingBrokerIds.has(b.id)) continue;
      const hash = hashPassword(initialPassword);
      await sql`
        INSERT INTO portal_brokers (id, email, name, phone, photo, role, password_hash, must_change_password, active)
        VALUES (${b.id}, ${b.email.toLowerCase()}, ${b.name}, ${b.phone}, ${b.photo}, ${b.role}, ${hash}, TRUE, TRUE)
        ON CONFLICT (id) DO NOTHING
      `;
    }

    const existingDocs = await sql`SELECT id FROM portal_kit_docs`;
    const existingDocIds = new Set(existingDocs.map((r) => r.id));
    for (const doc of SEED_KIT_DOCS) {
      if (existingDocIds.has(doc.id)) continue;
      await sql`
        INSERT INTO portal_kit_docs (id, title, category, description, file_name, file_url, file_size, mime_type, uploaded_by, is_builtin)
        VALUES (${doc.id}, ${doc.title}, ${doc.category}, ${doc.description}, ${doc.file_name}, ${doc.file_url}, ${doc.file_size}, ${doc.mime_type}, 'direction', TRUE)
        ON CONFLICT (id) DO NOTHING
      `;
    }

    const existingAnns = await sql`SELECT id FROM portal_announcements`;
    const existingAnnIds = new Set(existingAnns.map((r) => r.id));
    for (const ann of SEED_ANNOUNCEMENTS) {
      if (existingAnnIds.has(ann.id)) continue;
      await sql`
        INSERT INTO portal_announcements (id, title, body, priority, pinned, author_id, author_name)
        VALUES (${ann.id}, ${ann.title}, ${ann.body}, ${ann.priority}, ${ann.pinned}, ${ann.author_id}, ${ann.author_name})
        ON CONFLICT (id) DO NOTHING
      `;
    }

    const existingAcademy = await sql`SELECT id FROM portal_academy_items`;
    const existingAcademyIds = new Set(existingAcademy.map((r) => r.id));
    for (const item of SEED_ACADEMY_ITEMS) {
      if (existingAcademyIds.has(item.id)) continue;
      await sql`
        INSERT INTO portal_academy_items (id, kind, title, category, badge, author, read_time, summary, content_json)
        VALUES (${item.id}, ${item.kind}, ${item.title}, ${item.category}, ${item.badge}, ${item.author}, ${item.read_time}, ${item.summary}, ${JSON.stringify(item.content_json)}::jsonb)
        ON CONFLICT (id) DO NOTHING
      `;
    }

    return sql;
  })().catch((err) => {
    _schemaPromise = null;
    throw err;
  });

  return _schemaPromise;
}
