// =============================================================================
// hotspots.js — Clickable region config + UV hit-testing
// =============================================================================
// Each label (front / back) has an array of hotspot definitions. A hotspot is a
// text region on the label that (a) turns blue while the cursor is over it and
// (b) opens a popup (or link) when clicked.
//
// Each hotspot carries TWO descriptions of the same rectangle:
//   • uv  — normalized 0–1 box used for raycast hit-testing on the 3D mesh.
//           UV origin is BOTTOM-LEFT, so yMin is measured from the bottom.
//   • px  — pixel box { x0, y0, x1, y1 } in the label PNG's native resolution,
//           origin TOP-LEFT. Used to composite the blue (hover) artwork over
//           just this region of the black base image on a <canvas>.
//
// Both boxes were derived automatically by diffing the all-black label PNG
// against the all-blue one, so they line up exactly with the coloured text.
//
// Front PNG: 1772 × 1181   |   Back PNG: 1181 × 1772
// =============================================================================

// -----------------------------------------------------------------------------
// FRONT LABEL hotspots  (landscape, 1.50 : 1)
// -----------------------------------------------------------------------------
export const frontHotspots = [
  {
    id: 'ezquer',
    px: { x0: 129, y0: 164, x1: 1269, y1: 407 },
    uv: { xMin: 0.0728, xMax: 0.7161, yMin: 0.6554, yMax: 0.8611 },
    action: 'popup',
    title: 'Pedro Ezquer',
    photos: ['1.1.jpg', '1.2.jpg'],
    photoLayout: 'pair',
    body:
      '<p>Bonjour&nbsp;!</p>' +
      '<p>Je m’appelle Pedro, étudiant en M1 dans le double diplôme entre PSIA ' +
      '(International Energy Transitions) et la LSE (International Political Economy).</p>' +
      '<p>Je suis originaire de Madrid, mais j’ai vécu huit ans à New York. J’ai obtenu ' +
      'ma licence sur le campus de Reims — où j’ai intégré le Champagne Tasting Club — ' +
      'avec une année d’échange à Berkeley.</p>' +
      '<p>Comme vous avez pu le lire dans ma candidature, j’adore le vin et le monde qui ' +
      'l’entoure. Par ailleurs, je suis quelqu’un de très créatif, passionné par l’univers ' +
      'de la culture et des arts. Pendant mon temps libre, je réalise des vidéos et des ' +
      'courts-métrages, j’écris, je cuisine et — le plus important — je fais des ' +
      'dégustations de vin.</p>' +
      '<p>J’ai créé ce petit site web pour ma candidature afin de vous montrer un peu de ' +
      'mon côté créatif et de vous donner davantage de détails sur mes expériences dans ' +
      'le monde du vin.</p>' +
      '<p>Merci pour le temps que vous consacrez à la lecture de toutes nos ' +
      'candidatures&nbsp;!</p>',
  },
  {
    id: 'in-vino-veritas',
    px: { x0: 173, y0: 776, x1: 1610, y1: 1149 },
    uv: { xMin: 0.0976, xMax: 0.9086, yMin: 0.0271, yMax: 0.3429 },
    action: 'popup',
    title: 'In Vino Veritas',
    photos: ['2.jpg'],
    photoLayout: 'single',
    body:
      '<p>Tournez la bouteille et trouvez plus d’informations sur la ' +
      'contre-étiquette&nbsp;!</p>',
  },
];

// -----------------------------------------------------------------------------
// BACK LABEL hotspots  (portrait, 0.67 : 1)
// -----------------------------------------------------------------------------
export const backHotspots = [
  {
    id: 'ivv-2026',
    px: { x0: 212, y0: 635, x1: 974, y1: 854 },
    uv: { xMin: 0.1795, xMax: 0.8247, yMin: 0.5181, yMax: 0.6416 },
    action: 'popup',
    title: 'IVV, 2026',
    photos: ['3.1.jpg', '3.2.jpg', '3.3.jpg', '3.4.jpg'],
    photoLayout: 'quad',
    body:
      '<p>Si j’ai la chance d’intégrer l’équipe d’IVV, ce ne sera pas ma première ' +
      'expérience dans un club de dégustation&nbsp;! En tant que directeur de la ' +
      'communication du Champagne Tasting Club à Reims, j’ai pu explorer plusieurs ' +
      'facettes du monde du vin. J’étais très fier du travail que j’y ai accompli. ' +
      'Voici ce que je considère comme mes plus grandes réussites&nbsp;:</p>' +
      '<ul>' +
      '<li>J’ai organisé la présence du CTC au Grand Tasting à Paris et au Printemps ' +
      'de Champagne. Pour ce dernier, j’ai négocié notre entrée dans plus de dix salons ' +
      'de Champagne, et je garde encore aujourd’hui beaucoup de ces contacts.</li>' +
      '<li>J’ai organisé moi-même plus de dix dégustations, dont une avec le légendaire ' +
      'Champagne Salon-Delamotte, qui n’était jamais venu à Sciences Po auparavant.</li>' +
      '<li>Grâce à la création de vidéos et de publications Instagram, j’ai repensé la ' +
      'direction artistique du club, en construisant une image plus moderne qui respecte ' +
      'néanmoins profondément le prestige des maisons avec lesquelles nous travaillions.</li>' +
      '<li>J’ai fortement contribué à l’organisation de nos ventes de Noël, lors ' +
      'desquelles nous avons vendu plus de 35&nbsp;000 euros de Champagne.</li>' +
      '</ul>',
  },
  {
    id: 'diseno',
    px: { x0: 377, y0: 918, x1: 802, y1: 981 },
    uv: { xMin: 0.3192, xMax: 0.6791, yMin: 0.4464, yMax: 0.4819 },
    action: 'popup',
    title: 'Diseño por P. Ezquer',
    photos: ['4.jpg'],
    photoLayout: 'single',
    body:
      '<p>Comme je l’ai souligné dans ma candidature, je considère que le vin est une ' +
      'forme d’art. Pour moi, ces deux mondes — celui du vin et celui de l’art — sont ' +
      'indissociablement liés&nbsp;: non seulement d’un point de vue abstrait, mais aussi ' +
      'au regard du soutien que les grandes maisons de vin ont historiquement apporté ' +
      'aux arts.</p>' +
      '<p>Je suis quelqu’un de très créatif. J’ai filmé, monté et édité plus de vingt ' +
      'courts-métrages, seul et avec mes amis — pour la plupart destinés à un festival de ' +
      'cinéma permanent que j’ai organisé à Berkeley. Toutes les deux semaines, une ' +
      'trentaine de personnes se réunissaient pour partager les courts-métrages qu’elles ' +
      'avaient réalisés depuis la dernière rencontre.</p>' +
      '<p>Je fais de la photographie depuis dix ans et je maîtrise couramment des outils ' +
      'comme Photoshop, Lightroom, DarkTable, Premiere Pro, DaVinci Resolve ou Canva.</p>',
  },
  {
    id: 'certificacion',
    px: { x0: 40, y0: 1185, x1: 1138, y1: 1267 },
    uv: { xMin: 0.0339, xMax: 0.9636, yMin: 0.2850, yMax: 0.3313 },
    action: 'popup',
    title: 'Certificación “Climas y Suelos de España”',
    photos: ['5.jpg'],
    photoLayout: 'single',
    body:
      '<p>Cet été, j’ai suivi un cours sur les vins d’Espagne, organisé par l’Escuela ' +
      'Española de Cata, sous la direction de Carmen Garrobo, élue meilleure sommelière ' +
      '2026 aux Prix Isabel Mijares. Elle est également présidente de l’association des ' +
      'sommeliers de Madrid. Pendant deux jours, nous avons exploré la topographie de ' +
      'l’Espagne et dégusté près de trente vins issus de climats et de sols différents, ' +
      'réalisant ainsi une véritable exploration des terroirs espagnols.</p>',
  },
  {
    id: 'bodegas-ezquer',
    px: { x0: 181, y0: 1291, x1: 1002, y1: 1367 },
    uv: { xMin: 0.1533, xMax: 0.8484, yMin: 0.2286, yMax: 0.2714 },
    action: 'popup',
    title: 'Bodegas Ezquer',
    photos: ['6.jpg'],
    photoLayout: 'single',
    body: '<p>Retrouvez-moi ici&nbsp;:</p>',
    // Three-button linktree. TODO: replace the placeholder URLs below with the
    // real profile links.
    links: [
      { label: 'LinkedIn',   url: 'https://www.linkedin.com/in/pedro-ezquer-parejo-760466217/' },
      { label: 'Letterboxd', url: 'https://letterboxd.com/pedroezq/' },
      { label: 'Vivino',     url: 'https://www.vivino.com/users/pedro.ezquer' },
    ],
  },
];

// -----------------------------------------------------------------------------
// hitTest(uv, hotspots) — given a UV coordinate from a raycast intersection and
// the hotspot array for that label, return the first hotspot whose normalized
// box contains the point, or null if none match.
// -----------------------------------------------------------------------------
export function hitTest(uv, hotspots) {
  for (const h of hotspots) {
    const { xMin, xMax, yMin, yMax } = h.uv;
    if (uv.x >= xMin && uv.x <= xMax && uv.y >= yMin && uv.y <= yMax) {
      return h;
    }
  }
  return null;
}
