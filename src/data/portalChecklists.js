export const PORTAL_CHECKLISTS = [
  {
    id: 'chk-pourvoirie',
    title: 'Due Diligence — Pourvoiries, Territoires Chasse/Pêche & Villégiature',
    subtitle: 'Vérification complète des droits exclusifs, installations septiques, flotte et permis MFFP/MELCCFP',
    items: [
      { id: 'p1', text: 'Bail de droits exclusifs de chasse et pêche (MFFP / MELCCFP) en vigueur et transférable', category: 'Permis & Droits' },
      { id: 'p2', text: 'Baux de villégiature sur terres de la Couronne (MRNF) payés et sans avis d’infraction', category: 'Permis & Droits' },
      { id: 'p3', text: 'Attestation de classification CITQ et permis d’exploitation d’hébergement touristique', category: 'Permis & Droits' },
      { id: 'p4', text: 'Tests de potabilité de l’eau (puits artésiens / prise d’eau de surface) et système de filtration conforme', category: 'Environnement & Bâtiments' },
      { id: 'p5', text: 'Conformité des installations septiques (fosses septiques et champs d’épuration) auprès de la MRC', category: 'Environnement & Bâtiments' },
      { id: 'p6', text: 'Inspection des réservoirs de carburant (essence bateau/hydravion, propane, diesel) — Absence de contamination', category: 'Environnement & Bâtiments' },
      { id: 'p7', text: 'Inventaire complet signé : embarcations, moteurs hors-bord, VTT, motoneiges, génératrices, systèmes solaires', category: 'Équipements & Flotte' },
      { id: 'p8', text: 'États financiers des 3 dernières années + registre des réservations et dépôts clients pour la saison à venir', category: 'Finance & Comptabilité' }
    ]
  },
  {
    id: 'chk-multilogement',
    title: 'Due Diligence — Multilogement & Souscription SCHL APH Select',
    subtitle: 'Audit des baux, réconciliation énergétique, conformité municipale et préparation du dossier prêteur',
    items: [
      { id: 'm1', text: 'Audit de 100 % des baux actifs, avis de renouvellement et annexes (comparaison avec le Rent Roll annoncé)', category: 'Revenus & Baux' },
      { id: 'm2', text: 'Vérification d’absence de dossiers actifs ou jugements défavorables au Tribunal administratif du logement (TAL)', category: 'Revenus & Baux' },
      { id: 'm3', text: 'Factures réelles d’Hydro-Québec, Énergir et assurances sur 24 mois + comptes de taxes municipales et scolaires', category: 'Dépenses d’Exploitation' },
      { id: 'm4', text: 'Certificat de localisation à jour (< 10 ans) démontrant l’absence d’empiètement ou de non-conformité', category: 'Légal & Technique' },
      { id: 'm5', text: 'Rapport d’évaluation environnementale de site Phase I (et Phase II / Réhabilitation si historique commercial)', category: 'Légal & Technique' },
      { id: 'm6', text: 'Simulation énergétique par un professionnel accrédité pour valider les points SCHL APH Select (50, 70 ou 100 pts)', category: 'Financement SCHL' },
      { id: 'm7', text: 'Inspection complète en bâtiment (toiture, brique/maçonnerie, plomberie PEX/cuivre, panneaux électriques)', category: 'Légal & Technique' }
    ]
  },
  {
    id: 'chk-auberge-commercial',
    title: 'Due Diligence — Auberges, Hôtellerie, Restauration & Commercial Triple Net',
    subtitle: 'Audit réglementaire (MAPAQ, RACJ, Sécurité incendie), baux commerciaux et contrats fournisseurs',
    items: [
      { id: 'a1', text: 'Permis MAPAQ (restauration) et permis d’alcool RACJ en règle, sans suspension ni dossier disciplinaire', category: 'Réglementaire' },
      { id: 'a2', text: 'Rapport d’inspection du Service de sécurité incendie municipal (système d’alarme relié, gicleurs, hottes commerciales)', category: 'Sécurité & Bâtiment' },
      { id: 'a3', text: 'Analyse des baux commerciaux (Durée résiduelle, options de renouvellement, clauses d’exclusivité, répartition Triple Net)', category: 'Baux & Contrats' },
      { id: 'a4', text: 'Liste des employés (ancienneté, salaires, avantages, conventions collectives) et état de compte CNESST', category: 'Ressources Humaines' },
      { id: 'a5', text: 'Vérification des contrats de location d’équipements (lave-vaisselle commercial, terminaux POS, buanderie, propane)', category: 'Baux & Contrats' },
      { id: 'a6', text: 'Certificat de conformité de zonage municipal confirmant les usages actuels (hébergement, spa, restauration, événements)', category: 'Réglementaire' }
    ]
  }
];
