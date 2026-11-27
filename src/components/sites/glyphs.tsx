/** Line drawings per category, on a 160 x 160 grid. */
export const GLYPHS: Record<string, React.ReactNode> = {
  wallets: <><rect x="26" y="42" width="108" height="76" rx="10" /><path d="M26 62h108M100 74h34v24h-34a12 12 0 010-24zM108 86h.1" /></>,
  belts: <><path d="M12 72h96v20H12zM108 66h30a8 8 0 018 8v16a8 8 0 01-8 8h-30zM122 82h24M30 82h.1M46 82h.1M62 82h.1" /></>,
  jackets: <path d="M60 24L30 38 18 92l18 5 8-30v72h72V67l8 30 18-5-12-54-30-14-20 22zM80 46v93M54 100l16-6M106 100l-16-6" />,
  scissors: <><circle cx="44" cy="116" r="16" /><circle cx="116" cy="116" r="16" /><path d="M55 104L112 24M105 104L48 24M80 68h.1" /></>,
  forceps: <path d="M72 22c-4 40-22 72-24 104 0 6 6 12 12 6 8-30 16-52 20-72 4 20 12 42 20 72 6 6 12 0 12-6-2-32-20-64-24-104-4-6-12-6-16 0z" />,
  holders: <><circle cx="52" cy="122" r="14" /><circle cx="108" cy="122" r="14" /><path d="M60 111l24-45 4-44M100 111L76 66l-4-44M66 96h28" /></>,
};
