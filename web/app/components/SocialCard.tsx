/** Shared 1200x630 Satori layout for OpenGraph and Twitter social preview cards. */
export function SocialCard() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '56px 64px',
        background: 'linear-gradient(135deg, #09090b 0%, #052e16 55%, #09090b 100%)',
        color: '#fafafa',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
            }}
          >
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3l7 3v5c0 4.9-3 8.9-7 10-4-1.1-7-5.1-7-10V6l7-3z"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M9 12.2l2 2 4-4.2"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em' }}>
            PactFlow PK
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '10px 20px',
            borderRadius: 999,
            background: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid rgba(16, 185, 129, 0.45)',
            color: '#6ee7b7',
            fontSize: 20,
            fontWeight: 600,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: 999,
              background: '#10b981',
              marginRight: 10,
            }}
          />
          Live on Avalanche Fuji
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 980 }}>
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
            marginBottom: 22,
          }}
        >
          PactFlow PK
        </div>
        <div style={{ fontSize: 30, lineHeight: 1.38, color: '#d4d4d8' }}>
          AI-verified milestone escrow for Pakistan&apos;s freelancers and IT exporters — settled on Avalanche with Face ID.
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center' }}>
        {[
          { label: '0.75% fee + $0.50 AI audit', sub: 'vs 10–25% legacy take-rate' },
          { label: '0 gas · Face ID passkeys', sub: 'on-chain RIP-7212 WebAuthn' },
          { label: 'PVARA & Shariah mode', sub: 'optional 0% yield escrow' },
        ].map((item, i) => (
          <div
            key={item.label}
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '18px 24px',
              borderRadius: 16,
              background: 'rgba(24, 24, 27, 0.85)',
              border: '1px solid rgba(63, 63, 70, 0.9)',
              marginRight: i < 2 ? 20 : 0,
              flex: 1,
            }}
          >
            <span style={{ fontSize: 21, fontWeight: 700, color: '#34d399', marginBottom: 4 }}>
              {item.label}
            </span>
            <span style={{ fontSize: 17, color: '#a1a1aa' }}>{item.sub}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
