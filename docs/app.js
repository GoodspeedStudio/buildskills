/* buildskills site — reads site-data.json, renders the library.
   No framework and no build step: tools/build-site-data.py is the only
   generator, and everything below runs against its output. */

(function () {
  'use strict';

  var DATA = null;
  var state = { q: '', categories: [], sort: 'category' };

  // Stage order, so "By stage" reads as the order you'd actually hit them in.
  var STAGE_ORDER = ['Design', 'Build', 'Launch', 'Grow'];
  var STAGE_NOTE = {
    'Design': 'Before anyone starts building',
    'Build':  'While the thing is being made',
    'Launch': 'The day it goes live',
    'Grow':   'Everything after that'
  };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function stageRank(cat) {
    var i = STAGE_ORDER.indexOf(cat);
    return i === -1 ? STAGE_ORDER.length : i;
  }

  function fmtDate(iso) {
    if (!iso) return null;
    var d = new Date(iso);
    if (isNaN(d)) return null;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /* A skill that writes to a live site is a different proposition from one that
     reports, so the card says which before you install it. Detected from the
     skill's own declaration line rather than a frontmatter flag someone forgets
     to set. */
  function edits(skill) {
    return /this skill (edits|edits and publishes)/i.test(skill.content);
  }

  // ---------- rendering ----------

  /* Tool marks. Every tool renders as the same 18px rounded tile so the row
     reads as one system: the true mark where the mark is simple geometry,
     a monogram in the brand colour where it isn't. Inline SVG rather than a
     sprite or a CDN, because the whole site is three files and should stay
     that way. */
  var TOOLS = {
    'figma': {
      label: 'Figma', bg: '#FFFFFF',
      svg: '<svg viewBox="0 0 38 57" width="11" height="16" aria-hidden="true">' +
           '<path fill="#1abcfe" d="M19 28.5a9.5 9.5 0 1119 0 9.5 9.5 0 01-19 0z"/>' +
           '<path fill="#0acf83" d="M0 47.5A9.5 9.5 0 019.5 38H19v9.5a9.5 9.5 0 11-19 0z"/>' +
           '<path fill="#ff7262" d="M19 0v19h9.5a9.5 9.5 0 100-19H19z"/>' +
           '<path fill="#f24e1e" d="M0 9.5A9.5 9.5 0 009.5 19H19V0H9.5A9.5 9.5 0 000 9.5z"/>' +
           '<path fill="#a259ff" d="M0 28.5A9.5 9.5 0 009.5 38H19V19H9.5A9.5 9.5 0 000 28.5z"/>' +
           '</svg>'
    },
    'framer': {
      label: 'Framer', bg: '#0055FF',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#fff" d="M4 0h16v8h-8zM4 8h16l-8 8H4zM4 16h8v8z"/></svg>'
    },
    'search-console': { label: 'Search Console', bg: '#4285F4', mono: 'G' },
    'ahrefs':         { label: 'Ahrefs',         bg: '#054ADA', mono: 'a' },
    'webflow':        { label: 'Webflow',        bg: '#146EF5', mono: 'W' },
    'wordpress':      { label: 'WordPress',      bg: '#21759B', mono: 'W' }
  };

  function toolTile(key) {
    var t = TOOLS[key];
    if (!t) return '';
    var inner = t.svg || '<span class="tool-mono">' + esc(t.mono) + '</span>';
    return '<span class="tool-tile" style="background:' + t.bg + '" ' +
           'title="' + esc(t.label) + '">' + inner + '</span>';
  }

  function toolLabel(key) {
    return TOOLS[key] ? TOOLS[key].label : key;
  }

  /* On a card: the required tools, or the fact that there are none. "Needs
     nothing" is a genuine selling point for half this library, so it gets a
     badge rather than an empty row. */
  function toolStrip(s) {
    if (!s.tools.length) {
      return '<span class="tool-none">No tools required</span>';
    }
    return s.tools.map(function (k) {
      return '<span class="tool-chip">' + toolTile(k) +
             '<span>' + esc(toolLabel(k)) + '</span></span>';
    }).join('') +
    (s.toolsOptional.length
      ? '<span class="tool-plus">+' + s.toolsOptional.length + ' optional</span>'
      : '');
  }

  function rowHTML(s) {
    return '' +
      '<button class="row" data-skill="' + esc(s.name) + '">' +
        '<span class="row-name">' + esc(s.displayName) +
          (edits(s) ? '<span class="writes">writes</span>' : '') +
        '</span>' +
        '<p class="row-desc">' + esc(s.tagline || s.description) + '</p>' +
        '<span class="row-tools">' + toolStrip(s) +
          '<span class="row-arrow" aria-hidden="true">&rarr;</span></span>' +
      '</button>';
  }

  function matches(s) {
    if (state.categories.length && state.categories.indexOf(s.category) === -1) return false;
    if (!state.q) return true;
    var hay = [s.name, s.displayName, s.description, s.tagline, s.category]
      .concat(s.tags || []).join(' ').toLowerCase();
    // Every word must appear somewhere, so "seo decay" narrows rather than widens.
    return state.q.toLowerCase().split(/\s+/).every(function (w) {
      return hay.indexOf(w) !== -1;
    });
  }

  function sorted(list) {
    var by = {
      az: function (a, b) { return a.displayName.localeCompare(b.displayName); },
      updated: function (a, b) { return (b.updated || '').localeCompare(a.updated || ''); },
      category: function (a, b) {
        return stageRank(a.category) - stageRank(b.category) ||
               a.displayName.localeCompare(b.displayName);
      }
    };
    return list.slice().sort(by[state.sort] || by.category);
  }

  function render() {
    var list = sorted(DATA.skills.filter(matches));
    var html = '', lastStage = null;

    list.forEach(function (s) {
      // Stage headings only make sense while the list is in stage order; any
      // other sort is a flat list.
      if (state.sort === 'category' && s.category !== lastStage) {
        lastStage = s.category;
        html += '<div class="stage-heading">' + esc(s.category) +
                '<span>' + esc(STAGE_NOTE[s.category] || '') + '</span></div>';
      }
      html += rowHTML(s);
    });

    $('#index').innerHTML = html;
    $('#empty').hidden = list.length > 0;
    $$('.facet').forEach(function (b) {
      b.classList.toggle('is-on', state.categories.indexOf(b.dataset.category) !== -1);
    });
  }

  function renderFacets() {
    var cats = [];
    DATA.skills.forEach(function (s) {
      if (cats.indexOf(s.category) === -1) cats.push(s.category);
    });
    cats.sort(function (a, b) { return stageRank(a) - stageRank(b); });
    $('#facets').innerHTML = cats.map(function (c) {
      return '<button class="facet" data-category="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
  }

  // ---------- detail panel ----------

  function bodyWithoutFrontmatter(md) {
    return md.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '');
  }

  function openSkill(name, push) {
    var s = DATA.skills.filter(function (x) { return x.name === name; })[0];
    if (!s) return;

    $('#detail-category').textContent = s.category;
    $('#detail-title').textContent = s.displayName;
    // The card shows the body's opening line; the panel shows the frontmatter
    // description instead, because that's the one carrying the trigger phrases —
    // and the body repeats the tagline two inches further down anyway.
    $('#detail-tagline').textContent = s.description;

    var meta = [];
    meta.push('<span><code>' + esc(s.name) + '</code></span>');
    meta.push('<span>' + s.words.toLocaleString() + ' words</span>');
    if (s.updated) meta.push('<span>Updated ' + esc(fmtDate(s.updated) || '') + '</span>');
    if (s.extraFiles && s.extraFiles.length) {
      meta.push('<span>+ ' + s.extraFiles.map(esc).join(', ') + '</span>');
    }
    meta.push('<span>' + (edits(s) ? 'Writes to your site' : 'Read-only — reports, never rewrites') + '</span>');
    $('#detail-meta').innerHTML = meta.join('');

    var rows = '';
    if (s.tools.length) {
      rows += '<div class="tool-row"><span class="tool-row-label">Needs</span>' +
              s.tools.map(function (k) {
                return '<span class="tool-chip">' + toolTile(k) +
                       '<span>' + esc(toolLabel(k)) + '</span></span>';
              }).join('') + '</div>';
    } else {
      rows += '<div class="tool-row"><span class="tool-row-label">Needs</span>' +
              '<span class="tool-none">Nothing beyond your agent</span></div>';
    }
    if (s.toolsOptional.length) {
      rows += '<div class="tool-row"><span class="tool-row-label">Optional</span>' +
              s.toolsOptional.map(function (k) {
                return '<span class="tool-chip is-optional">' + toolTile(k) +
                       '<span>' + esc(toolLabel(k)) + '</span></span>';
              }).join('') + '</div>';
    }
    $('#detail-tools').innerHTML = rows;

    var md = bodyWithoutFrontmatter(s.content);
    var target = $('#detail-body');
    if (window.marked) {
      target.className = 'detail-body markdown';
      target.innerHTML = window.marked.parse(md);
    } else {
      // CDN blocked or offline. Raw markdown beats an empty panel.
      target.className = 'detail-body markdown markdown-raw';
      target.textContent = md;
    }

    $('#view-source').href = DATA.marketplace.repository + '/blob/main/' + s.path;
    var copyBtn = $('#copy-skill'), dlBtn = $('#download-skill');
    copyBtn.onclick = gated(s, function () { copy(s.content, copyBtn); });
    dlBtn.onclick = gated(s, function () { download(s.name + '.md', s.content); });
    $('#lead-gate').hidden = true;
    pendingRun = null;

    $('#detail').hidden = false;
    document.body.style.overflow = 'hidden';
    $('.detail-panel').scrollTop = 0;
    $('.close-btn').focus();
    if (push !== false) history.pushState({ skill: name }, '', '#skill/' + name);
  }

  function closeDetail(push) {
    $('#detail').hidden = true;
    document.body.style.overflow = '';
    if (push !== false && location.hash.indexOf('#skill/') === 0) {
      history.pushState({}, '', location.pathname);
    }
  }

  /* ---------- lead capture ----------
     Reading is never gated: the whole library is public on GitHub and the nav
     links straight to it. What asks for an address is taking a skill away, and
     it asks once.

     The form is HubSpot's own embed rather than a hand-rolled POST. The
     integration endpoint accepts any field name and silently drops the ones
     that are not connected to the form, returning 200 either way, so a
     misconfigured form looks identical to a working one. Letting HubSpot
     render its own fields removes that failure mode entirely.

     What it introduces is a third party standing between someone and a file
     they already clicked for. Ad blockers routinely block hsforms, and a
     blocked script must not cost anyone a download. So:
       - the script loads lazily, only when someone first opens the gate. A
         visitor who never downloads never loads HubSpot at all.
       - if the form has not rendered within 4s, the file is released anyway.
       - the skip link is always there, and says why it is there. */

  var HUBSPOT = {
    portal: '146683891',
    form: '7a9427ac-354f-4abc-b77e-57bd81be5979',
    region: 'eu1',
    src: 'https://js-eu1.hsforms.net/forms/embed/146683891.js',
    renderTimeoutMs: 4000
  };
  var LEAD_KEY = 'gs_buildskills_lead';

  var gateBuilt = false;
  var pendingRun = null;      // the download/copy waiting on this gate

  /* Someone who gave an address is never asked again. Someone who declined is
     left alone for the rest of the visit but may be asked on a later one:
     re-prompting on every skill in the same session is nagging, and never
     asking again after one decline throws away every future chance. */
  function hasLead() {
    try {
      return !!localStorage.getItem(LEAD_KEY) || !!sessionStorage.getItem(LEAD_KEY);
    } catch (e) {
      return true;   // storage blocked: never interrupt
    }
  }

  function releaseFile() {
    var run = pendingRun;
    pendingRun = null;
    $('#lead-gate').hidden = true;
    if (run) run();
  }

  function buildGate() {
    if (gateBuilt) return;
    gateBuilt = true;

    $('#lead-gate').innerHTML =
      // No heading here: the form carries its own ask, set in the HubSpot
      // form editor. Two stacked prompts read as a mistake.
      '<div class="hs-form-frame" id="hs-embed"' +
        ' data-region="' + HUBSPOT.region + '"' +
        ' data-form-id="' + HUBSPOT.form + '"' +
        ' data-portal-id="' + HUBSPOT.portal + '"></div>' +
      '<p class="lead-gate-skip">' +
        '<button type="button" class="linkish" data-skip>Skip, or grab the file if the form is stuck</button>' +
        ' The repo is MIT, so you can always clone it instead.' +
      '</p>';

    $('#lead-gate').querySelector('[data-skip]').addEventListener('click', function () {
      try { sessionStorage.setItem(LEAD_KEY, 'skipped'); } catch (e) {}
      releaseFile();
    });

    /* HubSpot signals submission by posting a window message, but the exact
       shape has changed across embed generations. Match loosely rather than
       pinning to one: a missed signal means someone hands over an address and
       gets nothing back, which is the worst outcome available here.

       Even if every match below fails, nobody is stranded. The skip link stays
       visible the whole time, so the file is always one click away and the
       address has already been captured. */
    window.addEventListener('message', function (e) {
      if (String(e.origin).indexOf('hsforms') === -1) return;
      var d = e.data;
      var name = d && (d.eventName || d.type || '');
      if (typeof d === 'string') name = d;
      if (String(name).toLowerCase().indexOf('submit') === -1) return;

      try { localStorage.setItem(LEAD_KEY, '1'); } catch (e2) {}
      // Let them see the thank-you HubSpot renders before the panel closes.
      setTimeout(releaseFile, 1200);
    });

    var s = document.createElement('script');
    s.src = HUBSPOT.src;
    s.defer = true;
    s.onerror = releaseFile;   // blocked or offline: do not withhold the file
    document.head.appendChild(s);
  }

  /* Wraps a take-away action. Runs it immediately for anyone who has already
     given an address; otherwise shows the form once, then runs it either way. */
  function gated(skill, run) {
    return function () {
      if (hasLead()) { run(); return; }
      pendingRun = run;
      buildGate();
      $('#lead-gate').hidden = false;
      $('#lead-gate').scrollIntoView({ block: 'nearest' });

      // Nothing rendered in time means blocked, broken or offline. Release it.
      setTimeout(function () {
        var frame = $('#hs-embed');
        var rendered = frame && (frame.querySelector('iframe, form') || frame.children.length);
        if (pendingRun === run && !rendered) releaseFile();
      }, HUBSPOT.renderTimeoutMs);
    };
  }

  // ---------- clipboard + download ----------

  function copy(text, btn) {
    var done = function () {
      if (!btn) return;
      var was = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = was; }, 1400);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* nothing sensible left */ }
    document.body.removeChild(ta);
  }

  function download(filename, text) {
    var url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------- wiring ----------

  function wire() {
    $('#search').addEventListener('input', function (e) {
      state.q = e.target.value.trim();
      render();
    });

    $('#facets').addEventListener('click', function (e) {
      var b = e.target.closest('.facet');
      if (!b) return;
      var c = b.dataset.category;
      var i = state.categories.indexOf(c);
      if (i === -1) state.categories.push(c); else state.categories.splice(i, 1);
      render();
    });

    $('#clear-filters').addEventListener('click', function () {
      state.q = '';
      state.categories = [];
      $('#search').value = '';
      render();
    });

    $('#index').addEventListener('click', function (e) {
      var row = e.target.closest('.row');
      if (row) openSkill(row.dataset.skill);
    });

    $('#detail').addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeDetail();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#detail').hidden) closeDetail();
      // "/" to search, unless you're already typing somewhere.
      if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
        e.preventDefault();
        $('#search').focus();
      }
    });

    document.addEventListener('click', function (e) {
      var b = e.target.closest('.copy-btn');
      if (!b) return;
      var el = $(b.dataset.copy);
      if (el) copy(el.textContent.trim(), b);
    });

    $('#install-tabs').addEventListener('click', function (e) {
      var t = e.target.closest('.tab');
      if (!t) return;
      $$('.tab').forEach(function (x) { x.classList.toggle('is-active', x === t); });
      $$('.tabpanel').forEach(function (p) {
        p.classList.toggle('is-active', p.dataset.panel === t.dataset.tab);
      });
    });

    window.addEventListener('popstate', function () { route(false); });
  }

  function route(push) {
    var m = location.hash.match(/^#skill\/(.+)$/);
    if (m) openSkill(decodeURIComponent(m[1]), push);
    else closeDetail(false);
  }

  fetch('site-data.json')
    .then(function (r) {
      if (!r.ok) throw new Error('site-data.json returned ' + r.status);
      return r.json();
    })
    .then(function (d) {
      DATA = d;
      renderFacets();
      render();
      wire();
      route(false);
    })
    .catch(function (err) {
      $('#index').innerHTML =
        '<p class="empty">Couldn\'t load the skill index (' + esc(err.message) + '). ' +
        'The repository itself is always the source of truth: ' +
        '<a href="https://github.com/GoodspeedStudio/buildskills/tree/main/skills">browse skills/ on GitHub</a>.</p>';
    });
})();
