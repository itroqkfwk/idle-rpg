export function Treasure({ kind }: { kind: 'gold' | 'gem' | 'stone' }) {
  const coin = kind === 'gold';
  return <svg className="treasure" viewBox="0 0 24 24" role="img" aria-label={coin ? '골드' : kind === 'gem' ? '보석' : '강화석'}>
    {coin ? <>
      <circle cx="12" cy="13" r="10" fill="#8a4719" stroke="#522819"/>
      <circle cx="12" cy="11" r="9" fill="#dd8824" stroke="#ffe58e" strokeWidth="2"/>
      <path d="M5 12A7 7 0 0 1 17 6L6 16Z" fill="#ffbd3d"/>
      <path d="M12 4L14 9 18 11 14 13 12 18 10 13 6 11 10 9Z" fill="#fff4ac"/>
    </> : kind === 'gem' ? <>
      <path d="M1 9L6 3H18L23 9 12 21Z" fill="#2088dc" stroke="#bcffff"/>
      <path d="M2 9L6 4H18L22 9Z" fill="#71efff"/>
      <path d="M2 9H8L12 20ZM8 9L12 4 16 9Z" fill="#defeff"/>
      <path d="M12 20L16 9H22Z" fill="#2550ab"/>
    </> : <>
      <path d="M4 7L14 1 21 7 18 18 8 23 2 17Z" fill="#8051ca" stroke="#ebbdff"/>
      <path d="M4 7L14 2 11 10 3 17Z" fill="#ebcaff"/>
      <path d="M11 10L20 7 18 17 8 22Z" fill="#56318d"/>
      <path d="M12 10L20 7 14 14 8 22Z" fill="#c397ff"/>
    </>}
  </svg>;
}
