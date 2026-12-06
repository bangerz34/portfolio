import { ImageResponse } from 'next/og';

export const alt = 'Saurab Gautam, Marketing Leader and Growth Strategist';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function SocialImage() {
  return new ImageResponse(
    <div style={{
      width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      padding: 72, color: '#14233a', background: 'linear-gradient(135deg, #fff 8%, #eef5ff 78%, #dbeaff 100%)',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', width: 84, height: 84, borderRadius: 21,
        color: 'white', background: '#14233a', fontSize: 35, fontWeight: 700,
      }}>SG<span style={{ color: '#78b2ff' }}>.</span></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ fontSize: 94, fontWeight: 700, letterSpacing: -5 }}>Saurab Gautam</div>
        <div style={{ fontSize: 37, color: '#0059b5' }}>Marketing Leader &amp; Growth Strategist</div>
      </div>
      <div style={{ width: 100, height: 7, borderRadius: 8, background: '#0071e3' }} />
    </div>,
    size,
  );
}
