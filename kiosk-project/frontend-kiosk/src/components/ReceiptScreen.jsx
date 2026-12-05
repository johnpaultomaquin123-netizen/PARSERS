import React, { useMemo } from 'react';

const FONT = "'Montserrat', Arial, sans-serif";

// ---------- Themes (shared by the on-screen card AND the print/download canvas) ----------

const THEMES = {
  wallet: {
    pageBg: '#faf6f6',
    accent: '#a91b1b',
    cardBorder: '#f0e4e4',
    badgeBg: '#fdeaea',
    badgeText: '#9e0f0f',
    badgeLabel: 'Wallet Receipt · Paid',
    title: '#a91b1b',
    heading: 'THANK YOU FOR PURCHASING PARSERS MERCHANDISE',
    blurb: 'Paid via Student Wallet. Present this receipt at the Parsers Office to claim your items.',
    dash: '#e2d5d5',
    boxBg: '#fcf8f8',
    boxBorder: null,
    rowBorder: '#f0e6e6',
    discountBorder: '#e5d2d2',
    method: 'Wallet',
    totalLabel: 'Total Paid',
    totalColor: '#5b0909',
    codeLabel: 'YOUR CODE NUMBER IS',
    actionColor: '#6b0f0f',
    actionBg: '#fdeeee',
    homeBg: '#a91b1b',
    homeShadow: 'rgba(169,27,27,0.3)',
  },
  cash: {
    pageBg: '#fdfaf3',
    accent: '#b45309',
    cardBorder: '#f0e6d2',
    badgeBg: '#fef3c7',
    badgeText: '#92400e',
    badgeLabel: 'Cash Slip · Pay at Office',
    title: '#92400e',
    heading: 'CASH ORDER RESERVED — PARSERS MERCHANDISE',
    blurb:
      'Please bring cash to the Parsers Office and show this slip to complete payment and claim your order.',
    dash: '#e5d8be',
    boxBg: '#fffbeb',
    boxBorder: '#fde68a',
    rowBorder: '#fef08a',
    discountBorder: '#fde68a',
    method: 'Cash',
    totalLabel: 'Total Due (Cash)',
    totalColor: '#92400e',
    codeLabel: 'YOUR CLAIM CODE IS',
    actionColor: '#92400e',
    actionBg: '#fef3c7',
    homeBg: '#92400e',
    homeShadow: 'rgba(146,64,14,0.28)',
  },
};

const BAR_HEIGHT = 68;
const BAR_VIEW_HEIGHT = 72;

// Encodes each character into varied bar widths & spaces, then centers the bars inside the SVG
const buildBarcodeBars = (value) => {
  const text = String(value || 'PARSERS');
  const rawBars = [];
  let x = 0;

  rawBars.push({ x, width: 3.2, height: BAR_HEIGHT });
  x += 5.2;
  rawBars.push({ x, width: 1.6, height: BAR_HEIGHT });
  x += 4.2;

  for (let i = 0; i < text.length; i += 1) {
    const codePoint = text.charCodeAt(i);
    const seed = codePoint * 31 + (i + 1) * 17;

    const w1 = ((seed % 3) + 1) * 1.3;
    const g1 = (((seed >> 2) % 3) + 1) * 1.2;
    const w2 = (((seed >> 4) % 3) + 1) * 1.3;
    const g2 = (((seed >> 6) % 2) + 1) * 1.4;
    const w3 = (((seed >> 8) % 2) + 1) * 1.5;
    const g3 = (((seed >> 3) % 2) + 1) * 1.3;

    rawBars.push({ x, width: w1, height: BAR_HEIGHT });
    x += w1 + g1;
    rawBars.push({ x, width: w2, height: BAR_HEIGHT });
    x += w2 + g2;
    rawBars.push({ x, width: w3, height: BAR_HEIGHT });
    x += w3 + g3;
  }

  rawBars.push({ x, width: 1.6, height: BAR_HEIGHT });
  x += 3.6;
  rawBars.push({ x, width: 3.2, height: BAR_HEIGHT });

  const contentWidth = x + 3.2;
  const padding = 20;
  const totalWidth = Math.max(280, Math.ceil(contentWidth + padding * 2));
  const offsetX = (totalWidth - contentWidth) / 2;

  const bars = rawBars.map((bar) => ({
    x: Number((bar.x + offsetX).toFixed(2)),
    width: Number(bar.width.toFixed(2)),
    height: bar.height,
  }));

  return { bars, totalWidth };
};

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getQty = (item) => Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1);

// ---------- Print & download: draws the SAME card as on screen (all items, no buttons) ----------

const CARD_W = 450;
const MARGIN = 16;
const PAD_X = 36;
const PAD_TOP = 32;
const PAD_BOTTOM = 32;
const SCALE = 2;

const roundRectPath = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const buildReceiptCanvas = (receipt) => {
  const {
    isCash,
    codeNumber,
    items,
    schoolId,
    formattedDate,
    hasDiscount,
    voucherLabel,
    discountAmount,
    totalPaid,
    bars,
    totalWidth,
  } = receipt;

  const theme = isCash ? THEMES.cash : THEMES.wallet;
  const contentLeft = MARGIN + 1 + PAD_X;
  const contentW = CARD_W - 2 - PAD_X * 2;
  const cx = MARGIN + CARD_W / 2;

  // Draws the card. Returns the y of the card's bottom edge.
  // `frameHeight` is only known after a first measuring pass.
  const paint = (ctx, frameHeight) => {
    const setFont = (size, weight = 400, ls = 0) => {
      ctx.font = `${weight} ${size}px ${FONT}`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${ls}px`;
    };

    const wrap = (text, maxWidth) => {
      const lines = [];
      let line = '';
      String(text || '')
        .split(' ')
        .forEach((word) => {
          const next = line ? `${line} ${word}` : word;
          if (line && ctx.measureText(next).width > maxWidth) {
            lines.push(line);
            line = word;
          } else {
            line = next;
          }
        });
      lines.push(line);
      return lines;
    };

    const text = (str, x, y, lineH, align, color) => {
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(str, x, y + lineH / 2);
    };

    const hLine = (x1, x2, yy, color, dashed) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.setLineDash(dashed ? [4, 3] : []);
      ctx.beginPath();
      ctx.moveTo(x1, yy + 0.5);
      ctx.lineTo(x2, yy + 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // Card frame (drawn only on the second pass)
    if (frameHeight) {
      ctx.save();
      roundRectPath(ctx, MARGIN, MARGIN, CARD_W, frameHeight - MARGIN, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = theme.accent;
      ctx.fillRect(MARGIN, MARGIN, CARD_W, 5);
      ctx.restore();

      roundRectPath(ctx, MARGIN + 0.5, MARGIN + 0.5, CARD_W - 1, frameHeight - MARGIN - 1, 16);
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();
      // re-draw top accent over the border for a clean edge
      ctx.save();
      roundRectPath(ctx, MARGIN, MARGIN, CARD_W, frameHeight - MARGIN, 16);
      ctx.clip();
      ctx.fillStyle = theme.accent;
      ctx.fillRect(MARGIN, MARGIN, CARD_W, 5);
      ctx.restore();
    }

    let y = MARGIN + 5 + PAD_TOP;

    // Badge
    setFont(11.52, 800, 0.6);
    const badgeLabel = theme.badgeLabel.toUpperCase();
    const badgeTextW = ctx.measureText(badgeLabel).width;
    const pillW = badgeTextW + 24;
    const pillH = 21;
    roundRectPath(ctx, cx - pillW / 2, y, pillW, pillH, pillH / 2);
    ctx.fillStyle = theme.badgeBg;
    ctx.fill();
    text(badgeLabel, cx, y, pillH, 'center', theme.badgeText);
    y += pillH + 10.4;

    // Heading
    y += 17.28;
    setFont(17.28, 800);
    wrap(theme.heading, contentW).forEach((line) => {
      text(line, cx, y, 21.6, 'center', theme.title);
      y += 21.6;
    });
    y += 13.44;

    // Blurb
    setFont(13.44, 400);
    wrap(theme.blurb, contentW).forEach((line) => {
      text(line, cx, y, 18.8, 'center', '#666666');
      y += 18.8;
    });
    y += 19.2;

    // ID + date row
    setFont(12, 400);
    text(schoolId ? `ID: ${schoolId}` : 'Kiosk Order', contentLeft, y, 14.5, 'left', '#777777');
    text(formattedDate, contentLeft + contentW, y, 14.5, 'right', '#777777');
    y += 14.5 + 9.6;
    hLine(contentLeft, contentLeft + contentW, y, theme.dash, true);
    y += 1 + 13.6;

    // Items box
    if (items.length > 0) {
      const boxPadX = 14.4;
      const boxPadY = 12;
      const bw = theme.boxBorder ? 1 : 0;
      const innerW = contentW - boxPadX * 2 - bw * 2;
      const rowL = 15.6;
      const gapPriceName = 8;

      // Pre-compute rows so the background box can be drawn first.
      const rows = items.map((item) => {
        const qty = getQty(item);
        const priceStr = formatPeso(Number(item.price || 0) * qty);
        setFont(12.8, 400);
        const priceW = ctx.measureText(priceStr).width;
        setFont(12.8, 600);
        const lines = wrap(`${item.name} × ${qty}`, Math.max(60, innerW - priceW - gapPriceName));
        return { lines, priceStr, h: lines.length * rowL + 8 + 1 };
      });

      let discountLines = null;
      let discountStr = '';
      let discountH = 0;
      if (hasDiscount) {
        discountStr = `-${formatPeso(discountAmount)}`;
        setFont(12.8, 700);
        const dw = ctx.measureText(discountStr).width;
        discountLines = wrap(
          `Discount${voucherLabel ? ` (${voucherLabel})` : ''}`,
          Math.max(60, innerW - dw - gapPriceName)
        );
        discountH = discountLines.length * rowL + 11.2 + 1;
      }

      const rowsH = rows.reduce((s, r) => s + r.h, 0);
      const methodH = 5.6 + rowL;
      const totalH = 5.6 + 4 + 1 + rowL;
      const boxH = bw * 2 + boxPadY * 2 + rowsH + discountH + methodH + totalH;

      roundRectPath(ctx, contentLeft, y, contentW, boxH, 10);
      ctx.fillStyle = theme.boxBg;
      ctx.fill();
      if (theme.boxBorder) {
        roundRectPath(ctx, contentLeft + 0.5, y + 0.5, contentW - 1, boxH - 1, 10);
        ctx.strokeStyle = theme.boxBorder;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const bx1 = contentLeft + bw + boxPadX;
      const bx2 = contentLeft + contentW - bw - boxPadX;
      let by = y + bw + boxPadY;

      rows.forEach((r) => {
        by += 4;
        setFont(12.8, 600);
        r.lines.forEach((line, i) => text(line, bx1, by + i * rowL, rowL, 'left', '#333333'));
        setFont(12.8, 400);
        text(r.priceStr, bx2, by, rowL, 'right', '#333333');
        by += r.lines.length * rowL + 4;
        hLine(bx1, bx2, by, theme.rowBorder, false);
        by += 1;
      });

      if (hasDiscount) {
        by += 5.6;
        setFont(12.8, 700);
        discountLines.forEach((line, i) => text(line, bx1, by + i * rowL, rowL, 'left', '#1e6b3b'));
        text(discountStr, bx2, by, rowL, 'right', '#1e6b3b');
        by += discountLines.length * rowL + 5.6;
        hLine(bx1, bx2, by, theme.discountBorder, false);
        by += 1;
      }

      by += 5.6;
      setFont(12.8, 600);
      text('Payment Method', bx1, by, rowL, 'left', '#444444');
      text(theme.method, bx2, by, rowL, 'right', '#444444');
      by += rowL;

      by += 5.6;
      hLine(bx1, bx2, by, theme.dash, true);
      by += 1 + 4;
      setFont(12.8, 800);
      text(theme.totalLabel, bx1, by, rowL, 'left', theme.totalColor);
      text(formatPeso(totalPaid), bx2, by, rowL, 'right', theme.totalColor);

      y += boxH + 18.4;
    }

    // Code label
    setFont(12.8, 700, 1);
    text(theme.codeLabel, cx, y, 15.6, 'center', '#444444');
    y += 15.6;

    // Code number
    y += 10.4;
    setFont(33.6, 800, 5);
    text(codeNumber, cx, y, 40, 'center', '#222222');
    y += 40 + 13.6;

    // Barcode (same viewBox math as the on-screen SVG, max-width 340px)
    y += 8;
    const svgW = Math.min(340, contentW);
    const k = svgW / totalWidth;
    const svgX = cx - svgW / 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(svgX, y, svgW, BAR_VIEW_HEIGHT * k);
    ctx.fillStyle = '#111111';
    bars.forEach((bar) => {
      ctx.fillRect(svgX + bar.x * k, y + 2 * k, Math.max(0.5, bar.width * k), bar.height * k);
    });
    y += BAR_VIEW_HEIGHT * k + 8;

    return y + PAD_BOTTOM + 1;
  };

  // Pass 1: measure
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = (CARD_W + MARGIN * 2) * SCALE;
  measureCanvas.height = 50;
  const cardBottom = Math.ceil(paint(measureCanvas.getContext('2d'), 0));
  const totalHeight = cardBottom + MARGIN;

  // Pass 2: draw
  const canvas = document.createElement('canvas');
  canvas.width = (CARD_W + MARGIN * 2) * SCALE;
  canvas.height = totalHeight * SCALE;
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CARD_W + MARGIN * 2, totalHeight);
  paint(ctx, cardBottom);

  return canvas;
};

const canvasToPdfBlob = (canvas) => {
  const jpeg = atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]);
  const pageWidth = 226.77;
  const pageHeight = Number(((pageWidth * canvas.height) / canvas.width).toFixed(2));
  const content = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Img Do Q`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Img 4 0 R >> >> /Contents 5 0 R >>`,
    `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n${jpeg}\nendstream`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const bytes = Uint8Array.from(pdf, (ch) => ch.charCodeAt(0));
  return new Blob([bytes], { type: 'application/pdf' });
};

const withFontsReady = async (fn) => {
  try {
    if (document.fonts?.ready) await document.fonts.ready;
  } catch (e) {
    /* ignore */
  }
  return fn();
};

const downloadReceipt = (receipt) =>
  withFontsReady(() => {
    try {
      const canvas = buildReceiptCanvas(receipt);
      const url = URL.createObjectURL(canvasToPdfBlob(canvas));
      const link = document.createElement('a');
      link.href = url;
      link.download = `receipt-${receipt.codeNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      console.error('Failed to download receipt:', err);
    }
  });

const printReceipt = (receipt) =>
  withFontsReady(() => {
    try {
      const canvas = buildReceiptCanvas(receipt);
      const dataUrl = canvas.toDataURL('image/png');

      document.getElementById('receipt-print-frame')?.remove();
      const frame = document.createElement('iframe');
      frame.id = 'receipt-print-frame';
      frame.title = 'Receipt print frame';
      frame.style.cssText =
        'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;';

      frame.srcdoc = `<!doctype html>
      <html>
        <head>
          <title>receipt-${receipt.codeNumber}</title>
          <style>
            @page { margin: 6mm; }
            body { margin: 0; text-align: center; background: #fff; }
            img { width: 80mm; max-width: 100%; height: auto; display: block; margin: 0 auto; }
          </style>
        </head>
        <body>
          <img id="receipt-img" src="${dataUrl}" alt="Receipt">
          <script>
            const img = document.getElementById('receipt-img');
            const go = () => {
              window.focus();
              window.print();
            };
            if (img.complete) setTimeout(go, 80);
            else img.addEventListener('load', () => setTimeout(go, 80), { once: true });
          </script>
        </body>
      </html>`;

      document.body.appendChild(frame);
    } catch (err) {
      console.error('Failed to print receipt:', err);
    }
  });

// ---------- UI ----------

const ICON_PATHS = {
  print: [
    'M7 9V3h10v6',
    'M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2',
    'M7 14h10v7H7z',
  ],
  download: ['M12 3v12', 'M7 10l5 5 5-5', 'M4 20h16'],
};

function Icon({ name }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

function ReceiptActions({ receipt, color, background }) {
  const style = {
    width: '88px',
    padding: '0.55rem 0',
    display: 'inline-flex',
    flexDirection: 'column',
    gap: '0.25rem',
    fontFamily: 'inherit',
    fontSize: '0.74rem',
    fontWeight: 700,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: background,
    color,
    border: 'none',
    borderRadius: '10px',
    cursor: 'pointer',
    position: 'relative',
    zIndex: 2,
    touchAction: 'manipulation',
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '1.1rem' }}>
      <button
        type="button"
        style={style}
        onClick={(e) => {
          e.stopPropagation();
          printReceipt(receipt);
        }}
        aria-label="Print Receipt"
        title="Print Receipt"
      >
        <Icon name="print" />
        <span>Print</span>
      </button>
      <button
        type="button"
        style={style}
        onClick={(e) => {
          e.stopPropagation();
          downloadReceipt(receipt);
        }}
        aria-label="Download Receipt"
        title="Download Receipt"
      >
        <Icon name="download" />
        <span>Download</span>
      </button>
    </div>
  );
}

// One card used for both Wallet and Cash, driven by the same THEMES the canvas uses.
function ReceiptCard({
  isCash,
  codeNumber,
  items,
  schoolId,
  formattedDate,
  hasDiscount,
  voucherLabel,
  discountAmount,
  totalPaid,
  bars,
  totalWidth,
  onHome,
}) {
  const t = isCash ? THEMES.cash : THEMES.wallet;

  const receipt = {
    isCash,
    codeNumber,
    items,
    schoolId,
    formattedDate,
    hasDiscount,
    voucherLabel,
    discountAmount,
    totalPaid,
    bars,
    totalWidth,
  };

  return (
    <div
      style={{
        backgroundColor: '#fff',
        padding: '2rem 2.25rem',
        borderRadius: '16px',
        textAlign: 'center',
        width: '100%',
        maxWidth: `${CARD_W}px`,
        boxShadow: '0 6px 20px rgba(0,0,0,0.08)',
        border: `1px solid ${t.cardBorder}`,
        borderTop: `5px solid ${t.accent}`,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'inline-block',
          padding: '0.25rem 0.75rem',
          borderRadius: '999px',
          backgroundColor: t.badgeBg,
          color: t.badgeText,
          fontSize: '0.72rem',
          fontWeight: 800,
          letterSpacing: '0.6px',
          marginBottom: '0.65rem',
          textTransform: 'uppercase',
        }}
      >
        {t.badgeLabel}
      </div>

      <h3
        style={{
          color: t.title,
          marginBottom: '0.45rem',
          fontSize: '1.08rem',
          fontWeight: 800,
        }}
      >
        {t.heading}
      </h3>

      <p style={{ fontSize: '0.84rem', color: '#666', marginBottom: '1.2rem', lineHeight: 1.4 }}>
        {t.blurb}
      </p>

      <div
        style={{
          fontSize: '0.75rem',
          color: '#777',
          marginBottom: '0.85rem',
          display: 'flex',
          justifyContent: 'space-between',
          gap: '0.5rem',
          borderBottom: `1px dashed ${t.dash}`,
          paddingBottom: '0.6rem',
        }}
      >
        <span>{schoolId ? `ID: ${schoolId}` : 'Kiosk Order'}</span>
        <span>{formattedDate}</span>
      </div>

      {items.length > 0 && (
        <div
          style={{
            textAlign: 'left',
            backgroundColor: t.boxBg,
            border: t.boxBorder ? `1px solid ${t.boxBorder}` : 'none',
            borderRadius: '10px',
            padding: '0.75rem 0.9rem',
            marginBottom: '1.15rem',
            maxHeight: '165px',
            overflowY: 'auto',
            fontSize: '0.8rem',
            color: '#333',
          }}
        >
          {items.map((item, idx) => {
            const qty = getQty(item);
            const price = Number(item.price || 0);
            return (
              <div
                key={`${item.id ?? idx}-${idx}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.25rem 0',
                  borderBottom: `1px solid ${t.rowBorder}`,
                }}
              >
                <span style={{ fontWeight: 600 }}>
                  {item.name} × {qty}
                </span>
                <span>{formatPeso(price * qty)}</span>
              </div>
            );
          })}

          {hasDiscount && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontWeight: 700,
                color: '#1e6b3b',
                padding: '0.35rem 0',
                borderBottom: `1px solid ${t.discountBorder}`,
              }}
            >
              <span>Discount{voucherLabel ? ` (${voucherLabel})` : ''}</span>
              <span>-{formatPeso(discountAmount)}</span>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 600,
              color: '#444444',
              marginTop: '0.35rem',
            }}
          >
            <span>Payment Method</span>
            <span>{t.method}</span>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 800,
              color: t.totalColor,
              marginTop: '0.35rem',
              paddingTop: '0.25rem',
              borderTop: `1px dashed ${t.dash}`,
            }}
          >
            <span>{t.totalLabel}</span>
            <span>{formatPeso(totalPaid)}</span>
          </div>
        </div>
      )}

      <p
        style={{
          fontWeight: 'bold',
          fontSize: '0.8rem',
          color: '#444',
          letterSpacing: '1px',
          margin: 0,
        }}
      >
        {t.codeLabel}
      </p>

      <h1
        style={{
          fontSize: '2.1rem',
          letterSpacing: '5px',
          margin: '0.65rem 0 0.85rem',
          color: '#222',
          fontWeight: 800,
        }}
      >
        {codeNumber}
      </h1>

      <div
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '0.5rem 0',
          backgroundColor: '#ffffff',
        }}
      >
        <svg
          key={codeNumber}
          width="100%"
          height={BAR_VIEW_HEIGHT}
          viewBox={`0 0 ${totalWidth} ${BAR_VIEW_HEIGHT}`}
          role="img"
          aria-label={`Barcode for code ${codeNumber}`}
          style={{ maxWidth: '340px', width: '100%', height: 'auto', display: 'block', margin: '0 auto' }}
        >
          <rect x="0" y="0" width={totalWidth} height={BAR_VIEW_HEIGHT} fill="#ffffff" />
          {bars.map((bar, i) => (
            <rect
              key={`${codeNumber}-${i}`}
              x={bar.x}
              y="2"
              width={bar.width}
              height={bar.height}
              fill="#111111"
            />
          ))}
        </svg>
      </div>

      <ReceiptActions color={t.actionColor} background={t.actionBg} receipt={receipt} />

      <button
        type="button"
        onClick={onHome}
        style={{
          width: '100%',
          marginTop: '0.6rem',
          backgroundColor: t.homeBg,
          color: '#fff',
          padding: '0.95rem',
          border: 'none',
          borderRadius: '8px',
          fontWeight: 'bold',
          fontSize: '0.95rem',
          cursor: 'pointer',
          boxShadow: `0 4px 12px ${t.homeShadow}`,
        }}
      >
        Back to Home
      </button>
    </div>
  );
}

export default function ReceiptScreen({ receiptData = null, onHome }) {
  const codeNumber = receiptData?.code || 'PARSERS1';
  const items = Array.isArray(receiptData?.items) ? receiptData.items : [];
  const schoolId = receiptData?.schoolId || '';
  const isCash = receiptData?.paymentMethod === 'cash';
  const createdAt = receiptData?.createdAt ? new Date(receiptData.createdAt) : new Date();

  const itemsSubtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * getQty(item),
    0
  );

  const voucher = receiptData?.voucher || null;
  const explicitDiscount = Number(receiptData?.discountAmount ?? 0) || 0;
  const voucherDiscount =
    Number(
      voucher?.discountAmount ??
        voucher?.discount ??
        voucher?.maxDiscountAmount ??
        voucher?.amount ??
        0
    ) || 0;

  const totalPaid =
    receiptData?.totalPaid != null
      ? Number(receiptData.totalPaid) || 0
      : Math.max(0, itemsSubtotal - (explicitDiscount || voucherDiscount));

  const discountAmount =
    explicitDiscount > 0
      ? explicitDiscount
      : voucher
      ? voucherDiscount > 0
        ? voucherDiscount
        : Math.max(0, itemsSubtotal - totalPaid)
      : Math.max(0, itemsSubtotal - totalPaid);

  const hasDiscount = Boolean(voucher) || discountAmount > 0;
  const voucherLabel = voucher?.code || voucher?.title || '';

  const { bars, totalWidth } = useMemo(() => buildBarcodeBars(codeNumber), [codeNumber]);

  const formattedDate = createdAt.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      style={{
        height: '100%',
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: (isCash ? THEMES.cash : THEMES.wallet).pageBg,
        overflowY: 'auto',
        boxSizing: 'border-box',
        fontFamily: FONT,
      }}
    >
      <ReceiptCard
        isCash={isCash}
        codeNumber={codeNumber}
        items={items}
        schoolId={schoolId}
        formattedDate={formattedDate}
        hasDiscount={hasDiscount}
        voucherLabel={voucherLabel}
        discountAmount={discountAmount}
        totalPaid={totalPaid}
        bars={bars}
        totalWidth={totalWidth}
        onHome={onHome}
      />
    </div>
  );
}