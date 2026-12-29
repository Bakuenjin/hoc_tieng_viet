const PATHS = {
  sound: 'M4 9v6h4l5 4V5L8 9H4Zm12.5-1a5.5 5.5 0 0 1 0 8M19 5.5a9 9 0 0 1 0 13',
  slow: 'M4 9v6h4l5 4V5L8 9H4Zm13 3h4',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5 10 17.5 19 7',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z',
  back: 'M15 5l-7 7 7 7',
  mic: 'M12 4a2.5 2.5 0 0 0-2.5 2.5v5a2.5 2.5 0 0 0 5 0v-5A2.5 2.5 0 0 0 12 4ZM6 11.5a6 6 0 0 0 12 0M12 17.5V21',
  stop: 'M7 7h10v10H7z',
  play: 'M8 5v14l11-7L8 5Z',
  learn: 'M4 6.5C6.5 5 9.5 5 12 6.8 14.5 5 17.5 5 20 6.5V19c-2.5-1.4-5.5-1.4-8 .3-2.5-1.7-5.5-1.7-8-.3V6.5ZM12 6.8V19',
  words: 'M5 6h14M5 12h14M5 18h8',
  family: 'M12 5v5M6 19v-4h12v4M12 10v5M12 5a1.5 1.5 0 1 0 0-.01M6 20.5a1 1 0 1 0 0-.01M12 16v3M12 20.5a1 1 0 1 0 0-.01M18 20.5a1 1 0 1 0 0-.01',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  flag: 'M6 21V4h11l-2 4 2 4H6',
}

export type IconName = keyof typeof PATHS

export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)
