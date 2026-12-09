import React, { useState, useMemo } from 'react';
import { X, Printer, Copy, Check, FileSignature } from 'lucide-react';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function NdaGeneratorModal({ deal = null, allDeals = [], broker, onClose }) {
  const [selectedMls, setSelectedMls] = useState(deal?.mls_number || '');
  const [customAssetTitle, setCustomAssetTitle] = useState(deal ? '' : 'Actif confidentiel Hors-Marché');
  const [ndaLang, setNdaLang] = useState('FR');
  const [buyerName, setBuyerName] = useState('');
  const [buyerCompany, setBuyerCompany] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [coBrokerName, setCoBrokerName] = useState('');
  const [proofOfFunds, setProofOfFunds] = useState('');
  const [copiedText, setCopiedText] = useState(false);

  const activeDeal = useMemo(() => {
    if (!selectedMls) return deal;
    return allDeals.find(d => String(d.mls_number) === String(selectedMls)) || deal;
  }, [selectedMls, allDeals, deal]);

  const assetLabel = activeDeal
    ? `${activeDeal.title}${activeDeal.city ? ` — ${activeDeal.city}` : ''}${activeDeal.mls_number ? ` (Réf. ${activeDeal.mls_number})` : ''}`
    : customAssetTitle || 'Actif confidentiel Immobilier Himalaya';

  const todayStr = new Date().toLocaleDateString(ndaLang === 'EN' ? 'en-CA' : 'fr-CA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const isEn = ndaLang === 'EN';

  const buildPlainNdaText = () => {
    const buyerLine = [buyerName || '____________________________', buyerCompany ? `(${buyerCompany})` : ''].filter(Boolean).join(' ');
    if (isEn) {
      return [
        'NON-DISCLOSURE & NON-CIRCUMVENTION AGREEMENT (NDA)',
        'Immobilier Himalaya Real Estate Corp. — Licensed Real Estate Agency (OACIQ)',
        `Date: ${todayStr}`,
        '',
        `SUBJECT PROPERTY / ASSET: ${assetLabel}`,
        `LISTING BROKER: ${broker?.name || ''} | Tel: ${broker?.phone || ''} | Email: ${broker?.email || ''}`,
        `PROSPECTIVE BUYER: ${buyerLine}`,
        `BUYER CONTACT: ${buyerEmail || '__________________'} | ${buyerPhone || '__________________'}`,
        coBrokerName ? `COLLABORATING BROKER: ${coBrokerName}` : null,
        proofOfFunds ? `DECLARED DOWN PAYMENT / CAPACITY: ${proofOfFunds}` : null,
        '',
        '1. CONFIDENTIALITY: The Undersigned acknowledges that all financial statements, leases, client lists, operational records, and identity of the Subject Property provided by Immobilier Himalaya Real Estate Corp. are strictly confidential.',
        '2. NON-SOLICITATION: The Undersigned agrees not to contact employees, tenants, suppliers, or clients of the Subject Property without prior written consent from the Listing Broker.',
        '3. NON-CIRCUMVENTION (24 MONTHS): For a period of 24 months from the date hereof, the Undersigned agrees not to circumvent Immobilier Himalaya Real Estate Corp. in any direct or indirect transaction involving the Subject Property or its owners.',
        '4. PRIVACY (QUEBEC LAW 25): Personal information collected herein is used solely for buyer qualification and transaction follow-up.',
        '',
        'Buyer Signature: ___________________________    Date: _______________',
        `Listing Broker: ${broker?.name || '___________________________'}`
      ]
        .filter(Boolean)
        .join('\n');
    }

    return [
      'ENTENTE DE CONFIDENTIALITÉ ET DE NON-CONTOURNEMENT (NDA)',
      'Immobilier Himalaya Real Estate Corp. — Agence immobilière (OACIQ)',
      `Date : ${todayStr}`,
      '',
      `ACTIF / PROPRIÉTÉ VISÉE : ${assetLabel}`,
      `COURTIER INSCRIPTEUR : ${broker?.name || ''} | Tél. : ${broker?.phone || ''} | Courriel : ${broker?.email || ''}`,
      `ACHETEUR POTENTIEL : ${buyerLine}`,
      `COORDONNÉES ACHETEUR : ${buyerEmail || '__________________'} | ${buyerPhone || '__________________'}`,
      coBrokerName ? `COURTIER COLLABORATEUR : ${coBrokerName}` : null,
      proofOfFunds ? `CAPACITÉ / MISE DE FONDS DÉCLARÉE : ${proofOfFunds}` : null,
      '',
      '1. CONFIDENTIALITÉ STRICTE : Le soussigné reconnaît que tous les états financiers, baux, listes d’équipements, données d’exploitation et l’identité même de l’actif transmis par Immobilier Himalaya Real Estate Corp. sont strictement confidentiels et ne doivent être utilisés que pour l’évaluation d’une acquisition potentielle.',
      '2. NON-SOLLICITATION : Le soussigné s’engage à ne communiquer en aucun cas directement avec les employés, locataires, fournisseurs ou clients de l’entreprise/immeuble sans l’autorisation écrite préalable du courtier inscripteur.',
      '3. NON-CONTOURNEMENT (24 MOIS) : Pendant une durée de vingt-quatre (24) mois suivant la signature, le soussigné s’interdit de contourner Immobilier Himalaya Real Estate Corp. dans toute négociation directe ou indirecte avec les propriétaires de l’actif.',
      '4. LOI 25 (QUÉBEC) : Les renseignements recueillis servent uniquement à la qualification de l’acheteur et au suivi du dossier confidentiel.',
      '',
      'Signature de l’Acheteur : ___________________________    Date : _______________',
      `Courtier inscripteur : ${broker?.name || '___________________________'}`
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=900,height=950');
    if (!win) return;

    const html = `<!DOCTYPE html>
<html lang="${isEn ? 'en' : 'fr'}">
<head>
  <meta charset="UTF-8" />
  <title>NDA — ${escapeHtml(assetLabel)}</title>
  <style>
    @page { size: letter; margin: 16mm; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; color: #111114; margin: 0; line-height: 1.55; font-size: 13px; }
    .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #c8a45d; padding-bottom: 14px; margin-bottom: 18px; }
    .head img { height: 52px; }
    h1 { font-size: 17px; margin: 0; text-transform: uppercase; letter-spacing: 0.04em; color: #111114; }
    .sub { font-size: 11px; color: #7a602b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
    .box { background: #faf8f3; border: 1px solid #e2dac6; border-radius: 6px; padding: 12px 16px; margin-bottom: 16px; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px; font-size: 12.5px; }
    .clause { margin-bottom: 12px; text-align: justify; }
    .clause strong { color: #6d5422; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 30px; padding-top: 14px; border-top: 1px solid #ddd; }
    .line { border-bottom: 1px solid #222; height: 36px; margin-bottom: 6px; }
    .footer { margin-top: 24px; font-size: 10.5px; color: #666; text-align: center; border-top: 1px solid #eee; padding-top: 8px; }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <div class="sub">Immobilier Himalaya Real Estate Corp. • OACIQ</div>
      <h1>${isEn ? 'Non-Disclosure & Non-Circumvention Agreement (NDA)' : 'Entente de Confidentialité et de Non-Contournement (NDA)'}</h1>
      <div style="font-size:11.5px;color:#555;margin-top:3px;">${isEn ? 'Date:' : 'Date :'} ${escapeHtml(todayStr)}</div>
    </div>
    <img src="${window.location.origin}/gx/himalaya-immobilier-logo.png" alt="Himalaya" />
  </div>

  <div class="box">
    <div style="font-size:11px;font-weight:700;color:#7a602b;text-transform:uppercase;margin-bottom:6px;">
      ${isEn ? 'Asset & Parties Identification' : 'Identification de l’actif et des parties'}
    </div>
    <div class="row">
      <div style="grid-column: 1 / -1;"><strong>${isEn ? 'Subject Property:' : 'Actif visé :'}</strong> ${escapeHtml(assetLabel)}</div>
      <div><strong>${isEn ? 'Listing Broker:' : 'Courtier inscripteur :'}</strong> ${escapeHtml(broker?.name)}</div>
      <div><strong>${isEn ? 'Broker Contact:' : 'Coordonnées courtier :'}</strong> ${escapeHtml(broker?.phone)} • ${escapeHtml(broker?.email)}</div>
      <div><strong>${isEn ? 'Prospective Buyer:' : 'Acheteur potentiel :'}</strong> ${escapeHtml(buyerName || '____________________________')}</div>
      <div><strong>${isEn ? 'Company / Entity:' : 'Société / Groupe :'}</strong> ${escapeHtml(buyerCompany || '____________________________')}</div>
      <div><strong>${isEn ? 'Buyer Email / Tel:' : 'Courriel / Tél. acheteur :'}</strong> ${escapeHtml([buyerEmail, buyerPhone].filter(Boolean).join(' • ') || '____________________________')}</div>
      <div><strong>${isEn ? 'Collaborating Broker:' : 'Courtier collaborateur :'}</strong> ${escapeHtml(coBrokerName || 'Aucun / Direct')}</div>
      ${proofOfFunds ? `<div style="grid-column: 1 / -1;"><strong>${isEn ? 'Declared Capacity:' : 'Capacité financière déclarée :'}</strong> ${escapeHtml(proofOfFunds)}</div>` : ''}
    </div>
  </div>

  <div class="clause">
    <strong>${isEn ? '1. STRICT CONFIDENTIALITY:' : '1. CONFIDENTIALITÉ STRICTE :'}</strong>
    ${isEn
      ? 'The Undersigned acknowledges that all financial statements, leases, client lists, asset inventories, operational data, and the identity of the Subject Property disclosed by Immobilier Himalaya Real Estate Corp. are strictly confidential and shall be used solely for evaluating a bona fide acquisition.'
      : 'Le soussigné reconnaît que tous les états financiers, baux, listes d’équipements, données d’exploitation, documents corporatifs ainsi que l’identité même de l’actif transmis par Immobilier Himalaya Real Estate Corp. sont strictement confidentiels et ne doivent être utilisés qu’aux fins d’évaluation d’une acquisition potentielle.'}
  </div>

  <div class="clause">
    <strong>${isEn ? '2. NON-SOLICITATION:' : '2. NON-SOLLICITATION :'}</strong>
    ${isEn
      ? 'The Undersigned agrees not to visit the premises unannounced or contact employees, tenants, suppliers, lenders, or clients of the Subject Property without the prior written consent of the Listing Broker.'
      : 'Le soussigné s’engage à ne pas visiter les lieux sans autorisation ni communiquer directement ou indirectement avec les employés, locataires, fournisseurs, créanciers ou clients de l’entreprise ou de l’immeuble sans le consentement écrit préalable du courtier inscripteur.'}
  </div>

  <div class="clause">
    <strong>${isEn ? '3. NON-CIRCUMVENTION (24 MONTHS):' : '3. NON-CONTOURNEMENT (24 MOIS) :'}</strong>
    ${isEn
      ? 'For a period of twenty-four (24) months from the date of signing, the Undersigned agrees not to circumvent Immobilier Himalaya Real Estate Corp. in any direct or indirect transaction, lease, or partnership involving the Subject Property or its beneficial owners.'
      : 'Pendant une période de vingt-quatre (24) mois suivant la présente signature, le soussigné s’interdit de contourner Immobilier Himalaya Real Estate Corp. dans toute négociation, promesse d’achat, location ou entente directe ou indirecte avec les propriétaires de l’actif.'}
  </div>

  <div class="clause">
    <strong>${isEn ? '4. PRIVACY (QUEBEC LAW 25) & JURISDICTION:' : '4. PROTECTION DES RENSEIGNEMENTS (LOI 25) & JURIDICTION :'}</strong>
    ${isEn
      ? 'Personal information collected in this Agreement is used exclusively for buyer qualification and transaction compliance under OACIQ regulations. This Agreement is governed by the laws of the Province of Quebec.'
      : 'Les renseignements personnels recueillis aux présentes servent uniquement à la qualification de l’acheteur et à la tenue de dossier conforme aux règles de l’OACIQ (Loi 25). La présente entente est régie par les lois du Québec.'}
  </div>

  <div class="sigs">
    <div>
      <div class="line"></div>
      <strong>${isEn ? 'Signature of Prospective Buyer' : 'Signature de l’Acheteur potentiel'}</strong><br />
      <span style="font-size:11.5px;color:#555;">${escapeHtml(buyerName || (isEn ? 'Full Name & Title' : 'Nom complet et titre'))} • Date : ____ / ____ / 202_</span>
    </div>
    <div>
      <div class="line"></div>
      <strong>${isEn ? 'Listing Broker (Immobilier Himalaya)' : 'Courtier inscripteur (Immobilier Himalaya)'}</strong><br />
      <span style="font-size:11.5px;color:#555;">${escapeHtml(broker?.name)} • ${escapeHtml(broker?.phone)}</span>
    </div>
  </div>

  <div class="footer">
    Immobilier Himalaya Real Estate Corp. • 2000 av. McGill Collège, bureau 600, Montréal (QC) H3A 3H3 • 1 800 820-4828 • himalayacorp.com
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(buildPlainNdaText());
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2200);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      style={{ zIndex: 1200, padding: '24px 16px' }}
    >
      <div
        className="modal-panel"
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: '820px', padding: '26px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', paddingBottom: '14px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '18px' }}>
          <div>
            <div className="badge-gold" style={{ marginBottom: '4px' }}>
              <FileSignature size={12} /> DOCUMENT PRÊT À SIGNER
            </div>
            <h2 className="serif-title" style={{ fontSize: '1.6rem', fontWeight: 600 }}>
              Préparer une entente de confidentialité (NDA)
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Vous pouvez laisser les champs de l’acheteur vides pour qu’il signe à la main sur papier ou PDF.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setNdaLang(prev => (prev === 'FR' ? 'EN' : 'FR'))}
              className="btn-outline"
              style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            >
              Langue du document : <strong>{ndaLang}</strong>
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border-subtle)', color: '#fff', width: '34px', height: '34px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '16px' }}>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Mandat associé (Centris ou Hors-Centris)
            </label>
            <select
              className="form-control"
              value={selectedMls}
              onChange={e => setSelectedMls(e.target.value)}
            >
              <option value="">— Saisie libre / Actif confidentiel personnalisé —</option>
              {allDeals.map(d => (
                <option key={d.id || d.mls_number} value={d.mls_number}>
                  [{d.mls_number}] {d.title} ({d.city})
                </option>
              ))}
            </select>
          </div>

          {!selectedMls && (
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                Désignation personnalisée de l’actif
              </label>
              <input
                type="text"
                className="form-control"
                value={customAssetTitle}
                onChange={e => setCustomAssetTitle(e.target.value)}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Nom de l’acheteur (optionnel)
            </label>
            <input type="text" className="form-control" placeholder="Laisser vide pour signature manuelle" value={buyerName} onChange={e => setBuyerName(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Compagnie / Groupe (optionnel)
            </label>
            <input type="text" className="form-control" value={buyerCompany} onChange={e => setBuyerCompany(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Courriel acheteur (optionnel)
            </label>
            <input type="email" className="form-control" value={buyerEmail} onChange={e => setBuyerEmail(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Téléphone acheteur (optionnel)
            </label>
            <input type="text" className="form-control" value={buyerPhone} onChange={e => setBuyerPhone(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Courtier collaborateur (optionnel)
            </label>
            <input type="text" className="form-control" value={coBrokerName} onChange={e => setCoBrokerName(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Mise de fonds déclarée (optionnel)
            </label>
            <input type="text" className="form-control" placeholder="ex. 1 200 000 $ disponibles" value={proofOfFunds} onChange={e => setProofOfFunds(e.target.value)} />
          </div>
        </div>

        <div style={{ background: '#09090b', border: '1px solid var(--border-subtle)', borderRadius: '8px', padding: '14px', maxHeight: '220px', overflowY: 'auto', fontSize: '0.78rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.55, marginBottom: '18px' }}>
          {buildPlainNdaText()}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" onClick={handleCopy} className="btn-outline">
            {copiedText ? <Check size={14} color="#6ee7b7" /> : <Copy size={14} />}
            {copiedText ? 'Texte copié !' : 'Copier le texte'}
          </button>
          <button type="button" onClick={handlePrintPdf} className="btn-gold">
            <Printer size={15} /> Imprimer / Enregistrer en PDF
          </button>
        </div>
      </div>
    </div>
  );
}
