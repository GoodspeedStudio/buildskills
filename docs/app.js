/* buildskills site — reads site-data.json, renders the library.
   No framework and no build step: tools/build-site-data.py is the only
   generator, and everything below runs against its output. */

(function () {
  'use strict';

  var DATA = null;
  var state = { q: '', categories: [], sort: 'category' };

  // Stage order, so "By stage" reads as the order you'd actually hit them in.
  var STAGE_ORDER = ['Plan', 'Design', 'Build', 'Launch', 'Grow'];
  var STAGE_NOTE = {
    'Plan':   'Before anyone designs anything',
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
  function mode(skill) {
    if (skill.mode) return skill.mode;
    return /this skill (edits|edits and publishes)/i.test(skill.content) ? 'writes' : 'reports';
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
    'wordpress':      { label: 'WordPress',      bg: '#21759B', mono: 'W' },
    'squarespace':    { label: 'Squarespace',    bg: '#1A1A1A', mono: 'S' },
    'shopify':        { label: 'Shopify',        bg: '#5E8E3E', mono: 'S' }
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
  /* A skill with no dependency has reach, not a gap. Saying "works with Framer,
     Webflow, Squarespace" answers the question someone actually has; "no tools
     required" answers one nobody asked. */
  function toolStrip(s) {
    if (!s.tools.length) {
      var w = (s.worksWith || []).filter(function (x) { return x.indexOf('any') !== 0; });
      if (!w.length) return '';
      var named = w.slice(0, 3).map(toolLabel).join(', ');
      var rest = w.length > 3 ? ' +' + (w.length - 3) : '';
      return '<span class="tool-works">Works with ' + esc(named) + esc(rest) + '</span>';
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
          (mode(s) === 'reports' ? '' : '<span class="writes">' + esc(mode(s)) + '</span>') +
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
    var MODE_LABEL = {
      writes:  'Writes to your site',
      makes:   'Produces an artefact, touches nothing',
      reports: 'Read-only — reports, never rewrites'
    };
    meta.push('<span>' + MODE_LABEL[mode(s)] + '</span>');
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
    if (!s.tools.length && (s.worksWith || []).length) {
      rows = '<div class="tool-row"><span class="tool-row-label">Works with</span>' +
             s.worksWith.map(function (k) {
               if (k.indexOf('any') === 0) {
                 return '<span class="tool-none">' + esc(k) + '</span>';
               }
               return '<span class="tool-chip">' + toolTile(k) +
                      '<span>' + esc(toolLabel(k)) + '</span></span>';
             }).join('') + '</div>';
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

    /* One skill, not the library. Curl rather than a package command because
       it works on any agent that reads SKILL.md, and because it is verifiable:
       the path it fetches is the path shown. */
    $('#skill-install').textContent =
      'mkdir -p ~/.claude/skills/' + s.name + ' && curl -sL ' +
      'https://raw.githubusercontent.com/GoodspeedStudio/buildskills/main/' + s.path +
      ' -o ~/.claude/skills/' + s.name + '/SKILL.md';

    $('#view-source').href = DATA.marketplace.repository + '/blob/main/' + s.path;
    var copyBtn = $('#copy-skill'), dlBtn = $('#download-skill');
    copyBtn.onclick = gated(s, function () { copy(s.content, copyBtn); });
    dlBtn.onclick = gated(s, function () { download(s.name + '.md', s.content); });
    // The gate node is created on demand, so it may not exist yet. Guard it:
    // this reset sits upstream of the drawer opening, and throwing here means
    // no drawer at all.
    var gate = document.getElementById('lead-gate');
    if (gate) { gate.hidden = true; gate.innerHTML = ''; }

    $('#detail').hidden = false;
    document.body.style.overflow = 'hidden';
    $('.detail-panel').scrollTop = 0;
    var close = $('.close');
    if (close) close.focus();   // move focus into the dialog, not just open it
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

     Kit rather than HubSpot, for two reasons. The form is our own markup, so it
     looks like the rest of the page instead of a cross-origin iframe. And Kit
     answers honestly: a bad request returns 401 with a message, where HubSpot's
     forms endpoint returned 200 and stored nothing, four times, indistinguishably
     from success.

     Three rules regardless of provider:
       - fail open. An outage, an ad blocker or a 4s stall must never stop
         someone getting the file. The action runs either way.
       - ask once, remembered locally.
       - always skippable, and say why. Anyone who wants the file without giving
         an address can clone the repo, and pretending otherwise would be the one
         dishonest thing on the site. */

  /* Kit's public form endpoint. No API key: the form id is the whole address,
     the same one Kit's own embed posts to, and it sends
     access-control-allow-origin: * so a browser POST from here is fine. Nothing
     secret ships in this file. */
  var KIT = {
    endpoint: 'https://app.kit.com/forms/9824643/subscriptions',
    timeoutMs: 4000
  };
  var LEAD_KEY = 'gs_buildskills_lead';

  function hasLead() {
    try {
      return !!localStorage.getItem(LEAD_KEY) || !!sessionStorage.getItem(LEAD_KEY);
    } catch (e) {
      return true;   // storage blocked: never interrupt
    }
  }

  function subscribe(firstname, email) {
    return Promise.race([
      fetch(KIT.endpoint, {
        method: 'POST',
        mode: 'no-cors',              // Kit answers with a 302 to its thank-you page
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email_address: email, first_name: firstname })
      }),
      new Promise(function (resolve) { setTimeout(resolve, KIT.timeoutMs); })
    ]);
  }

  function gated(skill, run) {
    return function () {
      // Until Kit is configured, never hold a file hostage to a form that
      // cannot store anything.
      if (hasLead()) { run(); return; }
      openGate($('#detail-actions-anchor') || null, run);
    };
  }

  /* The gate is one node, moved to wherever it was triggered: below a locked
     install command, or inside the skill drawer. */
  function gateNode() {
    var el = document.getElementById('lead-gate');
    if (!el) {
      el = document.createElement('div');
      el.id = 'lead-gate';
      el.className = 'lead-gate';
    }
    return el;
  }

  function openGate(anchor, run) {
    var el = gateNode();
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor.nextSibling);
    el.hidden = false;
    el.innerHTML =
      '<p class="lead-gate-ask">Want to know when we add skills?</p>' +
      '<form class="lead-gate-form" novalidate>' +
        '<input name="firstname" type="text" placeholder="First name" autocomplete="given-name" required>' +
        '<input name="email" type="email" placeholder="Email" autocomplete="email" required>' +
        '<button type="submit" class="btn btn-primary">Send it</button>' +
      '</form>' +
      '<p class="lead-gate-skip">' +
        '<button type="button" class="linkish" data-skip>No thanks, just give me the file</button>' +
        ' The repo is MIT, so you can always clone it instead.' +
      '</p>';

    var form = el.querySelector('form');
    var done = function () { el.hidden = true; el.innerHTML = ''; run(); };

    el.querySelector('[data-skip]').addEventListener('click', function () {
      try { sessionStorage.setItem(LEAD_KEY, 'skipped'); } catch (e) {}
      done();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fn = form.firstname.value.trim();
      var em = form.email.value.trim();
      if (!fn || em.indexOf('@') === -1) { form.classList.add('is-invalid'); return; }
      form.querySelector('button').textContent = 'Sending';
      try { localStorage.setItem(LEAD_KEY, '1'); } catch (e2) {}
      subscribe(fn, em).then(done, done);   // fail open in both directions
    });

    form.firstname.focus();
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
      var b = e.target.closest('.copy');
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
      // Counts derive from the data. Hard-coded ones go stale the first time a
      // skill is added, and nobody notices until a reader does.
      var words = ['zero','one','two','three','four','five','six','seven','eight',
                   'nine','ten','eleven','twelve','thirteen','fourteen','fifteen'];
      var n = DATA.skills.length;
      $$('[data-count]').forEach(function (el) {
        var w = words[n] || String(n);
        if (el.dataset.count === 'cap') w = w.charAt(0).toUpperCase() + w.slice(1);
        el.textContent = w;
      });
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
