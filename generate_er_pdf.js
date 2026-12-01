// ER Diagram PDF Generator — Spotify-Style Music Streaming Platform — A4 LANDSCAPE
// Run: node generate_er_pdf.js

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'ER_Diagram_Music_Streaming_Platform.pdf');

// A4 Landscape: 841.89 x 595.28 pts
const doc = new PDFDocument({
  size: 'A4',
  layout: 'landscape',
  margin: 0,
  info: {
    Title:   'Music Streaming Platform — Final ER Diagram',
    Author:  'Usman Mubarak (SP25-BSE-044)',
    Subject: 'Spotify-Style Relational Database — 3NF Normalized Schema',
    Creator: 'DB Project Generator'
  }
});
doc.pipe(fs.createWriteStream(OUT));

// ───────────────────────────────────────────────────────────────
//  COLOURS
// ───────────────────────────────────────────────────────────────
const C = {
  bg:       '#0d1117',
  card:     '#161b22',
  cardBdr:  '#30363d',
  pk:       '#d29922',   // amber
  fk:       '#6e7eff',   // indigo
  uk:       '#3fb950',   // green
  ck:       '#f85149',   // red
  text:     '#c9d1d9',
  muted:    '#8b949e',
  line:     '#58a6ff',
  white:    '#ffffff',
  accent:   '#6e7eff',
  header:   '#0d1117',
};

const ENTITY_COLORS = {
  USERS:             '#388bfd',
  ARTISTS:           '#bc8cff',
  ALBUMS:            '#ffa657',
  GENRES:            '#39d353',
  TRACKS:            '#ff7b72',
  PLAYLISTS:         '#3fb950',
  PLAYLIST_TRACK:    '#d29922',
  LISTENING_HISTORY: '#f778ba',
};

// ───────────────────────────────────────────────────────────────
//  PAGE DIMENSIONS
// ───────────────────────────────────────────────────────────────
const PW = doc.page.width;   // 841.89
const PH = doc.page.height;  // 595.28

const BANNER_H = 44;
const FOOTER_H = 18;
const USABLE_Y = BANNER_H + 6;
const USABLE_H = PH - BANNER_H - FOOTER_H - 10;

// ───────────────────────────────────────────────────────────────
//  ENTITY LAYOUT  (A4 landscape grid)
//  4 columns across, rows staggered for relationship clarity
//  Column X positions: 12, 220, 428, 636
//  Entity width: 196 pts  gap: 12 pts
// ───────────────────────────────────────────────────────────────
const ENT_W    = 196;
const ROW_H    = 14.5;
const HEADER_H = 20;
const PAD_X    = 6;
const BADGE_W  = 20;
const BADGE_H  = 10;
const ATTR_FS  = 7.5;

const COL = [12, 220, 428, 636];

const entities = [
  // ── ROW 1 ── top strip
  { id:'USERS', x:COL[0], y:USABLE_Y, attrs:[
    {n:'user_id',           t:'INT',         b:['PK']},
    {n:'username',          t:'VARCHAR(50)', b:['UK']},
    {n:'email',             t:'VARCHAR(100)',b:['UK']},
    {n:'password_hash',     t:'VARCHAR(255)',b:[]},
    {n:'subscription_tier', t:'VARCHAR(20)', b:['CK']},
    {n:'country',           t:'CHAR(3)',     b:[]},
    {n:'date_of_birth',     t:'DATE',        b:['CK']},
    {n:'created_at',        t:'TIMESTAMP',   b:[]},
  ]},
  { id:'ARTISTS', x:COL[1], y:USABLE_Y, attrs:[
    {n:'artist_id',         t:'INT',         b:['PK']},
    {n:'name',              t:'VARCHAR(100)',b:['UK']},
    {n:'bio',               t:'TEXT',        b:[]},
    {n:'country',           t:'VARCHAR(50)', b:[]},
    {n:'verified',          t:'BOOLEAN',     b:[]},
    {n:'monthly_listeners', t:'INT',         b:['CK']},
    {n:'created_at',        t:'TIMESTAMP',   b:[]},
  ]},
  { id:'ALBUMS', x:COL[2], y:USABLE_Y, attrs:[
    {n:'album_id',          t:'INT',         b:['PK']},
    {n:'artist_id',         t:'INT',         b:['FK']},
    {n:'title',             t:'VARCHAR(150)',b:[]},
    {n:'release_date',      t:'DATE',        b:[]},
    {n:'album_type',        t:'VARCHAR(20)', b:['CK']},
    {n:'cover_image_url',   t:'VARCHAR(255)',b:[]},
    {n:'total_tracks',      t:'INT',         b:['CK']},
    {n:'created_at',        t:'TIMESTAMP',   b:[]},
  ]},
  { id:'GENRES', x:COL[3], y:USABLE_Y, attrs:[
    {n:'genre_id',          t:'INT',         b:['PK']},
    {n:'name',              t:'VARCHAR(50)', b:['UK']},
    {n:'description',       t:'VARCHAR(255)',b:[]},
    {n:'created_at',        t:'TIMESTAMP',   b:[]},
  ]},

  // ── ROW 2 ── middle / lower strip
  { id:'PLAYLISTS', x:COL[0], y:USABLE_Y + 165, attrs:[
    {n:'playlist_id',       t:'INT',         b:['PK']},
    {n:'user_id',           t:'INT',         b:['FK']},
    {n:'title',             t:'VARCHAR(100)',b:[]},
    {n:'description',       t:'TEXT',        b:[]},
    {n:'is_public',         t:'BOOLEAN',     b:[]},
    {n:'playlist_type',     t:'VARCHAR(20)', b:['CK']},
    {n:'created_at',        t:'TIMESTAMP',   b:[]},
  ]},
  { id:'TRACKS', x:COL[2], y:USABLE_Y + 165, attrs:[
    {n:'track_id',          t:'INT',         b:['PK']},
    {n:'album_id',          t:'INT',         b:['FK']},
    {n:'genre_id',          t:'INT',         b:['FK']},
    {n:'title',             t:'VARCHAR(150)',b:[]},
    {n:'duration_seconds',  t:'INT',         b:['CK']},
    {n:'track_number',      t:'INT',         b:['CK']},
    {n:'audio_url',         t:'VARCHAR(255)',b:[]},
    {n:'explicit',          t:'BOOLEAN',     b:[]},
    {n:'play_count',        t:'BIGINT',      b:['CK']},
    {n:'created_at',        t:'TIMESTAMP',   b:[]},
  ]},

  // ── ROW 3 ── bottom strip
  { id:'PLAYLIST_TRACK', x:COL[1], y:USABLE_Y + 358, attrs:[
    {n:'playlist_id',       t:'INT',         b:['PK','FK']},
    {n:'track_id',          t:'INT',         b:['PK','FK']},
    {n:'position_order',    t:'INT',         b:['UK','CK']},
    {n:'added_at',          t:'TIMESTAMP',   b:[]},
  ]},
  { id:'LISTENING_HISTORY', x:COL[3], y:USABLE_Y + 358, attrs:[
    {n:'history_id',                 t:'BIGINT',    b:['PK']},
    {n:'user_id',                    t:'INT',       b:['FK']},
    {n:'track_id',                   t:'INT',       b:['FK']},
    {n:'played_at',                  t:'TIMESTAMP', b:[]},
    {n:'duration_listened_seconds',  t:'INT',       b:['CK']},
    {n:'completed',                  t:'BOOLEAN',   b:[]},
  ]},
];

// Relationships
const rels = [
  {f:'USERS',   t:'PLAYLISTS',         lbl:'creates / owns  1──0..*'},
  {f:'USERS',   t:'LISTENING_HISTORY', lbl:'generates  1──0..*'},
  {f:'ARTISTS', t:'ALBUMS',            lbl:'produces  1──0..*'},
  {f:'ALBUMS',  t:'TRACKS',            lbl:'contains  1──1..*'},
  {f:'GENRES',  t:'TRACKS',            lbl:'classifies  1──0..*'},
  {f:'PLAYLISTS',t:'PLAYLIST_TRACK',   lbl:'contains  1──1..*'},
  {f:'TRACKS',  t:'PLAYLIST_TRACK',    lbl:'included in  1──0..*'},
  {f:'TRACKS',  t:'LISTENING_HISTORY', lbl:'logged in  1──0..*'},
];

// ───────────────────────────────────────────────────────────────
//  HELPERS
// ───────────────────────────────────────────────────────────────
function entH(e) { return HEADER_H + e.attrs.length * ROW_H + 6; }

function center(e) {
  return { x: e.x + ENT_W / 2, y: e.y + entH(e) / 2 };
}

// Pick best connector port on each entity
function port(ef, et) {
  const cf = center(ef), ct = center(et);
  const dx = ct.x - cf.x, dy = ct.y - cf.y;
  let p1, p2;
  if (Math.abs(dx) > Math.abs(dy)) {
    p1 = dx > 0
      ? {x: ef.x + ENT_W, y: cf.y}
      : {x: ef.x,          y: cf.y};
    p2 = dx > 0
      ? {x: et.x,          y: ct.y}
      : {x: et.x + ENT_W,  y: ct.y};
  } else {
    p1 = dy > 0
      ? {x: cf.x, y: ef.y + entH(ef)}
      : {x: cf.x, y: ef.y};
    p2 = dy > 0
      ? {x: ct.x, y: et.y}
      : {x: ct.x, y: et.y + entH(et)};
  }
  return {p1, p2};
}

function badgeColor(b) {
  return b==='PK' ? C.pk : b==='FK' ? C.fk : b==='UK' ? C.uk : C.ck;
}

// ───────────────────────────────────────────────────────────────
//  PAGE 1 — ER DIAGRAM
// ───────────────────────────────────────────────────────────────
// Background
doc.rect(0, 0, PW, PH).fill(C.bg);

// Banner
doc.rect(0, 0, PW, BANNER_H).fill('#010409');
doc.rect(0, BANNER_H - 2, PW, 2).fill(C.accent);
doc.fillColor(C.white).fontSize(14).font('Helvetica-Bold')
   .text('Music Streaming Platform — Entity-Relationship Diagram', 14, 10);
doc.fillColor(C.muted).fontSize(8).font('Helvetica')
   .text('Spotify-Style  ·  3NF Normalized  ·  8 Tables  ·  Waterfall Baseline  |  Author: Usman Mubarak  (SP25-BSE-044)', 14, 28);

// Build entity lookup map
const MAP = {};
entities.forEach(e => { MAP[e.id] = e; });

// ── Draw relationship lines FIRST (behind entities) ──
rels.forEach(r => {
  const ef = MAP[r.f], et = MAP[r.t];
  const {p1, p2} = port(ef, et);
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;

  // Elbow routing: go horizontal then vertical
  doc.save();
  doc.moveTo(p1.x, p1.y)
     .lineTo(mx,   p1.y)
     .lineTo(mx,   p2.y)
     .lineTo(p2.x, p2.y)
     .lineWidth(1.2)
     .strokeOpacity(0.55)
     .stroke(C.line);

  // Endpoint dots
  doc.circle(p1.x, p1.y, 2.5).fillOpacity(0.9).fill(C.fk);
  doc.circle(p2.x, p2.y, 2.5).fillOpacity(0.9).fill(C.fk);

  // Relationship label (on the horizontal segment midpoint)
  const lx = (p1.x + mx) / 2;
  const ly = p1.y - 8;
  doc.save();
  const lw = r.lbl.length * 3.6 + 6;
  doc.roundedRect(lx - lw/2, ly - 2, lw, 10, 2)
     .fillOpacity(0.7).fill(C.card);
  doc.fillOpacity(1).fillColor(C.muted).fontSize(6).font('Helvetica')
     .text(r.lbl, lx - lw/2 + 2, ly, {width: lw - 4, lineBreak: false, align:'center'});
  doc.restore();

  doc.restore();
});

// ── Draw entities ──
entities.forEach(e => {
  const h = entH(e);
  const accent = ENTITY_COLORS[e.id];

  // Drop shadow
  doc.save();
  doc.roundedRect(e.x+2, e.y+2, ENT_W, h, 6)
     .fillOpacity(0.3).fill(accent);
  doc.restore();

  // Card background
  doc.save();
  doc.roundedRect(e.x, e.y, ENT_W, h, 6)
     .fillOpacity(1).fill(C.card).stroke(C.cardBdr);
  doc.restore();

  // Header background
  doc.save();
  doc.roundedRect(e.x, e.y, ENT_W, HEADER_H, 6).fill(accent + '28');
  // Square off the bottom two corners of header
  doc.rect(e.x, e.y + HEADER_H/2, ENT_W, HEADER_H/2).fill(accent + '28');
  // Left accent bar
  doc.rect(e.x, e.y, 3, HEADER_H).fill(accent);
  doc.roundedRect(e.x, e.y, 3, HEADER_H, 2).fill(accent);
  // Entity name
  doc.fillColor(accent).fontSize(8.5).font('Helvetica-Bold')
     .text(e.id, e.x + 8, e.y + 6, {width: ENT_W - 12, lineBreak: false});
  doc.restore();

  // Header divider
  doc.save();
  doc.moveTo(e.x, e.y + HEADER_H)
     .lineTo(e.x + ENT_W, e.y + HEADER_H)
     .lineWidth(0.5).stroke(C.cardBdr);
  doc.restore();

  // Attributes
  e.attrs.forEach((a, i) => {
    const ry = e.y + HEADER_H + i * ROW_H + 2;

    // Alternating row tint
    if (i % 2 === 0) {
      doc.save();
      doc.rect(e.x + 1, ry, ENT_W - 2, ROW_H)
         .fillOpacity(0.06).fill(C.white);
      doc.restore();
    }

    let cx = e.x + PAD_X;

    // Badges
    a.b.forEach(badge => {
      doc.save();
      doc.roundedRect(cx, ry + 2, BADGE_W, BADGE_H, 2).fill(badgeColor(badge));
      doc.fillColor(C.white).fontSize(5.5).font('Helvetica-Bold')
         .text(badge, cx + 1, ry + 3.5, {width: BADGE_W - 2, lineBreak: false, align:'center'});
      doc.restore();
      cx += BADGE_W + 2;
    });
    if (a.b.length === 0) cx += 2;

    // Attribute name
    const nameColor = a.b.includes('PK') ? C.pk
                    : a.b.includes('FK') ? C.fk
                    : C.text;
    doc.fillColor(nameColor).fontSize(ATTR_FS)
       .font(a.b.length > 0 ? 'Helvetica-Bold' : 'Helvetica')
       .text(a.n, cx, ry + 3, {width: 90, lineBreak: false});

    // Data type (right edge)
    doc.fillColor(C.muted).fontSize(6.5).font('Helvetica')
       .text(a.t, e.x + ENT_W - 72, ry + 3.5, {width: 68, lineBreak: false, align:'right'});
  });
});

// ── Legend ──
const LX = COL[1] + 2, LY = USABLE_Y + 165;
doc.save();
doc.roundedRect(LX, LY, ENT_W, 130, 6).fill(C.card).stroke(C.cardBdr);
doc.rect(LX, LY, 3, 130).fill(C.muted);

doc.fillColor(C.text).fontSize(8).font('Helvetica-Bold')
   .text('KEY / LEGEND', LX + 10, LY + 8);

const legendItems = [
  {b:'PK', desc:'Primary Key'},
  {b:'FK', desc:'Foreign Key  (→ another table)'},
  {b:'UK', desc:'Unique Constraint'},
  {b:'CK', desc:'Check Constraint'},
];
legendItems.forEach(({b, desc}, i) => {
  const by = LY + 24 + i * 20;
  doc.roundedRect(LX + 10, by, BADGE_W, BADGE_H, 2).fill(badgeColor(b));
  doc.fillColor(C.white).fontSize(5.8).font('Helvetica-Bold')
     .text(b, LX + 10, by + 2, {width: BADGE_W, lineBreak: false, align:'center'});
  doc.fillColor(C.muted).fontSize(7.5).font('Helvetica')
     .text(desc, LX + 34, by + 1.5, {lineBreak: false});
});

// Relationship line sample
const lineY = LY + 110;
doc.moveTo(LX+10, lineY).lineTo(LX+50, lineY).lineWidth(1.2).stroke(C.line);
doc.circle(LX+10, lineY, 2.5).fill(C.fk);
doc.circle(LX+50, lineY, 2.5).fill(C.fk);
doc.fillColor(C.muted).fontSize(7).font('Helvetica')
   .text('Relationship / FK reference', LX + 56, lineY - 4, {lineBreak: false});
doc.restore();

// ── Normalization note box ──
const NX = COL[2] + 2, NY = USABLE_Y + 358;
const noteH = 90;
doc.save();
doc.roundedRect(NX, NY, ENT_W, noteH, 6).fill(C.card).stroke(C.cardBdr);
doc.rect(NX, NY, 3, noteH).fill(C.accent);
doc.fillColor(C.accent).fontSize(8).font('Helvetica-Bold')
   .text('3NF COMPLIANCE', NX + 9, NY + 7);
const notes = [
  '1NF  All attributes atomic',
  '2NF  Full functional dependency',
  '       on composite keys',
  '3NF  No transitive dependencies',
  '       GENRES table isolates genre',
  '       metadata from TRACKS',
];
notes.forEach((n, i) => {
  doc.fillColor(C.muted).fontSize(7).font('Helvetica')
     .text(n, NX + 9, NY + 22 + i * 10, {lineBreak: false});
});
doc.restore();

// ── Triggers note box ──
const TX = COL[0] + 2, TY = USABLE_Y + 358;
const trigH = 90;
doc.save();
doc.roundedRect(TX, TY, ENT_W, trigH, 6).fill(C.card).stroke(C.cardBdr);
doc.rect(TX, TY, 3, trigH).fill(C.pk);
doc.fillColor(C.pk).fontSize(8).font('Helvetica-Bold')
   .text('TRIGGERS', TX + 9, TY + 7);
const triggers = [
  '① play_count +1 when stream ≥30s',
  '② album.total_tracks auto-sync',
  '③ Liked Songs playlist on signup',
  '④ Validate stream duration ≤ track',
];
triggers.forEach((t, i) => {
  doc.fillColor(C.muted).fontSize(7).font('Helvetica')
     .text(t, TX + 9, TY + 22 + i * 14, {lineBreak: false});
});
doc.restore();

// ── Footer ──
doc.save();
doc.rect(0, PH - FOOTER_H, PW, FOOTER_H).fill('#010409');
doc.fillColor(C.muted).fontSize(6.5).font('Helvetica')
   .text(
     'Music Streaming Platform Database System  ·  SP25-BSE-044 — Usman Mubarak  ·  Waterfall Baseline — FROZEN DESIGN  ·  Generated: ' + new Date().toUTCString(),
     14, PH - 12, {width: PW - 28, lineBreak: false}
   );
doc.restore();

// ───────────────────────────────────────────────────────────────
//  PAGE 2 — SCHEMA REFERENCE (A4 Portrait)
// ───────────────────────────────────────────────────────────────
doc.addPage({size:'A4', layout:'portrait', margin:0});

const P2W = doc.page.width;   // 595.28
const P2H = doc.page.height;  // 841.89

doc.rect(0, 0, P2W, P2H).fill(C.bg);

// Banner
doc.rect(0, 0, P2W, 44).fill('#010409');
doc.rect(0, 42, P2W, 2).fill(C.accent);
doc.fillColor(C.white).fontSize(13).font('Helvetica-Bold')
   .text('Schema Reference — Data Dictionary & Design Notes', 14, 12);
doc.fillColor(C.muted).fontSize(7.5).font('Helvetica')
   .text('Usman Mubarak (SP25-BSE-044)  ·  Waterfall Baseline — FROZEN', 14, 30);

let cy = 54;
const BODY_X = 20, BODY_W = P2W - 40;

function sec(title, color) {
  cy += 4;
  doc.roundedRect(BODY_X, cy, BODY_W, 18, 4).fill('#161b22');
  doc.rect(BODY_X, cy, 3, 18).fill(color || C.accent);
  doc.fillColor(color || C.accent).fontSize(8.5).font('Helvetica-Bold')
     .text(title, BODY_X + 10, cy + 5);
  cy += 24;
}

function bullet(items) {
  items.forEach(item => {
    doc.fillColor(C.muted).fontSize(7.8).font('Helvetica')
       .text('•  ' + item, BODY_X + 8, cy, {width: BODY_W - 16, lineBreak: false});
    cy += 12;
  });
  cy += 2;
}

sec('1 — Normalization Proof (3NF)', C.accent);
bullet([
  '1NF: All attributes are atomic. No repeating groups. Playlist tracks are separate rows in PLAYLIST_TRACK.',
  '2NF: Every non-prime attribute is fully dependent on the entire composite key (no partial dependency).',
  '3NF: No transitive dependencies. GENRES table prevents track_id→genre_name→genre_description chain.',
  'Storing artist_id on ALBUMS (not TRACKS) eliminates repeated artist metadata across track rows.',
]);

sec('2 — Foreign Key Cascade Rules', C.fk);
bullet([
  'ALBUMS.artist_id   → ARTISTS(artist_id)         ON DELETE CASCADE',
  'TRACKS.album_id    → ALBUMS(album_id)            ON DELETE CASCADE',
  'TRACKS.genre_id    → GENRES(genre_id)            ON DELETE RESTRICT  ← cannot delete genre with active tracks',
  'PLAYLISTS.user_id  → USERS(user_id)              ON DELETE CASCADE',
  'PLAYLIST_TRACK.playlist_id → PLAYLISTS(playlist_id)    ON DELETE CASCADE',
  'PLAYLIST_TRACK.track_id    → TRACKS(track_id)           ON DELETE CASCADE',
  'LISTENING_HISTORY.user_id  → USERS(user_id)             ON DELETE CASCADE',
  'LISTENING_HISTORY.track_id → TRACKS(track_id)           ON DELETE CASCADE',
]);

sec('3 — CHECK Constraints', C.ck);
bullet([
  "USERS.subscription_tier      IN ('Free', 'Premium', 'Family', 'Student')",
  'USERS.date_of_birth           <= CURRENT_DATE',
  'ARTISTS.monthly_listeners     >= 0',
  "ALBUMS.album_type             IN ('Album', 'Single', 'EP', 'Compilation')",
  'ALBUMS.total_tracks           >= 0       (auto-maintained by trigger)',
  'TRACKS.duration_seconds       >  0',
  'TRACKS.track_number           >  0',
  'TRACKS.play_count             >= 0       (auto-incremented by trigger)',
  "PLAYLISTS.playlist_type       IN ('Custom', 'Liked_Songs', 'Algorithmic')",
  'PLAYLIST_TRACK.position_order >  0',
  'LISTENING_HISTORY.duration_listened_seconds >= 0',
]);

sec('4 — Automated Triggers', C.pk);
bullet([
  '① trg_after_listening_history_insert — AFTER INSERT ON LISTENING_HISTORY',
  '     Increments TRACKS.play_count when duration_listened_seconds ≥ 30 OR completed = TRUE.',
  '② trg_update_album_track_count — AFTER INSERT / DELETE ON TRACKS',
  '     Keeps ALBUMS.total_tracks synchronized with the actual row count per album.',
  '③ trg_create_default_user_library — AFTER INSERT ON USERS',
  "     Auto-creates a system playlist (playlist_type='Liked_Songs') for every new user.",
  '④ trg_validate_stream_duration — BEFORE INSERT ON LISTENING_HISTORY',
  '     Rejects any event where duration_listened_seconds > the track\'s actual duration_seconds.',
]);

sec('5 — Key Design Decisions', C.uk);
bullet([
  "'Liked Songs' is modeled as playlist_type='Liked_Songs' — unifies favorites under PLAYLISTS, no extra table needed.",
  'Composite UNIQUE (album_id, track_number) on TRACKS prevents duplicate positions within an album.',
  'Composite UNIQUE (playlist_id, position_order) on PLAYLIST_TRACK enforces strict, gap-free track ordering.',
  'LISTENING_HISTORY uses BIGINT PK to support billions of streaming events without integer overflow.',
  'audio_url is a VARCHAR pointer to file/object storage — binary audio is never stored in the RDBMS.',
  'country uses CHAR(3) ISO 3166-1 alpha-3 codes for standardized internationalization.',
]);

// Page 2 footer
doc.save();
doc.rect(0, P2H - 18, P2W, 18).fill('#010409');
doc.fillColor(C.muted).fontSize(6.5).font('Helvetica')
   .text('SP25-BSE-044 — Usman Mubarak  ·  Waterfall Baseline — FROZEN  ·  ' + new Date().toUTCString(),
     14, P2H - 12, {lineBreak: false});
doc.restore();

// ───────────────────────────────────────────────────────────────
//  DONE
// ───────────────────────────────────────────────────────────────
doc.end();
console.log('PDF generated:', OUT);
