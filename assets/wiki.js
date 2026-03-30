/* ═══════════════════════════════════════
   ICHRA MASTERS WIKI — wiki.js
   ═══════════════════════════════════════ */

(function () {
  'use strict';

  // ── THEME ───────────────────────────────────────────────
  const root = document.documentElement;
  const stored = localStorage.getItem('wiki-theme') || 'light';
  root.setAttribute('data-theme', stored);

  const themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('wiki-theme', next);
    });
  }

  // ── SIDEBAR MOBILE ───────────────────────────────────────
  const sidebar   = document.getElementById('sidebar');
  const backdrop  = document.getElementById('sidebarBackdrop');
  const mobileBtn = document.getElementById('mobileMenuBtn');

  function openSidebar() {
    sidebar && sidebar.classList.add('open');
    backdrop && backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeSidebar() {
    sidebar && sidebar.classList.remove('open');
    backdrop && backdrop.classList.remove('open');
    document.body.style.overflow = '';
  }

  mobileBtn  && mobileBtn.addEventListener('click', openSidebar);
  backdrop   && backdrop.addEventListener('click', closeSidebar);

  // ── ACTIVE NAV ITEM ──────────────────────────────────────
  const path = window.location.pathname.replace(/\\/g, '/');
  const allNavLinks = document.querySelectorAll('.nav-item');
  allNavLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (!href) return;
    // Normalize
    const normalHref = href.replace(/^\.\.\//, '/').replace(/^\.\//, '/');
    const normalPath = path.endsWith('/index.html') ? path.replace('index.html', '') : path;
    if (path.includes(href.replace(/^.*\//, '').replace('.html', '')) && href !== 'index.html') {
      link.classList.add('active');
    }
  });

  // ── SEARCH ───────────────────────────────────────────────
  const FALLBACK_INDEX = [
    { title: 'Home', url: '../index.html', desc: 'Wiki Overview', content: '' }
  ];

  function buildSearchUI() {
    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'search-overlay';
    overlay.id = 'searchOverlay';
    overlay.innerHTML = `
      <div class="search-results-box" id="searchResultsBox"></div>
    `;
    document.body.appendChild(overlay);

    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeSearch();
    });

    return overlay;
  }

  let searchOverlay = null;

  function openSearch(query) {
    if (!searchOverlay) searchOverlay = buildSearchUI();
    const box = document.getElementById('searchResultsBox');
    searchOverlay.classList.add('open');
    renderResults(query, box);
  }
  function closeSearch() {
    searchOverlay && searchOverlay.classList.remove('open');
  }

  function renderResults(query, box) {
    const q = (query || '').toLowerCase().trim();
    const index = window.WIKI_SEARCH_INDEX || FALLBACK_INDEX;
    let results = index;
    
    if (q) {
      results = index.filter(item =>
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q)
      );
    }
    
    if (results.length === 0) {
      box.innerHTML = `<div class="search-no-results">No results for "<strong>${escHtml(query)}</strong>"</div>`;
      return;
    }
    
    box.innerHTML = results.slice(0, 10).map(item => {
      let icon = '📄';
      if (item.cat === 'Software Manual') icon = '💻';
      else if (item.cat === 'ICHRA School') icon = '🎓';
      else if (item.cat === 'Agent Resources') icon = '✅';
      
      let snippet = item.desc;
      if (q && item.content.toLowerCase().includes(q)) {
        const idx = item.content.toLowerCase().indexOf(q);
        const start = Math.max(0, idx - 40);
        const ellipsis = start > 0 ? '...' : '';
        const rawSnippet = item.content.substring(start, idx + q.length + 80);
        
        // Highlight term
        const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')})`, 'gi');
        snippet = ellipsis + rawSnippet.replace(regex, '<mark>$1</mark>') + '...';
      } else if (q && item.title.toLowerCase().includes(q)) {
         snippet = item.desc;
      }
      
      const isRoot = window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/') || window.location.pathname.indexOf('.html') === -1;
      const rootPath = isRoot ? './' : '../';
      const linkUrl = q ? rootPath + item.url + '?sq=' + encodeURIComponent(q) : rootPath + item.url;
      
      return `
      <a href="${linkUrl}" class="search-result-item" onclick="closeSearch && closeSearch()">
        <div class="sr-icon">${icon}</div>
        <div>
          <div class="sr-title">${item.title}</div>
          <div class="sr-desc" style="font-size:12px; color:var(--text-muted); line-height:1.5; margin-top:2px;">${snippet}</div>
        </div>
      </a>
    `}).join('');
  }

  function escHtml(str) {
    return (str || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  // ── ON-PAGE HIGHLIGHTING ────────────────────────────────
  const params = new URLSearchParams(window.location.search);
  const sq = params.get('sq');
  if (sq) {
    const mainBody = document.querySelector('.content-body');
    if (mainBody) {
      // Basic text node highlighter
      const walker = document.createTreeWalker(mainBody, NodeFilter.SHOW_TEXT, null, false);
      const nodes = [];
      let node;
      while ((node = walker.nextNode())) nodes.push(node);
      
      const regex = new RegExp(`(${sq.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')})`, 'gi');
      nodes.forEach(n => {
        if (n.parentNode && n.parentNode.nodeName !== 'SCRIPT' && n.nodeValue.trim() !== '') {
          const match = n.nodeValue.match(regex);
          if (match) {
            const span = document.createElement('span');
            span.innerHTML = n.nodeValue.replace(regex, '<mark style="background:var(--gold-light); color:var(--amber); border-radius:3px; padding:0 2px;">$1</mark>');
            n.parentNode.replaceChild(span, n);
            
            // Scroll to first match
            if(!window.scrolledToMark) {
              setTimeout(() => {
                const firstMark = document.querySelector('mark');
                if(firstMark) firstMark.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }, 100);
              window.scrolledToMark = true;
            }
          }
        }
      });
    }
  }

  // Sidebar search
  const sidebarSearch = document.getElementById('searchInput');
  if (sidebarSearch) {
    sidebarSearch.addEventListener('input', e => {
      const q = e.target.value;
      if (q.length > 0) openSearch(q);
      else closeSearch();
    });
    sidebarSearch.addEventListener('focus', () => {
      if (sidebarSearch.value) openSearch(sidebarSearch.value);
    });
  }

  // Topbar search
  const topbarSearch = document.getElementById('topbarSearch');
  if (topbarSearch) {
    topbarSearch.addEventListener('input', e => {
      const q = e.target.value;
      if (q.length > 0) openSearch(q);
      else closeSearch();
    });
    topbarSearch.addEventListener('focus', () => {
      if (topbarSearch.value.trim().length > 0) openSearch(topbarSearch.value);
    });
  }

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      if (topbarSearch) {
        topbarSearch.focus();
        if (topbarSearch.value.trim().length > 0) openSearch(topbarSearch.value);
      } else if (sidebarSearch) {
        sidebarSearch.focus();
      }
    }
    if (e.key === 'Escape') closeSearch();
  });

  // Expose closeSearch globally for inline onclick
  window.closeSearch = closeSearch;

})();
