const randomSegment = (len = 4) => {
  const chars = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
};

export const generateCode = (prefix) => {
  const year = new Date().getFullYear();
  return `CTFG-${prefix}-${year}-${randomSegment(4)}`;
};

