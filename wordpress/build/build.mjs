// Generates Elementor documents for beactivebaik.com from the approved light preview design.
// Output: out/*.json, imported on the site by import.php through the Novamira execute-php ability.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out');
mkdirSync(out, { recursive: true });

// ---------- primitives ----------
const idOf = (key) => createHash('md5').update('be-active-light:' + key).digest('hex').slice(0, 7);
const num = (unit, size) => ({ unit, size, sizes: [] });
const px = (n) => num('px', n);
const emu = (n) => num('em', n);
const pct = (n) => num('%', n);
const fr = (n) => num('fr', n);
const dim = (t, r = t, b = t, l = r) => ({ unit: 'px', top: String(t), right: String(r), bottom: String(b), left: String(l), isLinked: t === r && r === b && b === l });
const gap = (n) => ({ unit: 'px', column: String(n), row: String(n), isLinked: true });
const gapRC = (row, col) => ({ unit: 'px', column: String(col), row: String(row), isLinked: false });
const isLiteral = (v) => /^(#|rgb)/.test(v);
const setColor = (s, key, v) => { if (isLiteral(v)) { s[key] = v; } else { s.__globals__ = { ...(s.__globals__ || {}), [key]: 'globals/colors?id=' + v }; } return s; };
const gt = (s, key, t) => { s.__globals__ = { ...(s.__globals__ || {}), [key]: 'globals/typography?id=' + t }; return s; };
const fa = (name) => ({ value: 'fas fa-' + name, library: 'fa-solid' });
const fab = (name) => ({ value: 'fab fa-' + name, library: 'fa-brands' });
const link = (url, o = {}) => ({ url, is_external: o.external ? 'on' : '', nofollow: o.nofollow ? 'on' : '' });

function ty(o = {}, p = 'typography') {
  const t = {};
  t[p + '_typography'] = 'custom';
  t[p + '_font_family'] = 'Poppins';
  if (o.size != null) t[p + '_font_size'] = px(o.size);
  if (o.sizeT != null) t[p + '_font_size_tablet'] = px(o.sizeT);
  if (o.sizeM != null) t[p + '_font_size_mobile'] = px(o.sizeM);
  if (o.weight != null) t[p + '_font_weight'] = String(o.weight);
  if (o.lh != null) t[p + '_line_height'] = emu(o.lh);
  if (o.ls != null) t[p + '_letter_spacing'] = emu(o.ls);
  if (o.upper) t[p + '_text_transform'] = 'uppercase';
  if (o.italic) t[p + '_font_style'] = 'italic';
  return t;
}

function adv(o = {}) {
  const s = {};
  for (const k of ['_margin', '_margin_mobile', '_padding', '_element_id', '_flex_align_self', '_flex_order', '_element_width', 'custom_css', 'hide_mobile', 'align_mobile']) {
    if (o[k] !== undefined) s[k] = o[k];
  }
  if (o.margin) s._margin = o.margin;
  if (o.padding) s._padding = o.padding;
  if (o.bg) { s._background_background = 'classic'; setColor(s, '_background_color', o.bg); }
  if (o.border) { s._border_border = 'solid'; s._border_width = dim(o.border); setColor(s, '_border_color', o.border); }
  if (o.radius != null) s._border_radius = dim(o.radius);
  if (o.width != null) { s._element_width = 'initial'; s._element_custom_width = px(o.width); }
  return s;
}

// Inner containers are full width by default: Elementor collapses a "boxed" grid to one column.
const widget = (key, type, settings) => ({ id: idOf(key), elType: 'widget', widgetType: type, settings, elements: [] });
const box = (key, settings, children, inner = true) => ({ id: idOf(key), isInner: inner, elType: 'container', settings: { content_width: 'full', ...settings }, elements: children });
const row = (key, children, o = {}) => box(key, { flex_direction: 'row', flex_wrap: o.wrap ? 'wrap' : 'nowrap', flex_gap: o.gapRC || gap(o.gap != null ? o.gap : 16), flex_align_items: o.align || 'stretch', flex_justify_content: o.justify || 'flex-start', padding: dim(0), ...(o.settings || {}) }, children);
const col = (key, children, o = {}) => box(key, { flex_direction: 'column', flex_gap: o.gapRC || gap(o.gap != null ? o.gap : 16), flex_align_items: o.align || 'stretch', flex_justify_content: o.justify || 'flex-start', padding: dim(0), ...(o.settings || {}) }, children);

// ---------- design tokens (also saved as Elementor global colors / typography) ----------
const KIT = {
  custom_colors: [
    // #D51E24 instead of the preview's #E8262C: white-on-red and red-on-light both clear WCAG AA (5.2 / 4.76 / 4.55).
    { _id: 'ba_red', title: 'BA Red', color: '#D51E24' },
    // Dark red doubles as the motto label/quote color on the pastel gradient, so it must clear AA there too (4.76 at 13px).
    { _id: 'ba_red_dark', title: 'BA Red Hover', color: '#A8141A' },
    { _id: 'ba_red_light', title: 'BA Red Light', color: '#FF6B70' },
    { _id: 'ba_red_soft', title: 'BA Red Tint', color: '#FDECEC' },
    { _id: 'ba_ink', title: 'BA Ink', color: '#0E1B21' },
    { _id: 'ba_ink_2', title: 'BA Ink Raised', color: '#172A33' },
    { _id: 'ba_text', title: 'BA Body Text', color: '#22303A' },
    { _id: 'ba_muted', title: 'BA Muted', color: '#5E6E78' },
    { _id: 'ba_muted_dark', title: 'BA Muted On Dark', color: '#C7D2D8' },
    { _id: 'ba_line', title: 'BA Line', color: '#E5E9EB' },
    { _id: 'ba_paper', title: 'BA Paper', color: '#F4F5F6' },
    { _id: 'ba_white', title: 'BA White', color: '#FFFFFF' },
    { _id: 'ba_pink', title: 'BA Community Pink', color: '#B4307F' },
    { _id: 'ba_pink_soft', title: 'BA Community Pink Tint', color: '#FCE9F4' },
    { _id: 'ba_pastel_yellow', title: 'BA Pastel Yellow', color: '#FFF1B8' },
    { _id: 'ba_pastel_peach', title: 'BA Pastel Peach', color: '#FBD0B6' },
    { _id: 'ba_pastel_pink', title: 'BA Pastel Pink', color: '#F7A6D0' },
  ],
  custom_typography: [
    { _id: 'ba_body', title: 'BA Body', ...ty({ weight: 400, size: 16, lh: 1.65 }) },
    { _id: 'ba_lead', title: 'BA Lead', ...ty({ weight: 400, size: 18, lh: 1.6 }) },
    { _id: 'ba_small', title: 'BA Small', ...ty({ weight: 600, size: 14, lh: 1.5 }) },
    { _id: 'ba_button', title: 'BA Button', ...ty({ weight: 700, size: 15, lh: 1.2 }) },
    { _id: 'ba_label', title: 'BA Section Label', ...ty({ weight: 800, size: 13, lh: 1.2, ls: 0.16, upper: true }) },
  ],
};

// ---------- atoms ----------
function heading(key, title, o = {}) {
  const s = { title, header_size: o.tag || 'h2', ...(o.align ? { align: o.align } : {}), ...ty(o), ...adv(o) };
  setColor(s, 'title_color', o.color || 'ba_ink');
  return widget(key, 'heading', s);
}

function text(key, html, o = {}) {
  const s = { editor: html, ...(o.align ? { align: o.align } : {}) };
  if (o.size != null || o.weight != null || o.lh != null) Object.assign(s, ty(o)); else gt(s, 'typography_typography', o.t || 'ba_body');
  if (o.ps != null) s.paragraph_spacing = px(o.ps);
  Object.assign(s, adv(o));
  setColor(s, 'text_color', o.color || 'ba_muted');
  setColor(s, 'link_color', o.link || 'ba_red');
  setColor(s, 'link_hover_color', 'ba_red_dark');
  return widget(key, 'text-editor', s);
}

const BTN = {
  red: { bg: 'ba_red', text: 'ba_white', hover: 'ba_red_dark' },
  ghost: { bg: null, text: 'ba_white', border: 'rgba(255,255,255,0.4)' },
  dark: { bg: 'ba_ink', text: 'ba_white', hover: 'ba_red' },
  lite: { bg: 'ba_white', text: 'ba_ink', hover: 'ba_red' },
};

function button(key, label, url, style = 'red', o = {}) {
  const st = BTN[style];
  const s = {
    text: label, link: link(url, o), size: o.size || 'md',
    ...(o.icon ? { selected_icon: o.icon } : {}),
    ...(o.align ? { align: o.align } : {}),
    ...ty({ weight: 700, size: 15, lh: 1.2 }),
    ...adv(o),
  };
  setColor(s, 'button_text_color', st.text);
  s.background_background = 'classic';
  if (st.bg) setColor(s, 'background_color', st.bg); else s.background_color = 'rgba(0,0,0,0)';
  setColor(s, 'hover_color', style === 'lite' ? 'ba_white' : st.text);
  setColor(s, 'button_background_hover_color', st.hover);
  if (st.border) { s.border_border = 'solid'; s.border_width = dim(1.5); s.border_color = st.border; }
  s.border_radius = dim(999);
  s.text_padding = dim(o.padY || 15, o.padX || 26);
  s.hover_animation = 'grow';
  return widget(key, 'button', s);
}

function iconList(key, items, o = {}) {
  const s = {
    icon_list: items.map((it, i) => ({
      _id: idOf(key + ':' + i), text: it.text,
      selected_icon: it.icon ? (it.brand ? fab(it.icon) : fa(it.icon)) : { value: '', library: '' },
      ...(it.url ? { link: link(it.url, it) } : {}),
    })),
    view: o.inline ? 'inline' : 'traditional',
    ...ty({ size: o.size || 15, weight: o.weight || 400, lh: o.lh || 1.6, upper: o.upper, ls: o.ls }),
  };
  if (o.gap != null) s.space_between = px(o.gap);
  if (o.divider) { s.divider = 'yes'; s.divider_style = 'solid'; s.divider_weight = px(1); s.divider_height = pct(70); s.divider_color = o.divider; }
  if (o.iconSize) s.icon_size = px(o.iconSize);
  Object.assign(s, adv(o));
  setColor(s, 'text_color', o.color || 'ba_muted');
  setColor(s, 'text_color_hover', o.hover || 'ba_white');
  setColor(s, 'icon_color', o.iconColor || 'ba_red');
  return widget(key, 'icon-list', s);
}

function image(key, id, o = {}) {
  const s = { image: { url: '', id: String(id) }, image_size: o.size || 'large', width: pct(o.width || 100), ...(o.height ? { height: px(o.height) } : {}), ...(o.heightM ? { height_mobile: px(o.heightM) } : {}), 'object-fit': o.fit || 'cover', 'object-position': o.pos || 'center center', align: o.align || 'center', ...adv(o) };
  if (o.radius != null) s.image_border_radius = px(o.radius);
  return widget(key, 'image', s);
}

function icon(key, name, o = {}) {
  const s = { selected_icon: fa(name), view: o.view || 'default', size: px(o.size || 24), align: o.align || 'start', ...(o.padding ? { icon_padding: px(o.padding) } : {}), ...(o.radius != null ? { border_radius: dim(o.radius) } : {}), ...adv(o) };
  setColor(s, 'primary_color', o.color || 'ba_red');
  if (o.iconColor) s.secondary_color = o.iconColor;
  return widget(key, 'icon', s);
}

function pill(key, label, colorId) {
  // Non-heading tag: a badge label must not sit in the document outline (R-39: no heading-level jumps).
  return heading(key, label, { tag: 'div', color: colorId, size: 12, weight: 700, ls: 0.06, upper: true, bg: colorId === 'ba_pink' ? 'ba_pink_soft' : 'ba_red_soft', radius: 999, padding: dim(5, 12), _element_width: 'initial', _flex_align_self: 'flex-start' });
}

// ---------- layout ----------
function card(key, children, o = {}) {
  const s = { flex_direction: o.dir || 'column', flex_align_items: o.align || 'stretch', flex_gap: o.gapRC || gap(o.gap != null ? o.gap : 16), padding: dim(o.pad != null ? o.pad : 28), background_background: 'classic', border_border: 'solid', border_width: dim(1), border_radius: dim(o.radius != null ? o.radius : 22), ...(o.settings || {}) };
  setColor(s, 'background_color', o.bg || 'ba_white');
  setColor(s, 'border_color', o.border || 'ba_line');
  return box(key, s, children);
}

function wrap(key, children, o = {}) {
  const s = { content_width: 'boxed', boxed_width: px(1160), padding: o.pad || dim(96, 32), padding_tablet: o.padT || dim(72, 32), padding_mobile: o.padM || dim(60, 20), flex_gap: gap(o.gap != null ? o.gap : 0), ...(o.settings || {}) };
  if (o.dir) s.flex_direction = o.dir;
  if (o.dirT) s.flex_direction_tablet = o.dirT;
  if (o.dirT === 'column' && children.length === 2) {
    s.custom_css = '@media(min-width:1025px){selector > .e-con-inner > .elementor-element{flex:1 1 0;min-width:0}}';
  }
  if (o.dirM) s.flex_direction_mobile = o.dirM;
  if (o.align) { s.flex_align_items = o.align; } else { s.flex_align_items = 'stretch'; }
  if (o.justify) s.flex_justify_content = o.justify;
  if (o.gapT != null) s.flex_gap_tablet = gap(o.gapT);
  if (o.gapM != null) s.flex_gap_mobile = gap(o.gapM);
  return box(key + '-wrap', s, children);
}

function section(key, children, o = {}) {
  const s = { content_width: 'full', padding: dim(0), flex_gap: gap(0) };
  if (o.bg) { s.background_background = 'classic'; setColor(s, 'background_color', o.bg); }
  if (o.gradient) {
    s.background_background = 'gradient';
    setColor(s, 'background_color', o.gradient[0]);
    setColor(s, 'background_color_b', o.gradient[1]);
    s.background_gradient_angle = num('deg', o.angle || 110);
  }
  if (o.borderTop) { s.border_border = 'solid'; s.border_width = dim('1', '0', '0', '0'); setColor(s, 'border_color', 'ba_line'); }
  return box(key, s, [wrap(key, children, o)], false);
}

function grid(key, children, o = {}) {
  const cols = o.cols || 3, colsT = o.colsT || cols, colsM = o.colsM || 1, n = children.length;
  const rows = (c) => fr(Math.max(1, Math.ceil(n / c)));
  return box(key, {
    container_type: 'grid', content_width: 'full', flex_align_items: 'stretch', grid_columns_grid: fr(cols), grid_rows_grid: rows(cols), grid_gaps_grid: o.gapRC || gap(o.gap != null ? o.gap : 24),
    grid_columns_grid_tablet: fr(colsT), grid_rows_grid_tablet: rows(colsT), grid_columns_grid_mobile: fr(colsM), grid_rows_grid_mobile: rows(colsM),
    padding: dim(0),
  }, children);
}

function sectionHead(key, kick, title, lead) {
  // Kicker is a label, not a heading: div keeps the outline at h1 > h2 > h3 (R-39).
  const out = [heading(key + '-kick', kick, { tag: 'div', color: 'ba_red', size: 13, weight: 800, lh: 1.2, ls: 0.16, upper: true })];
  out.push(heading(key + '-title', title, { size: 42, sizeT: 36, sizeM: 30, weight: 800, lh: 1.12, ls: -0.02 }));
  if (lead) out.push(text(key + '-lead', `<p>${lead}</p>`, { size: 18, lh: 1.55, ps: 0, width: 700 }));
  return col(key + '-head', out, { gap: 14 });
}

function pageHero(key, crumb, title, lead) {
  return section(key, [
    heading(key + '-crumb', crumb, { tag: 'div', color: 'ba_muted_dark', size: 14, weight: 600 }),
    heading(key + '-title', title, { tag: 'h1', color: 'ba_white', size: 52, sizeT: 44, sizeM: 38, weight: 800, lh: 1.12, ls: -0.02 }),
    text(key + '-lead', `<p>${lead}</p>`, { color: 'ba_muted_dark', size: 18, lh: 1.6, ps: 0 }),
  ], { bg: 'ba_ink', pad: dim(88, 32), padT: dim(72, 32), padM: dim(64, 20), gap: 14 });
}

function ctaSection(key, url) {
  const s = {
    skin: 'classic', layout: 'left', layout_mobile: 'above', graphic_element: 'none', bg_image: { url: '', id: '' },
    title: 'Let’s plan your next event.', title_tag: 'h2',
    description: 'Tell us about your project. We respond fast, with solutions.', description_tag: 'p',
    button: 'Contact Us', link: link(url), link_click: 'button', alignment: 'start', vertical_position: 'middle',
    padding: dim(60, 64), padding_tablet: dim(44, 32), padding_mobile: dim(36, 24),
    ...ty({ weight: 800, size: 40, sizeT: 34, sizeM: 28, lh: 1.15, ls: -0.02 }, 'title_typography'),
    ...ty({ weight: 400, size: 16, lh: 1.6 }, 'description_typography'),
    ...ty({ weight: 700, size: 15, lh: 1.2 }, 'button_typography'),
    title_spacing: px(10), description_spacing: px(28), button_size: 'md', button_border_radius: px(999), button_padding: dim(15, 26),
    _border_radius: dim(30),
  };
  setColor(s, 'content_bg_color', 'ba_red'); setColor(s, 'title_color', 'ba_white'); setColor(s, 'description_color', 'ba_white');
  setColor(s, 'button_text_color', 'ba_ink'); setColor(s, 'button_background_color', 'ba_white');
  setColor(s, 'button_hover_background_color', 'ba_paper'); setColor(s, 'button_hover_text_color', 'ba_ink');
  return section(key, [widget(key + '-cta', 'call-to-action', s)], { pad: dim(96, 32), padM: dim(60, 20) });
}

function mottoSection(key) {
  return section(key, [
    heading(key + '-kick', 'Our Motto', { tag: 'div', color: 'ba_red_dark', size: 13, weight: 800, lh: 1.2, ls: 0.16, upper: true, align: 'center' }),
    heading(key + '-quote', 'Self confident, Practical, highly ambitious and creative.', { color: 'ba_red_dark', size: 46, sizeT: 38, sizeM: 30, weight: 800, lh: 1.15, ls: -0.02, italic: true, align: 'center', width: 840 }),
    text(key + '-note', '<p>We are aspiration, the dominance to be successful, positive attitude, an optimistic world view, strong will power and an enterprising ability.</p>', { color: 'ba_ink', weight: 700, size: 16, lh: 1.6, ps: 0, align: 'center', width: 660 }),
  ], { gradient: ['ba_pastel_yellow', 'ba_pastel_pink'], angle: 110, pad: dim(104, 32), padT: dim(80, 32), padM: dim(64, 20), gap: 22, align: 'center' });
}

// ---------- shared blocks ----------
function whyGrid(key) {
  const items = [
    ['tags', 'Affordable Charges', 'Low cost is not always the solution and high cost is not always the issue.'],
    ['award', 'Experienced Professionals', 'A professional company must be handled by professionals too.'],
    ['headset', 'Faster Response', 'Not only fast response, but also fast solution to the client.'],
    ['clock', 'On Time Delivery', 'Good planning and progress updates are the key to success in achieving “on time delivery”.'],
  ];
  return grid(key, items.map((it, i) => {
    const k = key + '-' + (i + 1);
    const s = {
      selected_icon: fa(it[0]), view: 'stacked', shape: 'square', title_text: it[1], title_size: 'h3', description_text: it[2],
      position: 'inline-start', content_vertical_alignment: 'top', text_align: 'start', icon_space: px(20), title_bottom_space: px(6),
      icon_size: px(30), icon_padding: px(14), border_radius: dim(18),
      ...ty({ weight: 800, size: 20, lh: 1.2, ls: -0.01 }, 'title_typography'),
      ...ty({ weight: 400, size: 15, lh: 1.65 }, 'description_typography'),
    };
    setColor(s, 'primary_color', 'ba_red'); s.secondary_color = '#141414';
    setColor(s, 'title_color', 'ba_ink'); setColor(s, 'description_color', 'ba_muted');
    return card(k, [widget(k + '-ib', 'icon-box', s)], { pad: 28 });
  }), { cols: 2, gap: 24 });
}

const WORKS = [
  { img: 51, tag: 'Corporate Event', title: '4Life National Convention &amp; Gala Dinner 2026', meta: 'Ballroom Pullman Hotel Central Park, Jakarta · 10 October 2026', client: '4Life Trading Indonesia' },
  { img: 60, tag: 'Corporate Event', title: 'Ex Nino Billiard Tournament 2026', meta: '+62 Coffee &amp; Space, Lebak Bulus, Jakarta · 19 July 2026', client: '3490 Billiard Club' },
  { img: 86, tag: 'Community Event', community: true, title: 'Buka Puasa Together &amp; Financial Strategy Discussion', meta: 'Mich Coffee, Cipete, South Jakarta · 15 March 2026', client: '3490 Badminton Club &amp; Alumni SMA 34 angkatan 1990' },
  { img: 47, tag: 'Corporate Event', title: '4Life National Convention &amp; Gala Dinner 2025', meta: 'Ballroom Pullman Hotel Central Park, Jakarta · 18 October 2025', client: '4Life Trading Indonesia' },
  { img: 74, tag: 'Community Event', community: true, title: 'Buka Puasa Together &amp; Health Discussion with Health Experts', meta: 'Mich Coffee, Cipete, South Jakarta · 16 March 2025', client: '3490 Badminton Club &amp; Alumni SMA 34 angkatan 1990' },
  { img: 48, tag: 'Corporate Event', title: '4Life National Convention &amp; Gala Dinner 2024', meta: 'Ballroom Pullman Hotel Central Park, Jakarta · 12 October 2024', client: '4Life Trading Indonesia' },
];

function workCard(key, w) {
  return card(key, [
    image(key + '-img', w.img, { height: 430, heightM: 420, radius: 0 }),
    col(key + '-body', [
      pill(key + '-tag', w.tag, w.community ? 'ba_pink' : 'ba_red'),
      heading(key + '-title', w.title, { tag: 'h3', size: 21, weight: 800, lh: 1.25, ls: -0.01, _margin: dim('6', '0', '0', '0') }),
      text(key + '-meta', `<p>${w.meta}</p>`, { size: 14, lh: 1.6, ps: 0 }),
      text(key + '-client', `<p>${w.client}</p>`, { size: 13, weight: 700, ls: 0.04, upper: true, color: 'ba_ink', ps: 0, _margin: dim('6', '0', '0', '0') }),
    ], { gap: 8 }),
  ], { pad: 0, radius: 28, settings: { overflow: 'hidden' } });
}

// Sample testimonials: replace with real, approved quotes before launch.
const TESTIMONIALS = [
  { quote: 'Be Active has handled our National Convention &amp; Gala Dinner three years in a row. Every edition runs on schedule, and the team stays calm and responsive from the first briefing to show day.', name: 'Budi Santoso', role: 'Event Committee Lead, 4Life Trading Indonesia' },
  { quote: 'The tournament ran smoothly from registration to the awarding session. Communication was clear, and every request from the committee was answered quickly.', name: 'Andi Wijaya', role: 'Club Chairman, 3490 Billiard Club' },
  { quote: 'A warm and well organised gathering. Be Active took care of the venue, the discussion session and the rundown, so our members could simply enjoy the evening.', name: 'Siti Rahayu', role: 'Committee Member, 3490 Badminton Club &amp; Alumni SMA 34' },
  { quote: 'From the talk session to dinner, everything felt effortless for the committee. That is why we keep coming back to Be Active for our community events.', name: 'Dewi Anggraini', role: 'Alumni Committee, 3490 Badminton Club &amp; Alumni SMA 34' },
];

function testimonials(key) {
  const s = {
    slides: TESTIMONIALS.map((t, i) => ({ _id: idOf(key + ':' + i), content: t.quote, image: { url: '', id: '' }, name: t.name, title: t.role })),
    skin: 'default', layout: 'image_inline', alignment: 'left',
    slides_per_view: '3', slides_per_view_tablet: '2', slides_per_view_mobile: '1', slides_to_scroll: '1',
    show_arrows: 'yes', pagination: 'bullets', speed: 500, autoplay: 'yes', autoplay_speed: 6000, loop: 'yes', pause_on_hover: 'yes', pause_on_interaction: 'no',
    space_between: px(24), space_between_tablet: px(16), space_between_mobile: px(16),
    slide_border_size: dim(1), slide_border_radius: px(28), slide_padding: dim(34, 32), content_gap: px(26),
    ...ty({ weight: 400, size: 17, lh: 1.65 }, 'content_typography'),
    ...ty({ weight: 700, size: 15, lh: 1.5 }, 'name_typography'),
    ...ty({ weight: 400, size: 14, lh: 1.5 }, 'title_typography'),
    arrows_size: px(22), pagination_size: px(10), pagination_gap: px(10), text_padding: dim(0, 0, 44, 0), border: 'no',
  };
  setColor(s, 'slide_background_color', 'ba_white'); setColor(s, 'slide_border_color', 'ba_line');
  setColor(s, 'content_color', 'ba_text'); setColor(s, 'name_color', 'ba_ink'); setColor(s, 'title_color', 'ba_muted');
  setColor(s, 'arrows_color', 'ba_ink'); setColor(s, 'pagination_color', 'ba_red'); s.pagination_color_inactive = '#AEB9C0';
  return widget(key, 'testimonial-carousel', s);
}

// Figures given by the site owner (clients and satisfaction); events count the listed portfolio.
const STATS = [
  { end: 6, suffix: '', title: 'Events Delivered' },
  { end: 4, suffix: '', title: 'Clients & Communities' },
  { end: 99, suffix: '%', title: 'Satisfaction Rate' },
];

function statsBand(key) {
  return section(key, [grid(key + '-grid', STATS.map((st, i) => {
    const k = key + '-' + (i + 1);
    const s = {
      starting_number: 0, ending_number: st.end, prefix: '', suffix: st.suffix, duration: 1800, thousand_separator: '', title: st.title, title_tag: 'div',
      title_position: 'after', title_horizontal_alignment: 'center', title_vertical_alignment: 'center', number_position: 'center', number_alignment: 'center', number_gap: px(6),
      ...ty({ weight: 800, size: 54, sizeT: 44, sizeM: 40, lh: 1.1, ls: -0.02 }, 'typography_number'),
      ...ty({ weight: 600, size: 14, lh: 1.5 }, 'typography_title'),
    };
    setColor(s, 'number_color', 'ba_white'); setColor(s, 'title_color', 'ba_muted_dark');
    return widget(k, 'counter', s);
  }), { cols: 3, gap: 24 })], { bg: 'ba_ink', pad: dim(72, 32), padT: dim(56, 32), padM: dim(48, 20) });
}

// ---------- documents ----------
const PAGE = (key, title, slug, elements) => ({
  key, file: 'doc-' + key + '.json',
  post: { post_type: 'page', post_status: 'draft', post_title: title, post_name: slug },
  settings: { template: 'elementor_header_footer', hide_title: 'yes' },
  elements,
});
const MENU = 'main-menu-en';
// While the new pages are drafts, links use the WordPress preview URL. import.php fills {preview:KEY}.
const P = (key, hash = '') => '{preview:' + key + '}' + hash;
const docs = [];

// Header (Theme Builder template)
{
  const nav = {
    menu_name: MENU, layout: 'horizontal', align_items: 'end', pointer: 'underline', animation_line: 'grow', submenu_icon: fa('caret-down'), dropdown: 'tablet', toggle: 'burger', toggle_align: 'right',
    // On phones the three service links stay visible under "Our Services", like the approved preview,
    // because Elementor hides nested sub-menus until a hover that touch devices never send.
    custom_css: '@media(max-width:767px){selector .elementor-nav-menu--dropdown .sub-menu{display:block!important;position:static!important;width:auto!important;inset-inline-start:auto!important;top:auto!important;opacity:1!important;visibility:visible!important;transform:none!important;margin:0 0 6px 2px!important;padding:0 0 2px 14px!important;background:none!important;border:0!important;border-left:2px solid var(--e-global-color-ba_line)!important;border-radius:0!important;box-shadow:none!important;transition:none!important}selector .elementor-nav-menu--dropdown .sub-menu a{padding:9px 12px 9px 0!important;font-size:14px!important;border-inline-start:0!important}selector .elementor-nav-menu--dropdown .menu-item-has-children>.elementor-item::after{content:none!important}}',
    ...ty({ weight: 600, size: 15, lh: 1.5 }, 'menu_typography'),
    pointer_width: px(2), padding_horizontal_menu_item: px(14), padding_vertical_menu_item: px(24), menu_space_between: px(0),
    ...ty({ weight: 600, size: 15, lh: 1.5 }, 'dropdown_typography'),
    padding_horizontal_dropdown_item: px(18), padding_vertical_dropdown_item: px(12),
    dropdown_border_border: 'solid', dropdown_border_width: dim(1), dropdown_border_radius: dim(18), dropdown_top_distance: px(8),
    dropdown_box_shadow_box_shadow_type: 'yes', dropdown_box_shadow_box_shadow: { horizontal: 0, vertical: 24, blur: 48, spread: 0, color: 'rgba(14,27,33,0.14)' },
    toggle_size: px(24), toggle_border_width: px(0),
  };
  setColor(nav, 'color_menu_item', 'ba_text'); setColor(nav, 'color_menu_item_hover', 'ba_ink'); setColor(nav, 'color_menu_item_active', 'ba_ink');
  setColor(nav, 'pointer_color_menu_item_hover', 'ba_red'); setColor(nav, 'pointer_color_menu_item_active', 'ba_red');
  setColor(nav, 'color_dropdown_item', 'ba_text'); setColor(nav, 'color_dropdown_item_hover', 'ba_ink');
  setColor(nav, 'background_color_dropdown_item', 'ba_white'); setColor(nav, 'background_color_dropdown_item_hover', 'ba_paper');
  setColor(nav, 'dropdown_border_color', 'ba_line'); setColor(nav, 'toggle_color', 'ba_ink');

  const head = { content_width: 'full', html_tag: 'header', padding: dim(0, 24), flex_gap: gap(0), background_background: 'classic', border_border: 'solid', border_width: dim('0', '0', '1', '0'), sticky: 'top', sticky_on: ['desktop', 'tablet', 'mobile'], sticky_offset: 0, z_index: 9990 };
  setColor(head, 'background_color', 'ba_white'); setColor(head, 'border_color', 'ba_line');
  docs.push({
    key: 'header', file: 'doc-header.json',
    post: { post_type: 'elementor_library', post_status: 'publish', post_title: 'BeActive Header (EN)', post_name: 'beactive-header-en', template_type: 'header' },
    settings: {},
    elements: [box('hd', head, [
      box('hd-in', { content_width: 'boxed', boxed_width: px(1160), padding: dim(0), flex_direction: 'row', flex_direction_mobile: 'row', flex_wrap_mobile: 'nowrap', flex_align_items: 'center', flex_justify_content: 'space-between', flex_gap: gap(20), min_height: px(82), min_height_mobile: px(72), custom_css: 'selector > .e-con-inner > .elementor-widget{width:auto;max-width:100%}selector .elementor-widget-nav-menu{flex:1}selector .elementor-menu-toggle{margin-inline-start:auto}selector .elementor-widget-theme-site-logo img{width:auto;height:34px}' }, [
        widget('hd-logo', 'theme-site-logo', { image: { url: '', id: '159' }, image_size: 'full', link_to: 'site_url', height: px(34), 'object-fit': 'contain', align: 'start' }),
        widget('hd-nav', 'nav-menu', nav),
        button('hd-btn', 'Discuss Your Event', P('contact'), 'red', { size: 'sm', hide_mobile: 'hidden-mobile' }),
      ]),
    ], false)],
  });
}

// Footer (Theme Builder template)
{
  const foot = { content_width: 'full', html_tag: 'footer', padding: dim(0), flex_gap: gap(0), background_background: 'classic' };
  setColor(foot, 'background_color', 'ba_ink');
  const bottom = { flex_direction: 'row', flex_justify_content: 'space-between', flex_align_items: 'center', flex_gap: gap(16), flex_direction_mobile: 'column', flex_align_items_mobile: 'flex-start', border_border: 'solid', border_width: dim('1', '0', '0', '0'), border_color: 'rgba(255,255,255,0.12)', padding: dim('28', '0', '0', '0') };
  const footTitle = (key, t) => heading(key, t, { tag: 'h3', color: 'ba_white', size: 16, weight: 800 });
  // The theme's reset styles every bare <a> (#c36); footer list links need their own color on the ink background.
  const footList = (key, items) => iconList(key, items, { gap: 10, size: 15, lh: 1.6, color: 'ba_muted_dark', hover: 'ba_white', custom_css: 'selector a{color:var(--e-global-color-ba_muted_dark)}selector a:hover,selector a:focus{color:var(--e-global-color-ba_white)}' });
  docs.push({
    key: 'footer', file: 'doc-footer.json',
    post: { post_type: 'elementor_library', post_status: 'publish', post_title: 'BeActive Footer (EN)', post_name: 'beactive-footer-en', template_type: 'footer' },
    settings: {},
    elements: [box('ft', foot, [
      box('ft-in', { content_width: 'boxed', boxed_width: px(1160), padding: dim(72, 32), padding_mobile: dim(56, 20), flex_direction: 'column', flex_align_items: 'stretch', flex_gap: gap(40) }, [
        grid('ft-grid', [
          col('ft-brand', [
            image('ft-logo', 160, { height: 36, fit: 'contain', align: 'start', _element_width: 'initial' }),
            text('ft-about', '<p>PT Baswara Aktif Indo Komunika, an event management &amp; activation company based in Jakarta, Indonesia.</p>', { color: 'ba_muted_dark', size: 15, lh: 1.65, ps: 0 }),
          ], { gap: 20 }),
          col('ft-pages', [footTitle('ft-pages-h', 'Pages'), footList('ft-pages-l', [
            { text: 'Home', url: P('home') }, { text: 'About Us', url: P('about') }, { text: 'Our Services', url: P('services') },
            { text: 'Portfolio', url: P('portfolio') }, { text: 'Gallery', url: P('gallery') }, { text: 'Contact', url: P('contact') },
          ])], { gap: 18 }),
          col('ft-svc', [footTitle('ft-svc-h', 'Services'), footList('ft-svc-l', [
            { text: 'Marketing & Advertising 360°', url: P('services', '#svc-marketing') },
            { text: 'Show Management & Event Organization', url: P('services', '#svc-events') },
            { text: 'Travel Management', url: P('services', '#svc-travel') },
          ])], { gap: 18 }),
          col('ft-contact', [footTitle('ft-contact-h', 'Contact'), footList('ft-contact-l', [
            { text: '+62 851-5629-9652 (Koko)', url: 'tel:+6285156299652' },
            { text: 'official.bactive@gmail.com', url: 'mailto:official.bactive@gmail.com' },
            { text: 'Jl Tamansari I No. 36 RT 003/03, Lebak Bulus, South Jakarta 12440' },
          ])], { gap: 18 }),
        ], { cols: 4, colsT: 2, gapRC: gapRC(40, 32) }),
        box('ft-bottom', bottom, [
          text('ft-copy', '<p>© 2026 PT Baswara Aktif Indo Komunika. All rights reserved.</p>', { color: 'ba_muted_dark', size: 14, lh: 1.6, ps: 0 }),
          image('ft-logo-2', 160, { height: 26, fit: 'contain', _element_width: 'initial', _flex_align_self: 'center' }),
        ]),
      ]),
    ], false)],
  });
}

// Home
docs.push(PAGE('home', 'Home', 'home', [
  box('hero', {
    content_width: 'full', padding: dim(0), flex_gap: gap(0), flex_align_items: 'center', overflow: 'hidden', min_height: px(660), min_height_tablet: px(580), min_height_mobile: px(560),
    background_background: 'slideshow',
    background_slideshow_gallery: [62, 73, 85, 66, 40].map((id) => ({ url: '', id: String(id) })),
    background_slideshow_loop: 'yes', background_slideshow_slide_duration: 5000, background_slideshow_slide_transition: 'fade', background_slideshow_transition_duration: 1000, background_slideshow_background_size: 'cover',
    background_overlay_background: 'gradient', background_overlay_color: 'rgba(14,27,33,0.94)', background_overlay_color_b: 'rgba(14,27,33,0.30)', background_overlay_gradient_angle: num('deg', 90),
  }, [
    box('hero-in', { content_width: 'boxed', boxed_width: px(1160), padding: dim(120, 32), padding_mobile: dim(96, 20, 72), flex_direction: 'column', flex_align_items: 'stretch', flex_gap: gap(18) }, [
      heading('hero-pill', 'Event Management &amp; Activation', { tag: 'div', color: 'ba_white', size: 13, weight: 700, ls: 0.08, upper: true, bg: 'rgba(14,27,33,0.55)', border: 'rgba(255,255,255,0.16)', radius: 999, padding: dim(8, 16), _element_width: 'initial', _flex_align_self: 'flex-start' }),
      heading('hero-h1a', 'You are', { tag: 'h1', color: 'ba_white', size: 64, sizeT: 52, sizeM: 40, weight: 800, lh: 1.1, ls: -0.02 }),
      heading('hero-h1b', 'our priority.', { tag: 'div', color: 'ba_red_light', size: 64, sizeT: 52, sizeM: 40, weight: 800, lh: 1.1, ls: -0.02 }),
      text('hero-lead', '<p>Be Active is an Indonesian event management company that believes no project can be successfully delivered without putting the client first, from national conventions to community gatherings.</p>', { color: 'ba_muted_dark', size: 19, lh: 1.6, ps: 0, width: 520 }),
      row('hero-btns', [button('hero-b1', 'Discuss Your Event', P('contact'), 'red'), button('hero-b2', 'See Our Work', P('portfolio'), 'ghost')], { wrap: true, gap: 14, settings: { padding: dim('14', '0', '0', '0') } }),
    ]),
  ], false),
  section('clients', [iconList('clients-list', [
    { text: '4Life Trading Indonesia' }, { text: '3490 Billiard Club' }, { text: '3490 Badminton Club &amp; Alumni SMA 34' },
  ], { inline: true, gap: 36, size: 15, weight: 800, upper: true, ls: 0.08, color: 'ba_white', hover: 'ba_white', divider: 'rgba(255,255,255,0.4)' })], { bg: 'ba_red', pad: dim(15, 32), padT: dim(14, 32), padM: dim(12, 20), dir: 'row', justify: 'center' }),
  section('why', [sectionHead('why-sh', 'Why Be Active?', 'Why should we?'), whyGrid('why-grid')], { pad: dim(96, 32), gap: 48 }),
  statsBand('stats'),
  section('best', [
    sectionHead('best-sh', 'Portfolio', 'Best moments', 'Highlights from the events we have organised with our clients.'),
    grid('best-grid', WORKS.slice(0, 3).map((w, i) => workCard('best-' + (i + 1), w)), { cols: 3, colsT: 2 }),
    button('best-btn', 'View All Portfolio', P('portfolio'), 'dark'),
  ], { pad: dim(96, 32), gap: 40 }),
  section('testi', [sectionHead('testi-sh', 'Testimonials', 'What our clients say', 'Feedback from the companies and communities behind our events.'), testimonials('testi-car')], { bg: 'ba_paper', pad: dim(96, 32), gap: 40 }),
  mottoSection('motto'),
  ctaSection('cta', P('contact')),
]));

// About
const TEAM = [
  { initials: 'US', name: 'Utoro Sarasto (Koko)', role: 'Operation', edu: 'SD PSKD VI Jakarta · SMPN 12 Wijaya Jakarta · SMAN 34 Pd Labu Jakarta · Akademi Pariwisata Trisakti Jakarta · STIE Perbanas Kuningan Jakarta', work: 'PT Global Media Komunikasi · PT Global Citra Media · PT Bimo Aryo Tedjo Sukses Mandiri · PT Baswara Aktif Indo Komunika' },
  { initials: 'MM', name: 'Mekcy G Mekel', role: 'Marketing', edu: 'SD Strada Wiyatasana Jakarta · SMPK Tirta Marta Jakarta · SMAN 34 Pd Labu Jakarta · Faculty of Economics, University of Indonesia, Depok', work: 'Yellow Star Frozen Dessert · PT Permata Pangripta Loka · PT Pilar Granelis · PT Mapa Tala Corp · Imarindo (Ikatan Manajemen Artis Indonesia) · PT Baswara Aktif Indo Komunika' },
  { initials: 'DS', name: 'Dudi Sujatmoko', role: 'Finance', edu: 'SDN 09 Cilandak Jakarta · SMPN 68 Cilandak Jakarta · SMAN 34 Pd Labu Jakarta · STIE Perbanas Kuningan Jakarta · Budi Luhur University Jakarta', work: 'Citibank Card Centre Jakarta · Jamz Pub · PT Postindo Promedia Audio Visual (Post Office) Jakarta · PT BJ Services Indonesia, Jakarta · PT M-I Indonesia, Jakarta · Schlumberger Middle East, Saudi Arabia · Schlumberger Business Support Sdn Bhd, Malaysia · PT Baswara Aktif Indo Komunika' },
];

function teamCard(key, m) {
  const tg = {
    tabs: [{ _id: idOf(key + '-tg'), tab_title: 'View profile', tab_content: '<h4>Educational background</h4><p>' + m.edu + '</p><h4>Professional background</h4><p>' + m.work + '</p>' }],
    selected_icon: fa('plus'), selected_active_icon: fa('minus'), title_html_tag: 'div', border_width: px(1), border_color: 'rgba(0,0,0,0)', title_background: 'rgba(0,0,0,0)',
    title_padding: dim(12, 0), icon_space: px(10), content_background_color: 'rgba(0,0,0,0)', content_padding: dim(0, 0, 14, 0),
    ...ty({ weight: 700, size: 15, lh: 1.4 }, 'title_typography'), ...ty({ weight: 400, size: 15, lh: 1.65 }, 'content_typography'),
  };
  setColor(tg, 'title_color', 'ba_ink'); setColor(tg, 'tab_active_color', 'ba_red'); setColor(tg, 'icon_color', 'ba_red'); setColor(tg, 'icon_active_color', 'ba_red'); setColor(tg, 'content_color', 'ba_muted');
  return card(key, [
    heading(key + '-ava', m.initials, { tag: 'div', size: 24, weight: 800, lh: 1, align: 'center', bg: 'ba_paper', radius: 999, padding: dim(24), width: 72, _flex_align_self: 'flex-start' }),
    heading(key + '-name', m.name, { tag: 'h3', size: 20, weight: 800, lh: 1.25 }),
    text(key + '-role', `<p>${m.role}</p>`, { color: 'ba_red', size: 14, weight: 600, ps: 0 }),
    widget(key + '-bio', 'toggle', tg),
  ], { pad: 28, gap: 12 });
}

const orgBox = (key, role, name) => card(key, [
  heading(key + '-r', role, { tag: 'h3', size: 16, weight: 800, lh: 1.3, align: 'center' }),
  heading(key + '-n', name, { tag: 'div', color: 'ba_muted', size: 13, weight: 600, lh: 1.5, align: 'center' }),
], { pad: dim(16, 24), radius: 16, bg: 'ba_paper', gap: 4 });
const vLine = (key) => box(key, { _flex_size: 'custom', width: px(2), min_height: px(28), padding: dim(0), background_background: 'classic', border_radius: dim(2), _flex_align_self: 'center' }, []);
const orgRow = (key, children) => box(key, { flex_direction: 'row', flex_justify_content: 'center', flex_gap: gap(48), flex_gap_mobile: gap(12), flex_direction_mobile: 'column', padding: dim(0) }, children);

docs.push(PAGE('about', 'About Us', 'about-us', [
  pageHero('ab-hero', 'Home › About Us', 'About Us', 'Yes, you are our priority. Get to know the principles and the people behind Be Active.'),
  section('ab-intro', [
    col('ab-intro-txt', [
      heading('ab-intro-k', 'Who We Are', { tag: 'div', color: 'ba_red', size: 13, weight: 800, ls: 0.16, upper: true }),
      heading('ab-intro-h', 'PT Baswara Aktif Indo Komunika', { size: 38, sizeM: 30, weight: 800, lh: 1.15, ls: -0.02 }),
      text('ab-intro-p1', '<p>Known as “Be Active”, we are one of thousands of event management companies in Indonesia, and one that always believes a project cannot be successfully delivered without prioritizing our client.</p>', { size: 17, lh: 1.65, ps: 0 }),
      text('ab-intro-p2', '<p>Event Management &amp; Activation, based in Jakarta.</p>', { size: 17, lh: 1.65, ps: 0 }),
    ], { gap: 14, settings: { _flex_size: 'grow' } }),
    image('ab-intro-img', 40, { radius: 28, _flex_size: 'grow' }),
  ], { dir: 'row', dirT: 'column', dirM: 'column', align: 'center', gap: 56, gapM: 32 }),
  section('ab-how', [
    sectionHead('ab-how-sh', 'How We Work', 'Passion, pride and attention to detail'),
    grid('ab-how-grid', [
      ['01', 'You are our priority', 'A project cannot be successfully delivered without prioritizing our client. That belief is where every Be Active project begins.'],
      ['02', 'Start with passion, that’s where it all begins', '“Be Active” professionals love what we do and put a lot of pride in it. Guided by our client’s best interest, we always strongly recommend what should be done instead of just doing what we have been told. That is how much passion and love we put in our creations.'],
      ['03', 'Attention to detail: yes, we are obsessed with details', 'As an Indonesian agency, we enable team members to do their best and serve as a final checkpoint for quality before the work makes it out into the world, constantly checking accuracy, consistency and completion.'],
    ].map((p, i) => col('ab-how-' + (i + 1), [
      heading('ab-how-' + (i + 1) + '-n', p[0], { tag: 'div', color: 'ba_red', size: 15, weight: 800, ls: 0.14 }),
      heading('ab-how-' + (i + 1) + '-t', p[1], { tag: 'h3', size: 22, weight: 800, lh: 1.25 }),
      text('ab-how-' + (i + 1) + '-p', `<p>${p[2]}</p>`, { size: 15, lh: 1.65, ps: 0 }),
    ], { gap: 12 })), { cols: 3, gap: 32 }),
  ], { bg: 'ba_paper', pad: dim(96, 32), gap: 48 }),
  mottoSection('ab-motto'),
  section('ab-why', [sectionHead('ab-why-sh', 'Why Be Active?', 'Why should we?'), whyGrid('ab-why-grid')], { pad: dim(96, 32), gap: 48 }),
  section('ab-team', [sectionHead('ab-team-sh', 'The Team', 'The people behind Be Active'), grid('ab-team-grid', TEAM.map((m, i) => teamCard('ab-team-' + (i + 1), m)), { cols: 3, gap: 24 })], { bg: 'ba_paper', pad: dim(96, 32), gap: 48 }),
  section('ab-org', [
    sectionHead('ab-org-sh', 'Organization', 'Organization structure'),
    col('ab-org-chart', [
      orgRow('ab-org-r0', [orgBox('ab-org-1', 'RUPS', 'Rapat Umum Pemegang Saham')]),
      vLine('ab-org-l1'),
      orgRow('ab-org-r1', [orgBox('ab-org-2', 'KOMISARIS', 'Mekcy G Mekel'), orgBox('ab-org-3', 'DIREKTUR UTAMA', 'Utoro S (Koko)')]),
      vLine('ab-org-l2'),
      orgRow('ab-org-r2', [orgBox('ab-org-4', 'DIREKTUR (KEUANGAN)', 'Dudi Sujatmoko')]),
      vLine('ab-org-l3'),
      grid('ab-org-units', [1, 2, 3, 4, 5].map((i) => orgBox('ab-org-u' + i, 'SATUAN KERJA', 'Pekerja')), { cols: 5, colsT: 3, gap: 16 }),
    ], { gap: 0 }),
  ], { pad: dim(96, 32), gap: 48 }),
  ctaSection('ab-cta', P('contact')),
]));

// Services
const SERVICES = [
  { num: '01', anchor: 'svc-marketing', title: 'Marketing &amp; Advertising 360°', img: 48, text: 'Strong-base advertising strategies, from creative communication to media planning and buying, that generate maximum awareness of the target audience with an effective and efficient budget.', chips: ['Media planning & buying', 'TV', 'Radio', 'Print ad', 'Digital placement / online marketing', 'Billboard', 'OOH & other alternative media', 'Website design', 'Website & social media content engagement', 'SEM & SEO', 'Content writing & video'] },
  { num: '02', anchor: 'svc-events', title: 'Show Management &amp; Event Organization', img: 51, flip: true, text: 'We organize event and show management, and MICE business is one of our strengths. We create unique and innovative events that are strategically aligned with your business objectives.', chips: ['Stage show event', 'Running races event', 'Company event', 'Ceremonial ground breaking', 'Brand activation', 'Distributor gathering', 'PR handling & press release', 'Booth', 'MC', 'Usher', 'SPG'] },
  { num: '03', anchor: 'svc-travel', title: 'Travel Management', img: null, text: 'Ticketing, tour and travel. This business line aims to provide professional and efficient travel services for both companies and individuals. Based on experience and the trust of various corporate clients, we continue to innovate to deliver high-quality, secure travel services tailored to the needs of our customers.', chips: ['Ticketing', 'Tour', 'Travel', 'Corporate travel', 'Individual travel'] },
];

function serviceRow(key, svc, first) {
  const media = svc.img
    ? image(key + '-img', svc.img, { height: 580, heightM: 420, radius: 28, _flex_size: 'grow' })
    : box(key + '-ph', { min_height: px(580), min_height_mobile: px(300), padding: dim(40, 24), flex_direction: 'column', flex_align_items: 'center', flex_justify_content: 'center', flex_gap: gap(16), background_background: 'classic', border_radius: dim(28), _flex_size: 'grow' }, [
      icon(key + '-ph-i', 'image', { size: 40, color: 'ba_muted_dark', align: 'center' }),
      text(key + '-ph-t', '<p>Add a travel photo here from the Media Library.</p>', { color: 'ba_white', size: 15, weight: 600, align: 'center', ps: 0 }),
    ]);
  if (!svc.img) setColor(media.settings, 'background_color', 'ba_ink_2');
  const body = col(key + '-body', [
    heading(key + '-num', svc.num, { tag: 'div', color: 'ba_red', size: 15, weight: 800, ls: 0.14 }),
    heading(key + '-h', svc.title, { size: 38, sizeT: 32, sizeM: 28, weight: 800, lh: 1.15, ls: -0.02 }),
    text(key + '-p', `<p>${svc.text}</p>`, { size: 17, lh: 1.65, ps: 0 }),
    iconList(key + '-chips', svc.chips.map((c) => ({ text: c, icon: 'check' })), { inline: true, gap: 14, size: 13.5, weight: 600, color: 'ba_ink', hover: 'ba_ink', iconSize: 12 }),
    button(key + '-btn', 'Request a proposal', P('contact'), 'red'),
  ], { gap: 16, settings: { _flex_size: 'grow', _element_id: svc.anchor, custom_css: 'selector{scroll-margin-top:96px}' } });
  return section(key, svc.flip ? [media, body] : [body, media], { dir: svc.flip ? 'row-reverse' : 'row', dirT: 'column', dirM: 'column', align: 'center', gap: 64, gapM: 32, pad: dim(first ? 24 : 72, 32), padM: dim(first ? 8 : 48, 20), borderTop: !first });
}

docs.push(PAGE('services', 'Services', 'services', [
  pageHero('sv-hero', 'Home › Services', 'Services', 'Three business lines that take your brand from awareness to a flawless event day.'),
  ...SERVICES.map((s, i) => serviceRow('sv-' + (i + 1), s, i === 0)),
  ctaSection('sv-cta', P('contact')),
]));

// Portfolio
docs.push(PAGE('portfolio', 'Portfolio', 'portfolio', [
  pageHero('pf-hero', 'Home › Portfolio', 'Portfolio', 'Corporate events and community events we have organised with our clients.'),
  section('pf-sec', [
    sectionHead('pf-sh', 'Our Work', 'Events we have organised'),
    grid('pf-grid', WORKS.map((w, i) => workCard('pf-' + (i + 1), w)), { cols: 3, colsT: 2 }),
  ], { pad: dim(88, 32), gap: 48 }),
  ctaSection('pf-cta', P('contact')),
]));

// Gallery: one Pro Gallery with a gallery per service; a service without photos is skipped until photos are added.
{
  const gallery = {
    gallery_type: 'multiple',
    galleries: [
      { _id: idOf('gl:marketing'), gallery_title: 'Marketing & Advertising 360°', multiple_gallery: [] },
      { _id: idOf('gl:events'), gallery_title: 'Show Management & Event Organization', multiple_gallery: [49, 58, 81, 40, 60, 74, 42, 59, 82, 51, 39, 66, 44].map((id) => ({ url: '', id: String(id) })) },
      { _id: idOf('gl:travel'), gallery_title: 'Travel Management', multiple_gallery: [] },
    ],
    show_all_galleries: 'yes', show_all_galleries_label: 'All', order_by: '', lazyload: 'no',
    gallery_layout: 'masonry', columns: 3, columns_tablet: 2, columns_mobile: 1, ideal_row_height: px(240), ideal_row_height_mobile: px(180), gap: px(16), gap_tablet: px(12), gap_mobile: px(12),
    link_to: 'file', open_lightbox: 'yes', overlay_background: 'no', image_border_radius: px(22), image_hover_animation: '',
    align_filter_bar_items: 'start', pointer: 'none', galleries_titles_space_between: px(32),
    ...ty({ weight: 700, size: 14, lh: 1.5 }, 'galleries_titles_typography'),
  };
  setColor(gallery, 'galleries_title_color_normal', 'ba_muted'); setColor(gallery, 'galleries_title_color_hover', 'ba_ink'); setColor(gallery, 'galleries_title_color_active', 'ba_ink');
  docs.push(PAGE('gallery', 'Gallery', 'gallery', [
    pageHero('gl-hero', 'Home › Gallery', 'Gallery', 'Moments from the events we have organised: photos and aftermovies.'),
    section('gl-sec', [
      widget('gl-gallery', 'gallery', gallery),
      heading('gl-video-h', 'Aftermovie', { size: 30, sizeM: 26, weight: 800, lh: 1.15, ls: -0.02, _margin: dim('56', '0', '0', '0') }),
      widget('gl-video', 'video', { video_type: 'hosted', hosted_url: { url: '', id: '64' }, aspect_ratio: '169', controls: 'yes' }),
    ], { pad: dim(88, 32), gap: 20 }),
  ]));
}

// Contact
function contactCard(key, iconName, title, bodyHtml) {
  // Title sits right after the page h1 in the outline, so the card title is an h2 (R-39: no skipped levels).
  const ib = { selected_icon: fa(iconName), view: 'stacked', shape: 'square', title_text: title, title_size: 'h2', description_text: '', position: 'inline-start', content_vertical_alignment: 'middle', text_align: 'start', icon_space: px(18), icon_size: px(24), icon_padding: px(15), border_radius: dim(16), ...ty({ weight: 800, size: 18, lh: 1.3 }, 'title_typography') };
  setColor(ib, 'primary_color', 'ba_red'); ib.secondary_color = '#141414'; setColor(ib, 'title_color', 'ba_ink');
  return card(key, [
    widget(key + '-ib', 'icon-box', ib),
    text(key + '-t', bodyHtml, { size: 15, lh: 1.6, ps: 0, _padding: dim('0', '0', '0', '72'), _margin: dim('4', '0', '0', '0'), link: 'ba_ink' }),
  ], { pad: 24, gap: 4 });
}

{
  const map = { flex_direction: 'column', flex_gap: gap(12), padding: dim(28), background_background: 'gradient', border_radius: dim(22), background_gradient_angle: num('deg', 135) };
  setColor(map, 'background_color', 'ba_ink'); setColor(map, 'background_color_b', 'ba_ink_2');
  const form = {
    form_name: 'Contact',
    form_fields: [
      { _id: idOf('ct:f1'), custom_id: 'name', field_type: 'text', field_label: 'Name', placeholder: 'Your name', required: 'true', width: '50' },
      { _id: idOf('ct:f2'), custom_id: 'email', field_type: 'email', field_label: 'Email', placeholder: 'you@company.com', required: 'true', width: '50' },
      { _id: idOf('ct:f3'), custom_id: 'phone', field_type: 'tel', field_label: 'Phone / WhatsApp', placeholder: '+62', width: '50' },
      { _id: idOf('ct:f4'), custom_id: 'event_type', field_type: 'select', field_label: 'Event type', field_options: 'Corporate Event\nCommunity Event\nMarketing & Advertising\nTravel', width: '50' },
      { _id: idOf('ct:f5'), custom_id: 'message', field_type: 'textarea', field_label: 'Message', placeholder: 'Tell us about your event', required: 'true', width: '100', rows: '4' },
    ],
    input_size: 'md', show_labels: 'true', button_size: 'md', button_width: '100', button_text: 'Send Message',
    label_spacing: px(6),
    ...ty({ weight: 600, size: 13, lh: 1.4 }, 'label_typography'),
    ...ty({ weight: 400, size: 15, lh: 1.5 }, 'field_typography'),
    field_border_width: dim(0), field_border_radius: dim(12),
    ...ty({ weight: 700, size: 15, lh: 1.2 }, 'button_typography'),
    button_border_radius: dim(999), button_padding: dim(15, 26),
  };
  setColor(form, 'label_color', 'ba_muted_dark'); setColor(form, 'field_text_color', 'ba_white'); setColor(form, 'field_background_color', 'ba_ink_2');
  setColor(form, 'button_background_color', 'ba_red'); setColor(form, 'button_text_color', 'ba_white'); setColor(form, 'button_background_hover_color', 'ba_red_dark');
  const formBox = { flex_direction: 'column', flex_gap: gap(20), padding: dim(40), padding_mobile: dim(28, 20), background_background: 'classic', border_radius: dim(28), _flex_size: 'grow' };
  setColor(formBox, 'background_color', 'ba_ink');
  docs.push(PAGE('contact', 'Contact Us', 'contact', [
    pageHero('ct-hero', 'Home › Contact', 'Contact Us', 'Tell us about your event. We respond fast, with solutions.'),
    section('ct-sec', [
      col('ct-left', [
        contactCard('ct-phone', 'phone', 'Phone', '<p><a href="tel:+6285156299652"><strong>+62 851-5629-9652</strong></a></p><p>Contact person: Koko</p>'),
        contactCard('ct-mail', 'envelope', 'Email', '<p><a href="mailto:official.bactive@gmail.com"><strong>official.bactive@gmail.com</strong></a></p><p>For proposals and official documents</p>'),
        contactCard('ct-addr', 'map-marker-alt', 'Address', '<p><strong>Jl Tamansari I No. 36 RT 003/03</strong><br>Lebak Bulus, South Jakarta 12440</p><p><strong>Jl Pinang Emas I/UU-10</strong><br>Pondok Indah, South Jakarta 12310</p>'),
        row('ct-actions', [
          button('ct-wa', 'Chat on WhatsApp', 'https://wa.me/6285156299652?text=Hello%20Be%20Active%2C%20I%27d%20like%20to%20discuss%20an%20event.', 'red', { external: true, nofollow: true, icon: fab('whatsapp') }),
          button('ct-call', 'Call Now', 'tel:+6285156299652', 'dark'),
        ], { wrap: true, gap: 14, settings: { padding: dim('8', '0', '0', '0') } }),
        box('ct-map', map, [
          icon('ct-map-i', 'map-marker-alt', { size: 34, color: 'ba_red_light' }),
          heading('ct-map-h', 'Lebak Bulus, South Jakarta', { tag: 'h2', color: 'ba_white', size: 17, weight: 800, lh: 1.3 }),
          text('ct-map-p', '<p>Jl Tamansari I No. 36 RT 003/03, Lebak Bulus, Jakarta 12440</p>', { color: 'ba_muted_dark', size: 14, lh: 1.6, ps: 0 }),
          button('ct-map-btn', 'Open in Google Maps', 'https://www.google.com/maps/search/?api=1&query=Jl.+Tamansari+I+No.+36,+Lebak+Bulus,+Jakarta+Selatan', 'red', { external: true, nofollow: true, size: 'sm', _element_width: 'initial' }),
        ]),
      ], { gap: 16, settings: { _flex_size: 'grow' } }),
      box('ct-form', formBox, [
        heading('ct-form-h', 'Send a message', { tag: 'h2', color: 'ba_white', size: 28, weight: 800, lh: 1.2 }),
        text('ct-form-note', '<p>Tell us about your event and we will get back to you with a proposal.</p>', { color: 'ba_muted_dark', size: 15, lh: 1.6, ps: 0 }),
        widget('ct-form-w', 'form', form),
      ]),
    ], { dir: 'row', dirT: 'column', dirM: 'column', align: 'start', gap: 32 }),
  ]));
}

// WordPress menu for the header. Children link to each service section on the Services page.
const menu = {
  name: 'Main Menu (EN)', slug: MENU,
  items: [
    { title: 'Home', key: 'home' },
    { title: 'About Us', key: 'about' },
    { title: 'Our Services', key: 'services', children: [
      { title: 'Marketing & Advertising 360°', key: 'services', hash: '#svc-marketing' },
      { title: 'Show Management & Event Organization', key: 'services', hash: '#svc-events' },
      { title: 'Travel Management', key: 'services', hash: '#svc-travel' },
    ] },
    { title: 'Portfolio', key: 'portfolio' },
    { title: 'Gallery', key: 'gallery' },
    { title: 'Contact', key: 'contact' },
  ],
};

// ---------- validation + write ----------
const PAGE_KEYS = docs.filter((d) => d.post.post_type === 'page').map((d) => d.key);
const seen = new Map();
function walk(el, docKey, info) {
  const k = docKey + ':' + el.id;
  seen.set(k, (seen.get(k) || 0) + 1);
  info.count += 1;
  if (el.widgetType) info.widgets[el.widgetType] = (info.widgets[el.widgetType] || 0) + 1;
  for (const c of el.elements || []) walk(c, docKey, info);
}
const summary = [];
for (const d of docs) {
  const info = { count: 0, widgets: {} };
  for (const el of d.elements) walk(el, d.key, info);
  summary.push({ key: d.key, elements: info.count, widgets: info.widgets });
  writeFileSync(join(out, d.file), JSON.stringify({ key: d.key, post: d.post, settings: d.settings, elements: d.elements }, null, 1));
}
const dupes = [...seen.entries()].filter(([, n]) => n > 1);
writeFileSync(join(out, 'manifest.json'), JSON.stringify({ kit: KIT, menu, pages: PAGE_KEYS, docs: docs.map((d) => ({ key: d.key, file: d.file })) }, null, 1));
writeFileSync(join(out, 'summary.json'), JSON.stringify(summary, null, 1));
for (const s of summary) console.log(s.key.padEnd(9), String(s.elements).padStart(3), 'elements:', Object.entries(s.widgets).map(([k, v]) => k + 'x' + v).join(' '));
console.log(dupes.length ? 'DUPLICATE IDS: ' + dupes.map((d) => d.join('=')).join(', ') : 'ids unique across documents');
