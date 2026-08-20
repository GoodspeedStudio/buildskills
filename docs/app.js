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

  /* The agents a skill runs inside, as opposed to the platforms a site is
     built on. Site-level rather than per-skill: SKILL.md is one open format and
     every skill here is plain markdown, so what varies is the agent's
     directory, not the file. */
  var AGENTS = [
    { label: 'Claude Code',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#D97757" d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/></svg>' },
    { label: 'Codex',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#0D0D0D" d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/></svg>' },
    { label: 'Cursor',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#000000" d="M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23"/></svg>' },
    { label: 'Windsurf',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#0B100F" d="M23.55 5.067c-1.2038-.002-2.1806.973-2.1806 2.1765v4.8676c0 .972-.8035 1.7594-1.7597 1.7594-.568 0-1.1352-.286-1.4718-.7659l-4.9713-7.1003c-.4125-.5896-1.0837-.941-1.8103-.941-1.1334 0-2.1533.9635-2.1533 2.153v4.8957c0 .972-.7969 1.7594-1.7596 1.7594-.57 0-1.1363-.286-1.4728-.7658L.4076 5.1598C.2822 4.9798 0 5.0688 0 5.2882v4.2452c0 .2147.0656.4228.1884.599l5.4748 7.8183c.3234.462.8006.8052 1.3509.9298 1.3771.313 2.6446-.747 2.6446-2.0977v-4.893c0-.972.7875-1.7593 1.7596-1.7593h.003a1.798 1.798 0 0 1 1.4718.7658l4.9723 7.0994c.4135.5905 1.05.941 1.8093.941 1.1587 0 2.1515-.9645 2.1515-2.153v-4.8948c0-.972.7875-1.7594 1.7596-1.7594h.194a.22.22 0 0 0 .2204-.2202v-4.622a.22.22 0 0 0-.2203-.2203Z"/></svg>' },
    { label: 'Lovable',
      svg: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">' +
           '<defs><linearGradient id="lvGrad" x1="0.35" y1="0" x2="0.1" y2="1">' +
           '<stop offset="0%" stop-color="#FF7A00"/>' +
           '<stop offset="38%" stop-color="#FB4A6B"/>' +
           '<stop offset="62%" stop-color="#D64BC8"/>' +
           '<stop offset="100%" stop-color="#5C6BFF"/>' +
           '</linearGradient></defs>' +
           '<path fill="url(#lvGrad)" d="M0 7A7 7 0 0 1 14 7v3h3a7 7 0 0 1 0 14H7a7 7 0 0 1-7-7V7z"/>' +
           '</svg>' },
  ];

  function agentStrip() {
    return AGENTS.map(function (a) {
      return '<span class="tool-tile" role="img" aria-label="' + esc(a.label) + '" title="' +
             esc(a.label) + '">' + a.svg + '</span>';
    }).join('');
  }

  /* Tool marks. Real logos, not monograms: two Ws and two Ss are
     indistinguishable at 22px, which defeats the point of showing a mark at
     all. Each sits on a white tile so the brand colour carries the
     recognition. Inline SVG rather than a sprite or a CDN, because the whole
     site is three files and should stay that way. */
  var TOOLS = {
    'figma': {
      label: 'Figma',
      svg: '<svg viewBox="0 0 38 57" width="10" height="15" aria-hidden="true">' +
           '<path fill="#1abcfe" d="M19 28.5a9.5 9.5 0 1119 0 9.5 9.5 0 01-19 0z"/>' +
           '<path fill="#0acf83" d="M0 47.5A9.5 9.5 0 019.5 38H19v9.5a9.5 9.5 0 11-19 0z"/>' +
           '<path fill="#ff7262" d="M19 0v19h9.5a9.5 9.5 0 100-19H19z"/>' +
           '<path fill="#f24e1e" d="M0 9.5A9.5 9.5 0 009.5 19H19V0H9.5A9.5 9.5 0 000 9.5z"/>' +
           '<path fill="#a259ff" d="M0 28.5A9.5 9.5 0 009.5 38H19V19H9.5A9.5 9.5 0 000 28.5z"/>' +
           '</svg>'
    },
    'framer': {
      label: 'Framer',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#0055FF" d="M4 0h16v8h-8zM4 8h16l-8 8H4zM4 16h8v8z"/></svg>'
    },
    'webflow': { label: 'Webflow',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#146EF5" d="m24 4.515-7.658 14.97H9.149l3.205-6.204h-.144C9.566 16.713 5.621 18.973 0 19.485v-6.118s3.596-.213 5.71-2.435H0V4.515h6.417v5.278l.144-.001 2.622-5.277h4.854v5.244h.144l2.72-5.244H24Z"/></svg>' },
    'wordpress': { label: 'WordPress',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#21759B" d="M21.469 6.825c.84 1.537 1.318 3.3 1.318 5.175 0 3.979-2.156 7.456-5.363 9.325l3.295-9.527c.615-1.54.82-2.771.82-3.864 0-.405-.026-.78-.07-1.11m-7.981.105c.647-.03 1.232-.105 1.232-.105.582-.075.514-.93-.067-.899 0 0-1.755.135-2.88.135-1.064 0-2.85-.15-2.85-.15-.585-.03-.661.855-.075.885 0 0 .54.061 1.125.09l1.68 4.605-2.37 7.08L5.354 6.9c.649-.03 1.234-.1 1.234-.1.585-.075.516-.93-.065-.896 0 0-1.746.138-2.874.138-.2 0-.438-.008-.69-.015C4.911 3.15 8.235 1.215 12 1.215c2.809 0 5.365 1.072 7.286 2.833-.046-.003-.091-.009-.141-.009-1.06 0-1.812.923-1.812 1.914 0 .89.513 1.643 1.06 2.531.411.72.89 1.643.89 2.977 0 .915-.354 1.994-.821 3.479l-1.075 3.585-3.9-11.61.001.014zM12 22.784c-1.059 0-2.081-.153-3.048-.437l3.237-9.406 3.315 9.087c.024.053.05.101.078.149-1.12.393-2.325.609-3.582.609M1.211 12c0-1.564.336-3.05.935-4.39L7.29 21.709C3.694 19.96 1.212 16.271 1.211 12M12 0C5.385 0 0 5.385 0 12s5.385 12 12 12 12-5.385 12-12S18.615 0 12 0"/></svg>' },
    'squarespace': { label: 'Squarespace',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#101010" d="M22.655 8.719c-1.802-1.801-4.726-1.801-6.564 0l-7.351 7.35c-.45.45-.45 1.2 0 1.65.45.449 1.2.449 1.65 0l7.351-7.351c.899-.899 2.362-.899 3.264 0 .9.9.9 2.364 0 3.264l-7.239 7.239c.9.899 2.362.899 3.263 0l5.589-5.589c1.836-1.838 1.836-4.763.037-6.563zm-2.475 2.437c-.451-.45-1.201-.45-1.65 0l-7.354 7.389c-.9.899-2.361.899-3.262 0-.45-.45-1.2-.45-1.65 0s-.45 1.2 0 1.649c1.801 1.801 4.726 1.801 6.564 0l7.351-7.35c.449-.487.449-1.239.001-1.688zm-2.439-7.35c-1.801-1.801-4.726-1.801-6.564 0l-7.351 7.351c-.45.449-.45 1.199 0 1.649s1.2.45 1.65 0l7.395-7.351c.9-.899 2.371-.899 3.27 0 .451.45 1.201.45 1.65 0 .421-.487.421-1.199-.029-1.649h-.021zm-2.475 2.437c-.45-.45-1.2-.45-1.65 0l-7.351 7.389c-.899.9-2.363.9-3.265 0-.9-.899-.9-2.363 0-3.264l7.239-7.239c-.9-.9-2.362-.9-3.263 0L1.35 8.719c-1.8 1.8-1.8 4.725 0 6.563 1.801 1.801 4.725 1.801 6.564 0l7.35-7.351c.451-.488.451-1.238 0-1.688h.002z"/></svg>' },
    'shopify': { label: 'Shopify',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#7AB55C" d="M15.337 23.979l7.216-1.561s-2.604-17.613-2.625-17.73c-.018-.116-.114-.192-.211-.192s-1.929-.136-1.929-.136-1.275-1.274-1.439-1.411c-.045-.037-.075-.057-.121-.074l-.914 21.104h.023zM11.71 11.305s-.81-.424-1.774-.424c-1.447 0-1.504.906-1.504 1.141 0 1.232 3.24 1.715 3.24 4.629 0 2.295-1.44 3.76-3.406 3.76-2.354 0-3.54-1.465-3.54-1.465l.646-2.086s1.245 1.066 2.28 1.066c.675 0 .975-.545.975-.932 0-1.619-2.654-1.694-2.654-4.359-.034-2.237 1.571-4.416 4.827-4.416 1.257 0 1.875.361 1.875.361l-.945 2.715-.02.01zM11.17.83c.136 0 .271.038.405.135-.984.465-2.064 1.639-2.508 3.992-.656.213-1.293.405-1.889.578C7.697 3.75 8.951.84 11.17.84V.83zm1.235 2.949v.135c-.754.232-1.583.484-2.394.736.466-1.777 1.333-2.645 2.085-2.971.193.501.309 1.176.309 2.1zm.539-2.234c.694.074 1.141.867 1.429 1.755-.349.114-.735.231-1.158.366v-.252c0-.752-.096-1.371-.271-1.871v.002zm2.992 1.289c-.02 0-.06.021-.078.021s-.289.075-.714.21c-.423-1.233-1.176-2.37-2.508-2.37h-.115C12.135.209 11.669 0 11.265 0 8.159 0 6.675 3.877 6.21 5.846c-1.194.365-2.063.636-2.16.674-.675.213-.694.232-.772.87-.075.462-1.83 14.063-1.83 14.063L15.009 24l.927-21.166z"/></svg>' },
    'search-console': { label: 'Search Console',
      svg: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
           '<path fill="#458CF5" d="M8.548 1.156L6.832 2.872v1.682h1.716zm0 3.398v.035H6.832v-.035H3.386L0 7.844v3.577h2.826V8.94c0-.525.429-.954.954-.954h16.476c.525 0 .954.43.954.954v2.48h2.754V7.844l-3.386-3.29H17.3v.035h-1.717v-.035zm7.035 0H17.3V2.872l-1.717-1.716zM8.679 1.188V2.84h6.773V1.188zm11.471 7.07a.834.834 0 00-.132.01l-.543.002c-5.216.014-10.432-.008-15.648.01-.435-.063-.794.436-.716.883v2.264h17.812c-.016-.888.045-1.782-.034-2.666-.104-.342-.427-.502-.739-.502zm-15.422.634a.689.698 0 01.689.698.689.698 0 01-.689.697.689.698 0 01-.688-.697.689.698 0 01.688-.698zm2.134 0a.689.698 0 01.689.698.689.698 0 01-.689.697.689.698 0 01-.688-.697.689.698 0 01.688-.698zM.036 11.645v9.156c0 1.05.858 1.908 1.907 1.908h.883V11.645zm21.174 0v11.064h.882c1.05 0 1.908-.858 1.908-1.908v-9.156zM4.057 13.133v6.85h6.137v-6.85zm13.243.021v3.777l-1.708.977-1.708-.977v-3.758a4.006 4.006 0 000 7.23v2.441h3.457v-2.442a4.006 4.006 0 00-.041-7.248zm-13.243 8.26v1.43h7.925v-1.43z"/></svg>' },
    'ahrefs': { label: 'Ahrefs', bg: '#054ADA', mono: 'a' }
  };

  function toolTile(key) {
    var t = TOOLS[key];
    if (!t) return '';
    var inner = t.svg || '<span class="tool-mono">' + esc(t.mono) + '</span>';
    var bg = t.bg ? ' style="background:' + t.bg + '"' : '';
    return '<span class="tool-tile' + (t.bg ? ' tool-tile--solid' : '') + '"' + bg +
           ' role="img" aria-label="' + esc(t.label) + '" title="' + esc(t.label) + '">' +
           inner + '</span>';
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
      return '<span class="tool-works">Works with</span>' +
             w.map(toolTile).join('');
    }
    return '<span class="tool-works">Needs</span>' +
           s.tools.map(toolTile).join('') +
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
      $$('[data-agents]').forEach(function (el) { el.innerHTML = agentStrip(); });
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
