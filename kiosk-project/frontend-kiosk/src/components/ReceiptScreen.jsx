import React, { useMemo } from 'react';

// Encodes each character into varied bar widths & spaces, then centers the bars inside the SVG
const buildBarcodeBars = (value) => {
  const text = String(value || 'PARSERS');
  const rawBars = [];
  const barHeight = 68;
  let x = 0;

  // Start guard bars
  rawBars.push({ x, width: 3.2, height: barHeight });
  x += 5.2;
  rawBars.push({ x, width: 1.6, height: barHeight });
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

    rawBars.push({ x, width: w1, height: barHeight });
    x += w1 + g1;

    rawBars.push({ x, width: w2, height: barHeight });
    x += w2 + g2;

    rawBars.push({ x, width: w3, height: barHeight });
    x += w3 + g3;
  }

  // Stop guard bars
  rawBars.push({ x, width: 1.6, height: barHeight });
  x += 3.6;
  rawBars.push({ x, width: 3.2, height: barHeight });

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

export default function ReceiptScreen({
  receiptData = null,
  onHome,
}) {
  const codeNumber = receiptData?.code || 'PARSERS1';
  const items = Array.isArray(receiptData?.items) ? receiptData.items : [];
  const schoolId = receiptData?.schoolId || '';
  const createdAt = receiptData?.createdAt
    ? new Date(receiptData.createdAt)
    : new Date();

  const itemsSubtotal = items.reduce((sum, item) => {
    const qty = Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1);
    const price = Number(item.price || 0);
    return sum + price * qty;
  }, 0);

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
        background: '#faf6f6',
        overflowY: 'auto',
        boxSizing: 'border-box',
        fontFamily: "'Montserrat', Arial, sans-serif",
      }}
    >
      <div
        style={{
          backgroundColor: '#fff',
          padding: '2rem 2.25rem',
          borderRadius: '16px',
          textAlign: 'center',
          width: '100%',
          maxWidth: '450px',
          boxShadow: '0 6px 20px rgba(0,0,0,0.08)',
          border: '1px solid #f0e4e4',
          boxSizing: 'border-box',
        }}
      >
        <h3
          style={{
            color: '#a91b1b',
            marginBottom: '0.5rem',
            fontSize: '1.1rem',
            fontWeight: 800,
          }}
        >
          THANK YOU FOR PURCHASING PARSERS MERCHANDISE
        </h3>
        <p
          style={{
            fontSize: '0.85rem',
            color: '#666',
            marginBottom: '1.25rem',
            lineHeight: 1.4,
          }}
        >
          Please present this receipt to the Parsers Office to verify and claim your order.
        </p>

        <div
          style={{
            fontSize: '0.75rem',
            color: '#777',
            marginBottom: '0.85rem',
            display: 'flex',
            justifyContent: 'space-between',
            gap: '0.5rem',
            borderBottom: '1px dashed #e2d5d5',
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
              backgroundColor: '#fcf8f8',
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
              const qty = Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1);
              const price = Number(item.price || 0);
              return (
                <div
                  key={`${item.id ?? idx}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.25rem 0',
                    borderBottom: '1px solid #f0e6e6',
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
                  borderBottom: '1px solid #e5d2d2',
                }}
              >
                <span>
                  Discount{voucherLabel ? ` (${voucherLabel})` : ''}
                </span>
                <span>-{formatPeso(discountAmount)}</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 800,
                color: '#5b0909',
                marginTop: '0.45rem',
                paddingTop: '0.25rem',
              }}
            >
              <span>Total Paid</span>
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
          YOUR CODE NUMBER IS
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
            height="72"
            viewBox={`0 0 ${totalWidth} 72`}
            role="img"
            aria-label={`Barcode for code ${codeNumber}`}
            style={{
              maxWidth: '340px',
              width: '100%',
              height: 'auto',
              display: 'block',
              margin: '0 auto',
            }}
          >
            <rect x="0" y="0" width={totalWidth} height="72" fill="#ffffff" />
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

        <button
          type="button"
          onClick={onHome}
          style={{
            width: '100%',
            marginTop: '1.25rem',
            backgroundColor: '#a91b1b',
            color: '#fff',
            padding: '0.95rem',
            border: 'none',
            borderRadius: '8px',
            fontWeight: 'bold',
            fontSize: '0.95rem',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(169,27,27,0.3)',
          }}
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}