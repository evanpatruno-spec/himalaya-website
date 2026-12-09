import React from 'react';
import { X, HelpCircle, FolderDown, Building2, Sparkles, KeyRound, Phone, Mail } from 'lucide-react';

export default function HelpGuideModal({ onClose }) {
  const blocks = [
    {
      icon: FolderDown,
      title: '1. Télécharger un document, un contrat ou un logo',
      desc: 'Allez dans « Documents ». Vous pouvez voir un aperçu avant de télécharger ou cliquer directement sur « Télécharger » pour l’enregistrer sur votre ordinateur.'
    },
    {
      icon: Building2,
      title: '2. Ajouter une propriété privée ou à l’étranger',
      desc: 'Dans « Mes propriétés », cliquez sur « Ajouter une propriété privée ». Remplissez le titre, la ville, le prix, la description et choisissez vos photos. Dès que vous enregistrez, la fiche apparaît sur le site web (avec option de cacher l’adresse exacte).'
    },
    {
      icon: Sparkles,
      title: '3. Créer une affiche ou votre signature courriel',
      desc: 'Ouvrez « Outils » puis « Affiches, Signature & Code QR ». Choisissez simplement une de vos propriétés pour obtenir une image prête pour Facebook, Instagram ou LinkedIn, ou copiez votre signature courriel en 1 clic.'
    },
    {
      icon: KeyRound,
      title: '4. Changer votre mot de passe',
      desc: 'Allez dans « Mon profil » tout à droite. Entrez votre mot de passe actuel (le mot de passe temporaire remis par la direction) puis choisissez votre mot de passe personnel.'
    }
  ];

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{ zIndex: 1300, padding: '24px 16px' }}
    >
      <div
        className="modal-panel"
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: '720px', padding: '28px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <HelpCircle size={22} color="var(--gold)" />
            <div>
              <h2 className="serif-title" style={{ fontSize: '1.65rem', fontWeight: 600 }}>
                Comment utiliser votre Espace Courtier
              </h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Guide rapide en 4 points simples
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border-subtle)', color: '#fff', width: '36px', height: '36px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '22px' }}>
          {blocks.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  gap: '14px',
                  alignItems: 'flex-start',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '10px',
                  padding: '14px 16px'
                }}
              >
                <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'rgba(200,164,93,0.14)', border: '1px solid var(--border-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={18} color="var(--gold)" />
                </div>
                <div>
                  <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ background: 'rgba(200,164,93,0.08)', border: '1px solid var(--border-gold)', borderRadius: '10px', padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#fff' }}>
              Un blocage ou une question ?
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Contactez directement la direction d’Immobilier Himalaya :
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <a href="tel:18008204828" className="btn-outline" style={{ padding: '8px 14px', fontSize: '0.82rem' }}>
              <Phone size={14} color="var(--gold)" /> 1 800 820-4828
            </a>
            <a href="mailto:info@himalayacorp.com?subject=Aide Espace Courtier Himalaya" className="btn-gold" style={{ padding: '8px 14px', fontSize: '0.82rem' }}>
              <Mail size={14} /> info@himalayacorp.com
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
