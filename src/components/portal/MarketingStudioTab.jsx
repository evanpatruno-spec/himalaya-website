import React, { useState, useEffect, useRef, useMemo } from 'react';
import QRCode from 'qrcode';
import { Sparkles, Download, Copy, Check, QrCode, Mail, Image as ImageIcon } from 'lucide-react';
import { INITIAL_HIMALAYA_BROKERS } from '../../data/brokersData';
import { getBrokerUrlPath, getPropertyUrlPath } from '../../utils/seoRouter';

const FORMAT_OPTIONS = [
  { id: 'square', label: 'Carré Instagram / Facebook (1080×1080)', width: 1080, height: 1080 },
  { id: 'story', label: 'Story Verticale / Reels (1080×1920)', width: 1080, height: 1920 },
  { id: 'linkedin', label: 'Bannière LinkedIn (1200×627)', width: 1200, height: 627 }
];

const RIBBON_OPTIONS = [
  'NOUVELLE INSCRIPTION',
  'HORS-CENTRIS CONFIDENTIEL',
  'OPPORTUNITÉ COMMERCIALE',
  'VENDU PAR HIMALAYA',
  'BAISSE DE PRIX',
  'À LOUER'
];

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(ctx, img, x, y, w, h) {
  if (!img || !img.width || !img.height) return;
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

export default function MarketingStudioTab({ broker, allDeals = [], preselectedDeal = null, notify }) {
  const [subTab, setSubTab] = useState('poster'); // 'poster' | 'signature' | 'qr'

  const officialBroker = useMemo(() => {
    return (
      INITIAL_HIMALAYA_BROKERS.find(
        b => b.id === broker?.id || b.email.toLowerCase() === String(broker?.email || '').toLowerCase()
      ) || {}
    );
  }, [broker]);

  // --- 1. GÉNÉRATEUR D'AFFICHES ---
  const [selectedMls, setSelectedMls] = useState(preselectedDeal?.mls_number || allDeals[0]?.mls_number || '');
  const [formatId, setFormatId] = useState('square');
  const [ribbon, setRibbon] = useState(preselectedDeal?.is_off_market ? 'HORS-CENTRIS CONFIDENTIEL' : 'NOUVELLE INSCRIPTION');
  const [photoIdx, setPhotoIdx] = useState(0);
  const [showPrice, setShowPrice] = useState(true);
  const [renderingPoster, setRenderingPoster] = useState(false);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (preselectedDeal?.mls_number) {
      setSelectedMls(preselectedDeal.mls_number);
      setPhotoIdx(0);
      if (preselectedDeal.is_off_market) setRibbon('HORS-CENTRIS CONFIDENTIEL');
      setSubTab('poster');
    }
  }, [preselectedDeal]);

  const activeDeal = useMemo(() => {
    return allDeals.find(d => String(d.mls_number) === String(selectedMls)) || allDeals[0] || null;
  }, [allDeals, selectedMls]);

  const dealPhotos = useMemo(() => {
    if (!activeDeal) return [];
    const list = Array.isArray(activeDeal.photos) && activeDeal.photos.length > 0 ? activeDeal.photos : [activeDeal.main_photo];
    return list.filter(Boolean);
  }, [activeDeal]);

  const activeFormat = FORMAT_OPTIONS.find(f => f.id === formatId) || FORMAT_OPTIONS[0];

  useEffect(() => {
    if (subTab !== 'poster' || !canvasRef.current || !activeDeal) return;
    let cancelled = false;

    const renderPoster = async () => {
      setRenderingPoster(true);
      const canvas = canvasRef.current;
      const W = activeFormat.width;
      const H = activeFormat.height;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      const photoUrl = dealPhotos[photoIdx] || dealPhotos[0] || '';
      const [propImg, logoImg, brokerImg] = await Promise.all([
        loadImageSafe(photoUrl),
        loadImageSafe('/gx/himalaya-immobilier-logo-dark.svg').then(r => r || loadImageSafe('/gx/himalaya-immobilier-logo.png')),
        loadImageSafe(broker?.photo || officialBroker.photo || '/gx/00/defaut_courtier.jpg')
      ]);

      if (cancelled) return;

      // Fond noir profond
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, W, H);

      const isLinkedIn = formatId === 'linkedin';
      const isStory = formatId === 'story';
      const footerH = isLinkedIn ? 148 : isStory ? 340 : 250;
      const photoH = H - footerH;

      // Photo propriété
      if (propImg) {
        drawCoverImage(ctx, propImg, 0, 0, W, photoH);
      } else {
        ctx.fillStyle = '#18181b';
        ctx.fillRect(0, 0, W, photoH);
      }

      // Dégradé sombre haut & bas pour lisibilité
      const topGrad = ctx.createLinearGradient(0, 0, 0, photoH * 0.35);
      topGrad.addColorStop(0, 'rgba(9,9,11,0.82)');
      topGrad.addColorStop(1, 'rgba(9,9,11,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, W, photoH * 0.35);

      const botGrad = ctx.createLinearGradient(0, photoH * 0.42, 0, photoH);
      botGrad.addColorStop(0, 'rgba(9,9,11,0)');
      botGrad.addColorStop(1, 'rgba(9,9,11,0.96)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, photoH * 0.42, W, photoH * 0.58);

      // Cadre Or fin
      ctx.strokeStyle = '#c8a45d';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, W - 36, H - 36);

      // Logo en haut à gauche
      const pad = isLinkedIn ? 42 : 52;
      if (logoImg) {
        const logoH = isLinkedIn ? 54 : isStory ? 86 : 68;
        const logoW = (logoImg.width / Math.max(1, logoImg.height)) * logoH;
        ctx.drawImage(logoImg, pad, 36, logoW, logoH);
      }

      // Bandeau (NOUVELLE INSCRIPTION / HORS-CENTRIS...) en haut à droite
      ctx.font = `700 ${isLinkedIn ? 18 : 22}px "Segoe UI", sans-serif`;
      const ribText = ribbon.toUpperCase();
      const ribW = ctx.measureText(ribText).width + 38;
      const ribH = isLinkedIn ? 38 : 44;
      const ribX = W - pad - ribW;
      const ribY = 44;
      ctx.fillStyle = '#c8a45d';
      ctx.fillRect(ribX, ribY, ribW, ribH);
      ctx.fillStyle = '#09090b';
      ctx.textBaseline = 'middle';
      ctx.fillText(ribText, ribX + 19, ribY + ribH / 2 + 1);

      // Bloc titre + localisation + prix en bas de la photo
      const textBottomY = photoH - (isLinkedIn ? 24 : 36);
      if (showPrice && activeDeal.price_raw) {
        ctx.font = `700 ${isLinkedIn ? 38 : isStory ? 54 : 46}px Georgia, serif`;
        ctx.fillStyle = '#e3c485';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(activeDeal.price_raw, pad, textBottomY);
      }

      const locY = showPrice && activeDeal.price_raw ? textBottomY - (isLinkedIn ? 44 : 58) : textBottomY;
      ctx.font = `600 ${isLinkedIn ? 20 : 25}px "Segoe UI", sans-serif`;
      ctx.fillStyle = '#d4d4d8';
      const locStr = `${activeDeal.city || ''}${activeDeal.region ? ` (${activeDeal.region})` : ''} • ${activeDeal.category || ''}`;
      ctx.fillText(locStr, pad, locY);

      ctx.font = `700 ${isLinkedIn ? 34 : isStory ? 48 : 40}px Georgia, serif`;
      ctx.fillStyle = '#ffffff';
      const titleLines = wrapTextLines(ctx, activeDeal.title || '', W - pad * 2, 2);
      const lineStep = isLinkedIn ? 40 : 48;
      titleLines.forEach((line, i) => {
        const yPos = locY - 34 - (titleLines.length - 1 - i) * lineStep;
        ctx.fillText(line, pad, yPos);
      });

      // Barre Or de séparation du pied de carte
      ctx.fillStyle = '#c8a45d';
      ctx.fillRect(18, photoH, W - 36, 2);

      // Pied : portrait + nom + titre + téléphone + mention OACIQ
      const fY = photoH + 22;
      const portraitW = isLinkedIn ? 76 : isStory ? 130 : 106;
      const portraitH = isLinkedIn ? 98 : isStory ? 166 : 138;
      if (brokerImg) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(pad, fY, portraitW, portraitH);
        ctx.clip();
        drawCoverImage(ctx, brokerImg, pad, fY, portraitW, portraitH);
        ctx.restore();
        ctx.strokeStyle = '#c8a45d';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, fY, portraitW, portraitH);
      }

      const infoX = pad + portraitW + 24;
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${isLinkedIn ? 28 : isStory ? 38 : 32}px Georgia, serif`;
      ctx.fillText(broker?.name || officialBroker.name || 'Courtier Himalaya', infoX, fY + 6);

      ctx.fillStyle = '#c8a45d';
      ctx.font = `600 ${isLinkedIn ? 17 : 21}px "Segoe UI", sans-serif`;
      ctx.fillText(officialBroker.shortTitle || 'Courtier immobilier • Immobilier Himalaya', infoX, fY + (isLinkedIn ? 42 : 52));

      ctx.fillStyle = '#e4e4e7';
      ctx.font = `700 ${isLinkedIn ? 22 : 28}px "Segoe UI", sans-serif`;
      const phoneStr = broker?.phone || officialBroker.phone || '1 800 820-4828';
      const emailStr = broker?.email || officialBroker.email || 'info@himalayacorp.com';
      ctx.fillText(`${phoneStr}  •  ${emailStr}`, infoX, fY + (isLinkedIn ? 68 : 88));

      ctx.fillStyle = '#a1a1aa';
      ctx.font = `500 ${isLinkedIn ? 14 : 17}px "Segoe UI", sans-serif`;
      ctx.fillText('Immobilier Himalaya Real Estate Corp. — Agence immobilière (OACIQ) • himalayacorp.com', infoX, H - (isLinkedIn ? 42 : 56));

      setRenderingPoster(false);
    };

    renderPoster();
    return () => { cancelled = true; };
  }, [subTab, activeDeal, activeFormat, formatId, ribbon, photoIdx, showPrice, dealPhotos, broker, officialBroker]);

  const handleDownloadPoster = () => {
    if (!canvasRef.current || !activeDeal) return;
    try {
      const url = canvasRef.current.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `Himalaya_${activeDeal.mls_number || 'affiche'}_${formatId}.png`;
      a.click();
    } catch {
      notify('Impossible d’exporter cette image depuis le navigateur (restriction CORS sur la photo source). Essayez une autre photo.', 'error');
    }
  };

  // --- 2. SIGNATURE COURRIEL HTML ---
  const [sigName, setSigName] = useState(broker?.name || officialBroker.name || '');
  const [sigTitle, setSigTitle] = useState(officialBroker.shortTitle || 'Courtier immobilier • Immobilier Himalaya');
  const [sigPhone, setSigPhone] = useState(broker?.phone || officialBroker.phone || '');
  const [sigEmail, setSigEmail] = useState(broker?.email || officialBroker.email || '');
  const [sigWebsite, setSigWebsite] = useState(officialBroker.website || `${window.location.origin}${getBrokerUrlPath({ id: broker?.id, name: broker?.name })}`);
  const [copiedSig, setCopiedSig] = useState('');

  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'https://himalaya-website-six.vercel.app';
  const portraitAbs = `${originUrl}${broker?.photo || officialBroker.photo || '/gx/00/defaut_courtier.jpg'}`;
  const logoAbs = `${originUrl}/gx/himalaya-immobilier-logo.png`;

  const signatureHtml = `
<table cellpadding="0" cellspacing="0" border="0" style="font-family: 'Segoe UI', Arial, sans-serif; color: #18181b; border-collapse: collapse; max-width: 580px;">
  <tr>
    <td style="padding-right: 16px; vertical-align: top;">
      <img src="${portraitAbs}" alt="${sigName}" width="76" style="width: 76px; height: auto; border-radius: 6px; border: 2px solid #c8a45d; display: block;" />
    </td>
    <td style="border-left: 2px solid #c8a45d; padding-left: 16px; vertical-align: top;">
      <div style="font-size: 17px; font-weight: 700; color: #09090b; margin-bottom: 2px;">${sigName}</div>
      <div style="font-size: 12px; font-weight: 600; color: #8f6f2e; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">${sigTitle}</div>
      <div style="font-size: 12.5px; color: #3f3f46; line-height: 1.55;">
        <strong>Immobilier Himalaya Real Estate Corp.</strong> • Agence immobilière (OACIQ)<br/>
        Tél. : <a href="tel:${sigPhone.replace(/[^\d+]/g, '')}" style="color: #09090b; text-decoration: none; font-weight: 600;">${sigPhone}</a> &nbsp;|&nbsp; Bureau : 1 800 820-4828<br/>
        Courriel : <a href="mailto:${sigEmail}" style="color: #8f6f2e; text-decoration: none;">${sigEmail}</a><br/>
        Web : <a href="${sigWebsite}" style="color: #8f6f2e; text-decoration: underline;">${sigWebsite}</a>
      </div>
      <div style="margin-top: 8px;">
        <img src="${logoAbs}" alt="Immobilier Himalaya" height="28" style="height: 28px; width: auto; display: block;" />
      </div>
    </td>
  </tr>
</table>`.trim();

  const handleCopySignature = async (mode) => {
    try {
      if (mode === 'rich' && window.ClipboardItem && navigator.clipboard?.write) {
        const htmlBlob = new Blob([signatureHtml], { type: 'text/html' });
        const textBlob = new Blob([`${sigName}\n${sigTitle}\nImmobilier Himalaya Real Estate Corp.\n${sigPhone} | ${sigEmail}\n${sigWebsite}`], { type: 'text/plain' });
        await navigator.clipboard.write([new window.ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob })]);
      } else {
        await navigator.clipboard.writeText(signatureHtml);
      }
      setCopiedSig(mode);
      setTimeout(() => setCopiedSig(''), 2200);
    } catch {
      await navigator.clipboard.writeText(signatureHtml);
      setCopiedSig(mode);
      setTimeout(() => setCopiedSig(''), 2200);
    }
  };

  // --- 3. QR CODE & VCARD ---
  const [qrTarget, setQrTarget] = useState('broker'); // 'broker' | 'deal'
  const [qrMls, setQrMls] = useState(allDeals[0]?.mls_number || '');
  const [qrDataUrl, setQrDataUrl] = useState('');

  const qrUrlString = useMemo(() => {
    if (qrTarget === 'deal') {
      const d = allDeals.find(x => String(x.mls_number) === String(qrMls));
      if (d) return `${originUrl}${getPropertyUrlPath(d)}`;
    }
    return `${originUrl}${getBrokerUrlPath({ id: broker?.id, name: broker?.name })}`;
  }, [qrTarget, qrMls, allDeals, originUrl, broker]);

  useEffect(() => {
    if (subTab !== 'qr') return;
    QRCode.toDataURL(qrUrlString, {
      width: 640,
      margin: 2,
      color: { dark: '#09090b', light: '#ffffff' }
    })
      .then(url => setQrDataUrl(url))
      .catch(() => {});
  }, [subTab, qrUrlString]);

  const handleDownloadVcf = () => {
    const parts = String(broker?.name || 'Courtier Himalaya').trim().split(/\s+/);
    const first = parts[0] || '';
    const last = parts.slice(1).join(' ') || '';
    const vcf = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${last};${first};;;`,
      `FN:${broker?.name || ''}`,
      'ORG:Immobilier Himalaya Real Estate Corp.',
      `TITLE:${officialBroker.shortTitle || 'Courtier immobilier'}`,
      `TEL;TYPE=CELL:${broker?.phone || ''}`,
      `EMAIL:${broker?.email || ''}`,
      `URL:${originUrl}${getBrokerUrlPath({ id: broker?.id, name: broker?.name })}`,
      'END:VCARD'
    ].join('\r\n');

    const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(broker?.id || 'himalaya')}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 className="serif-title" style={{ fontSize: '1.75rem', fontWeight: 600 }}>
          Affiches, Signature courriel &amp; Code QR
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Des outils simples pour publier vos propriétés sur les réseaux sociaux et personnaliser vos courriels.
        </p>
      </div>

      {/* Sous-onglets simples */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '22px' }}>
        {[
          { id: 'poster', icon: Sparkles, label: 'Créer une affiche' },
          { id: 'signature', icon: Mail, label: 'Ma signature courriel' },
          { id: 'qr', icon: QrCode, label: 'Code QR & Fiche téléphone' }
        ].map(t => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={active ? 'btn-gold' : 'btn-outline'}
              style={{ padding: '9px 15px', fontSize: '0.86rem' }}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Mode d'emploi en 3 étapes */}
      <div style={{ background: 'rgba(200,164,93,0.07)', border: '1px solid rgba(200,164,93,0.3)', borderRadius: '10px', padding: '12px 16px', marginBottom: '20px', fontSize: '0.86rem', color: 'var(--gold-light)' }}>
        {subTab === 'poster' && (
          <><strong>Comment faire en 3 étapes :</strong> 1. Choisissez votre propriété → 2. Choisissez le format (Facebook, Story ou LinkedIn) → 3. Cliquez sur <strong>Télécharger l’image</strong>.</>
        )}
        {subTab === 'signature' && (
          <><strong>Comment faire en 3 étapes :</strong> 1. Vérifiez vos infos → 2. Cliquez sur <strong>Copier la signature</strong> → 3. Ouvrez vos paramètres Gmail ou Outlook et faites <strong>Coller (Ctrl+V)</strong>.</>
        )}
        {subTab === 'qr' && (
          <><strong>Comment faire en 3 étapes :</strong> 1. Choisissez votre page courtier ou une propriété → 2. Téléchargez le Code QR → 3. Ajoutez-le sur vos pancartes ou dépliants (ou partagez votre fiche contact par téléphone).</>
        )}
      </div>

      {/* SOUS-ONGLET 1 : AFFICHES PROMO */}
      {subTab === 'poster' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', alignItems: 'start' }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                Propriété (Centris ou Hors-Centris)
              </label>
              <select
                className="form-control"
                value={selectedMls}
                onChange={e => { setSelectedMls(e.target.value); setPhotoIdx(0); }}
              >
                {allDeals.map(d => (
                  <option key={d.id || d.mls_number} value={d.mls_number}>
                    [{d.mls_number}] {d.title} ({d.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                Format de publication
              </label>
              <select className="form-control" value={formatId} onChange={e => setFormatId(e.target.value)}>
                {FORMAT_OPTIONS.map(f => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                Bandeau d’accroche
              </label>
              <select className="form-control" value={ribbon} onChange={e => setRibbon(e.target.value)}>
                {RIBBON_OPTIONS.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            {dealPhotos.length > 1 && (
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  <ImageIcon size={13} color="var(--gold)" /> Photo utilisée sur l’affiche
                </label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {dealPhotos.slice(0, 8).map((url, idx) => (
                    <img
                      key={`${url}-${idx}`}
                      src={url}
                      alt={`Choix ${idx + 1}`}
                      onClick={() => setPhotoIdx(idx)}
                      style={{
                        width: '56px',
                        height: '42px',
                        objectFit: 'cover',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        border: photoIdx === idx ? '2px solid var(--gold)' : '1px solid var(--border-subtle)',
                        opacity: photoIdx === idx ? 1 : 0.6
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={showPrice} onChange={e => setShowPrice(e.target.checked)} />
              Afficher le prix sur l’affiche
            </label>

            <button type="button" onClick={handleDownloadPoster} disabled={renderingPoster} className="btn-gold" style={{ width: '100%', justifyContent: 'center' }}>
              <Download size={15} /> {renderingPoster ? 'Création en cours...' : 'Télécharger l’image'}
            </button>
          </div>

          <div style={{ background: '#050507', border: '1px solid var(--border-gold)', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
            <canvas
              ref={canvasRef}
              style={{ maxWidth: '100%', maxHeight: '540px', width: 'auto', height: 'auto', borderRadius: '6px', display: 'inline-block' }}
            />
          </div>
        </div>
      )}

      {/* SOUS-ONGLET 2 : SIGNATURE COURRIEL */}
      {subTab === 'signature' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', alignItems: 'start' }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input type="text" className="form-control" placeholder="Nom complet" value={sigName} onChange={e => setSigName(e.target.value)} />
            <input type="text" className="form-control" placeholder="Titre OACIQ" value={sigTitle} onChange={e => setSigTitle(e.target.value)} />
            <input type="text" className="form-control" placeholder="Téléphone direct" value={sigPhone} onChange={e => setSigPhone(e.target.value)} />
            <input type="email" className="form-control" placeholder="Courriel" value={sigEmail} onChange={e => setSigEmail(e.target.value)} />
            <input type="url" className="form-control" placeholder="Lien web personnel / fiche" value={sigWebsite} onChange={e => setSigWebsite(e.target.value)} />

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
              <button type="button" onClick={() => handleCopySignature('rich')} className="btn-gold" style={{ flex: 1, justifyContent: 'center' }}>
                {copiedSig === 'rich' ? <Check size={14} /> : <Copy size={14} />}
                {copiedSig === 'rich' ? 'Copiée ! Collez dans Gmail/Outlook' : 'Copier la signature (prête à coller)'}
              </button>
              <button type="button" onClick={() => handleCopySignature('html')} className="btn-outline">
                {copiedSig === 'html' ? 'Code HTML copié' : 'Copier HTML'}
              </button>
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid var(--border-gold)', borderRadius: '12px', padding: '24px' }}>
            <div style={{ fontSize: '0.72rem', color: '#71717a', textTransform: 'uppercase', marginBottom: '12px', fontWeight: 700 }}>
              Aperçu dans Gmail / Outlook (Fond blanc)
            </div>
            <div dangerouslySetInnerHTML={{ __html: signatureHtml }} />
          </div>
        </div>
      )}

      {/* SOUS-ONGLET 3 : QR CODE & VCARD */}
      {subTab === 'qr' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', alignItems: 'start' }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                Destination du QR Code
              </label>
              <select className="form-control" value={qrTarget} onChange={e => setQrTarget(e.target.value)}>
                <option value="broker">Ma fiche officielle courtier Himalaya</option>
                <option value="deal">Un mandat spécifique (idéal pour pancarte / flyer)</option>
              </select>
            </div>

            {qrTarget === 'deal' && (
              <select className="form-control" value={qrMls} onChange={e => setQrMls(e.target.value)}>
                {allDeals.map(d => (
                  <option key={d.id || d.mls_number} value={d.mls_number}>
                    [{d.mls_number}] {d.title}
                  </option>
                ))}
              </select>
            )}

            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', wordBreak: 'break-all', background: '#09090b', padding: '10px', borderRadius: '6px' }}>
              {qrUrlString}
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {qrDataUrl && (
                <a href={qrDataUrl} download={`QR_Himalaya_${qrTarget === 'deal' ? qrMls : broker?.id}.png`} className="btn-gold" style={{ flex: 1, justifyContent: 'center' }}>
                  <Download size={14} /> Télécharger le Code QR
                </a>
              )}
              <button type="button" onClick={handleDownloadVcf} className="btn-outline" style={{ flex: 1, justifyContent: 'center' }}>
                <Download size={14} /> Télécharger ma fiche contact téléphone
              </button>
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid var(--border-gold)', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
            {qrDataUrl && (
              <img src={qrDataUrl} alt="QR Code Himalaya" style={{ width: '240px', height: '240px', display: 'inline-block' }} />
            )}
            <div style={{ marginTop: '10px', color: '#09090b', fontWeight: 700, fontSize: '0.9rem' }}>
              {qrTarget === 'deal' ? 'Scannez pour voir la fiche complète' : `Fiche officielle — ${broker?.name}`}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
