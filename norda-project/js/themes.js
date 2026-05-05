/**
 * NORDA Theme Switcher
 * js/themes.js
 */

const NORDA_THEMES = {
  walnut: {
    name: 'Walnut',
    emoji: '🟤',
    desc: 'Sang trọng & Ấm áp',
    primaryHex: '#C17D3C',
    cssFile: 'css/theme-walnut.css',
    vars: {
      '--primary':'#C17D3C','--primary-d':'#A5622A','--primary-l':'#F5EBE0','--primary-xl':'#FDF6EE',
      '--bg':'#F8F7F4','--white':'#FFFFFF','--cream':'#F5F0E8','--surface':'#FDFAF5',
      '--charcoal':'#1A1A18','--text':'#1A1A18','--text-2':'#4A4844','--text-3':'#8A8782',
      '--red':'#D0392B','--red-l':'#FDECEA','--green':'#2D7A4F','--green-l':'#E8F5EE',
      '--blue':'#2563EB','--blue-l':'#EFF6FF','--gold':'#F59E0B',
      '--border':'#E8E6E1','--border-2':'#D4CFC6',
      '--shadow':'0 2px 8px rgba(26,26,24,.08)','--shadow-md':'0 4px 16px rgba(26,26,24,.12)',
      '--shadow-lg':'0 8px 32px rgba(26,26,24,.16)','--shadow-xl':'0 16px 48px rgba(26,26,24,.20)',
      '--r':'6px','--r-sm':'4px','--r-lg':'12px','--r-xl':'20px',
      '--font-display':"'Playfair Display',Georgia,'Times New Roman',serif",
      '--font-body':"'Be Vietnam Pro',-apple-system,BlinkMacSystemFont,sans-serif",
      '--grad-primary':'linear-gradient(135deg,#C17D3C,#A5622A)',
      '--grad-hero':'linear-gradient(135deg,#2C2420 0%,#4A3728 50%,#6B4F35 100%)',
      '--grad-dark':'linear-gradient(135deg,#1A1A18,#2C2420)',
      '--transition':'all 0.2s ease',
    },
  },
  midnight: {
    name: 'Midnight',
    emoji: '🔵',
    desc: 'Hiện đại & Tech',
    primaryHex: '#3B82F6',
    cssFile: 'css/theme-midnight.css',
    vars: {
      '--primary':'#3B82F6','--primary-d':'#1D4ED8','--primary-l':'#EFF6FF','--primary-xl':'#F8FBFF',
      '--bg':'#F0F4F8','--white':'#FFFFFF','--cream':'#E8EDF4','--surface':'#F7FAFC',
      '--charcoal':'#0F1729','--text':'#1E293B','--text-2':'#475569','--text-3':'#94A3B8',
      '--red':'#EF4444','--red-l':'#FEF2F2','--green':'#10B981','--green-l':'#ECFDF5',
      '--blue':'#3B82F6','--blue-l':'#EFF6FF','--gold':'#F59E0B',
      '--border':'#CBD5E1','--border-2':'#94A3B8',
      '--shadow':'0 2px 10px rgba(15,23,41,.09)','--shadow-md':'0 4px 20px rgba(15,23,41,.13)',
      '--shadow-lg':'0 8px 36px rgba(15,23,41,.18)','--shadow-xl':'0 16px 56px rgba(15,23,41,.22)',
      '--r':'6px','--r-sm':'5px','--r-lg':'14px','--r-xl':'24px',
      '--font-display':"'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
      '--font-body':"'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
      '--grad-primary':'linear-gradient(135deg,#3B82F6,#1D4ED8)',
      '--grad-hero':'linear-gradient(135deg,#0F1729 0%,#1E3A5F 50%,#1D4ED8 100%)',
      '--grad-dark':'linear-gradient(135deg,#0F1729,#1E293B)',
      '--transition':'all 0.2s ease',
    },
  },
  sage: {
    name: 'Sage',
    emoji: '🌿',
    desc: 'Tự nhiên & Eco',
    primaryHex: '#4D7C5F',
    cssFile: 'css/theme-sage.css',
    vars: {
      '--primary':'#4D7C5F','--primary-d':'#3A5E47','--primary-l':'#EBF4EE','--primary-xl':'#F4FAF6',
      '--bg':'#F6F7F4','--white':'#FDFFFE','--cream':'#EDF0E8','--surface':'#F8FAF6',
      '--charcoal':'#1C2219','--text':'#1C2219','--text-2':'#445040','--text-3':'#7A8C78',
      '--red':'#C84B31','--red-l':'#FDF0EC','--green':'#2E7D4F','--green-l':'#E8F5EE',
      '--blue':'#4A7FA5','--blue-l':'#EAF3FA','--gold':'#D4922E',
      '--border':'#D8DDD4','--border-2':'#B8C4B2',
      '--shadow':'0 2px 8px rgba(28,34,25,.08)','--shadow-md':'0 4px 16px rgba(28,34,25,.11)',
      '--shadow-lg':'0 8px 32px rgba(28,34,25,.15)','--shadow-xl':'0 16px 48px rgba(28,34,25,.19)',
      '--r':'6px','--r-sm':'3px','--r-lg':'10px','--r-xl':'18px',
      '--font-display':"'Lora',Georgia,'Times New Roman',serif",
      '--font-body':"'Source Sans 3',system-ui,-apple-system,sans-serif",
      '--grad-primary':'linear-gradient(135deg,#4D7C5F,#3A5E47)',
      '--grad-hero':'linear-gradient(135deg,#1C2A1E 0%,#2E5040 50%,#4D7C5F 100%)',
      '--grad-dark':'linear-gradient(135deg,#1C2219,#2A3826)',
      '--transition':'all 0.25s ease',
    },
  },
};

// ══ Apply theme ══
function applyTheme(name) {
  const theme = NORDA_THEMES[name];
  if (!theme) return console.warn('[NORDA] Theme not found:', name);

  // 1. Apply CSS variables INSTANTLY on <html> element (highest priority)
  if (theme.vars) {
    const el = document.documentElement;
    Object.entries(theme.vars).forEach(([prop, val]) => {
      el.style.setProperty(prop, val);
    });
  }

  // 2. Update CSS link — remove old & append new at end of <head>
  let link = document.getElementById('norda-theme-css');
  if (link) link.remove();
  link = document.createElement('link');
  link.id = 'norda-theme-css';
  link.rel = 'stylesheet';
  link.href = theme.cssFile + '?v=' + Date.now();
  document.head.appendChild(link);

  // 3. Update meta theme-color
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = theme.primaryHex;

  // 4. Persist
  localStorage.setItem('norda-theme', name);

  // 5. Update switcher UI if exists
  document.querySelectorAll('[data-theme-btn]').forEach(btn => {
    btn.classList.toggle('theme-btn-active', btn.dataset.themeBtn === name);
  });

  console.log(`[NORDA] Theme applied: ${theme.emoji} ${theme.name}`);
}

// ══ Load saved theme ══
function loadSavedTheme() {
  const saved = localStorage.getItem('norda-theme') || 'walnut';
  applyTheme(saved);
}

// ══ Auto-init on DOMContentLoaded ══
document.addEventListener('DOMContentLoaded', () => {
  loadSavedTheme();
});

// ══ Cross-tab sync: khi tab khác đổi theme → tự động apply ══
window.addEventListener('storage', (e) => {
  if (e.key === 'norda-theme' && e.newValue && NORDA_THEMES[e.newValue]) {
    applyTheme(e.newValue);
  }
});

// Export for module systems
if (typeof module !== 'undefined') {
  module.exports = { applyTheme, loadSavedTheme, NORDA_THEMES };
}
