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
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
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
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

    return sql;
  })().catch((err) => {
    _schemaPromise = null;
    throw err;
  });

  return _schemaPromise;
}
