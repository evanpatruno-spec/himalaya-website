import React, { useState } from 'react';
import { Lock, Shield, AlertCircle, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { tr } from '../../data/translations';

export default function BrokerLoginView({
  lang = 'FR',
  identifier,
  setIdentifier,
  password,
  setPassword,
  authError,
  loggingIn,
  onSubmit
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main style={{ flex: 1, padding: '48px 0 84px' }}>
      <div className="container" style={{ maxWidth: '1040px' }}>
        <div className="portal-login-shell">
          {/* Colonne gauche : Visuel Prestige Immobilier Himalaya */}
          <div className="portal-login-visual">
            <img
              src="/gx/portal/hero-waterfront.jpg"
              alt="Immobilier Himalaya Prestige"
              onError={e => { e.target.src = '/gx/01/specialite2.jpg'; }}
              className="portal-login-visual-bg"
            />
            <div className="portal-login-visual-overlay" />

            <div style={{ position: 'relative', zIndex: 2 }}>
              <div className="badge-gold" style={{ marginBottom: '14px' }}>
                <Lock size={12} /> {tr(lang, 'ESPACE COURTIER HIMALAYA', 'HIMALAYA BROKER PORTAL', 'PORTAL DE CORREDORES', '喜马拉雅经纪人门户')}
              </div>

              <h2
                className="serif-title"
                style={{
                  fontSize: 'clamp(1.55rem, 2.5vw, 2.05rem)',
                  fontWeight: 600,
                  color: '#ffffff',
                  lineHeight: 1.2,
                  marginBottom: '12px',
                  textShadow: '0 2px 16px rgba(0, 0, 0, 0.7)'
                }}
              >
                Votre bureau numérique Immobilier Himalaya
              </h2>

              <p style={{ color: 'rgba(255, 255, 255, 0.84)', fontSize: '0.9rem', lineHeight: 1.55, marginBottom: '18px' }}>
                Simple, rapide et conçu pour vos mandats confidentiels comme pour vos visites sur le terrain.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem', color: 'var(--gold-light)' }}>
                {[
                  'Contrats, pancartes, logos et calculateurs au même endroit',
                  'Publication directe hors-Centris & internationale en 2 minutes',
                  'Affiches Facebook/LinkedIn, signature courriel & NDA PDF'
                ].map((line, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CheckCircle2 size={15} color="var(--gold)" style={{ flexShrink: 0 }} />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Colonne droite : Formulaire épuré */}
          <div style={{ padding: '40px 36px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h1 className="serif-title" style={{ fontSize: '1.95rem', fontWeight: 600, marginBottom: '8px' }}>
              {tr(lang, 'Connexion Courtier', 'Broker Sign In', 'Inicio de sesión', '经纪人登录')}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.55, marginBottom: '22px' }}>
              Entrez votre courriel professionnel (ou votre prénom) et votre mot de passe.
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

            <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Courriel professionnel ou identifiant
                </label>
                <input
                  required
                  type="text"
                  autoComplete="username"
                  className="form-control"
                  placeholder="ex. r.rheaume@himalayacorp.com"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Mot de passe
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="form-control"
                    style={{ paddingRight: '42px' }}
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '4px'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loggingIn} className="btn-gold" style={{ width: '100%', marginTop: '4px', justifyContent: 'center' }}>
                <Shield size={15} />
                {loggingIn ? 'Connexion en cours...' : 'Se connecter à l’Espace Courtier'}
              </button>
            </form>

            <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Accès réservé aux courtiers accrédités Immobilier Himalaya Real Estate Corp. En cas d’oubli de mot de passe, contactez la direction.
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
