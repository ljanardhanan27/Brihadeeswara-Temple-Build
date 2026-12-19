/**
 * 5 physical clue hotspots for "Case #82: The Mystery of the Missing Dancer".
 * Positions are offsets relative to sceneData.anchors so they always align
 * with the real DXF geometry.
 *
 * Every cardText MUST stay strictly under 80 words (enforced by unit test).
 */
export const CLUE_IDS = [
  'plinth-inscriptions',
  'karana-gallery',
  'palimpsest-mural',
  'unfinished-granite',
  'solar-zenith-axis',
];

export const CLUES = [
  {
    id: 'plinth-inscriptions',
    number: 1,
    title: 'Sri Vimana Plinth Inscriptions',
    shortLabel: 'Plinth Inscriptions',
    eraHint: 'chola-1010',
    eraHintLabel: 'Inspect 1010 CE Chola',
    anchorKey: 'vimana',
    offset: [0, 7.5, 22],
    cameraOffset: [16, 12, 48],
    cardText:
      'Every inch of the granite base is etched with royal ledgers: names of 400 dancers, lamp donors, drummers, and gold weights gifted by Rajaraja Chola I. Yet zero lines explain why twenty-seven dance panels on the upper tier were never carved. Whatever stopped the chisels happened outside the proud consecration record.',
    evidenceSummary:
      'Obsessive Chola ledgers record donors and dancers—but omit any explanation for the blank upper panels.',
    interactiveType: 'none',
  },
  {
    id: 'karana-gallery',
    number: 2,
    title: 'Upper Gallery: Blank Panel #82',
    shortLabel: 'Panel #82 (81/108)',
    eraHint: 'chola-1010',
    eraHintLabel: 'Compare 1010 CE → Today',
    anchorKey: 'vimana',
    offset: [19, 22, 16],
    cameraOffset: [42, 26, 40],
    cardText:
      'High around the sanctum, sculptors carved eighty-one of the 108 Natya Shastra karanas in luminous stone—the earliest stone dance encyclopedia in India. Then the reliefs stop mid-sequence. Twenty-seven bays, beginning at Panel #82, stand flat, dressed, and silent as empty frames waiting for dancers who never arrived.',
    evidenceSummary:
      '81 Karana dance poses are complete; 27 stone bays starting at Panel #82 remain flat and uncarved.',
    interactiveType: 'finale-gate',
  },
  {
    id: 'palimpsest-mural',
    number: 3,
    title: 'Inner Corridor Palimpsest Mural',
    shortLabel: 'Palimpsest Mural',
    eraHint: 'nayak-1600',
    eraHintLabel: 'Compare Nayak → Modern ASI',
    anchorKey: 'vimana',
    offset: [-28, 9, -18],
    cameraOffset: [-42, 14, -22],
    cardText:
      'Centuries of oil-lamp soot blackened the inner ambulatory walls. In the 16th–17th centuries, Nayak painters plastered straight over the original Chola frescoes. Drag the slider below to peel back the Nayak layer and reveal the hidden 11th-century dancers underneath—rediscovered by ASI conservators in 1931.',
    evidenceSummary:
      '16th-c. Nayak paint sealed soot-darkened 11th-c. Chola murals until ASI peeled them back in 1931.',
    interactiveType: 'palimpsest',
  },
  {
    id: 'unfinished-granite',
    number: 4,
    title: 'Unfinished Granite Block',
    shortLabel: 'Unfinished Block',
    eraHint: 'chola-1010',
    eraHintLabel: 'Inspect Gopuram Entry',
    anchorKey: 'unfinishedBlock',
    offset: [0, 3.2, 0],
    cameraOffset: [-18, 12, 24],
    cardText:
      'Near the eastern Rajarajan Gopuram rests a squared Chola-dressed granite block whose chisel marks stop halfway along one bevel. Similar paused masonry appears across grand imperial commissions when the ruling patron dies, funds redirect to military campaigns, or master guild artisans depart for newer royal temple capitals.',
    evidenceSummary:
      'Partially dressed granite near the gateway mirrors an abrupt pause in imperial stoneworking.',
    interactiveType: 'none',
  },
  {
    id: 'solar-zenith-axis',
    number: 5,
    title: 'Gateway Axis & Solar Zenith Noon Check',
    shortLabel: 'Solar Noon Check',
    eraHint: 'modern-asi',
    eraHintLabel: 'Test May 24 · 10°47\' N',
    anchorKey: 'nandiMandapa',
    offset: [0, 10, 0],
    cameraOffset: [46, 28, 48],
    cardText:
      'Legend claims the 66 m Vimana casts zero shadow at noon. Reality is subtler. Toggle the May 24 Solar Zenith check for 10°47\' N: near vertical noon sunlight shrinks the tapering tower shadow into a tight pool directly under its wide stepped base, showing astonishing structural geometry rather than magic.',
    evidenceSummary:
      'On May 24 at 10°47\' N, solar zenith collapses the Vimana shadow beneath its own wide base.',
    interactiveType: 'solar',
  },
];

export const CLUES_BY_ID = Object.fromEntries(CLUES.map((c) => [c.id, c]));

export const THEORIES = [
  {
    id: 'reign-halt',
    title: 'Imperial Halt After Consecration (1010 CE)',
    summary:
      'Carving stopped abruptly as Rajaraja Chola I closed his reign (1014 CE) and royal patronage shifted toward the new capital at Gangaikonda Cholapuram.',
    bestClues: ['plinth-inscriptions', 'unfinished-granite'],
  },
  {
    id: 'space-constraint',
    title: 'Structural Load & Symmetrical Bay Redesign',
    summary:
      'Master architects left the final 27 bays uncarved to preserve load-bearing symmetry and upper-tier wall geometry along the astronomical axis.',
    bestClues: ['karana-gallery', 'solar-zenith-axis'],
  },
  {
    id: 'later-overlay',
    title: 'Later Dynasty Overlay & Guild Disruption',
    summary:
      'Lamp soot, shifting Nayak priorities, and over-painting obscured the original Chola dance program before master sculptors could finish Panel #82 onward.',
    bestClues: ['palimpsest-mural', 'karana-gallery'],
  },
];

const DEBRIEFS = {
  'reign-halt': {
    title: 'Real Historical Record · The Interrupted Masterpiece',
    text:
      'Most epigraphists lean closely toward your conclusion. Rajaraja Chola I consecrated the temple in 1010 CE and died around 1014 CE; his son Rajendra I soon poured resources into building Gangaikonda Cholapuram. The upper-gallery Karana slabs were already dressed in stone, but the master sculptors likely moved on before Panel #82 could be carved.',
    note:
      'Case #82 Fact: No surviving inscription names the exact day carving stopped—you are echoing the strongest academic consensus.',
  },
  'space-constraint': {
    title: 'Real Historical Record · Geometry Over Legend',
    text:
      'Your geometric eye caught something crucial. The 66 m Vimana uses wide interlocking granite tiers and precise solar alignment, though historians generally think structural load did not forbid shallow reliefs—all 27 blank bays are already recessed and sized identically to the 81 finished panels. Still, royal planning constraints remain part of the debate.',
    note:
      'Case #82 Fact: The myth of "zero shadow" comes from the May 24 & July 19 zenith passages at 10°47\' N, where noon shadows pool beneath the wide stepped base.',
  },
  'later-overlay': {
    title: 'Real Historical Record · Layers of Living Worship',
    text:
      'You spotted the temple’s palimpsest nature! Brihadeeswara never froze in 1010 CE. Centuries of oil lamps coated the Chola frescoes, prompting Nayak artists to paint a new layer over them—unintentionally sealing and preserving the Chola originals until 1931. Later dynasties left the 27 Karana panels untouched rather than altering the sanctum’s outer relief program.',
    note:
      'Case #82 Fact: Later dynasties added the Amman shrine, Nandi Mandapam, and Maratha gateway, yet respected Panel #82–108 as blank Chola stone.',
  },
};

export function evaluateTheory(theoryId, pinnedClueIds = [], discoveredClues = null) {
  const theory = THEORIES.find((t) => t.id === theoryId);
  if (!theory) {
    return { valid: false, error: 'Choose one historical theory before submitting.' };
  }
  const uniquePinned = [...new Set(pinnedClueIds)].filter(Boolean);
  if (uniquePinned.length !== 2) {
    return { valid: false, error: 'Pin exactly 2 distinct supporting clues.' };
  }
  if (discoveredClues) {
    const missing = uniquePinned.some((id) => !discoveredClues.has(id));
    if (missing) {
      return { valid: false, error: 'You can only pin clues you have already discovered.' };
    }
  }
  for (const id of uniquePinned) {
    if (!CLUES_BY_ID[id]) {
      return { valid: false, error: 'One or more pinned clues are invalid.' };
    }
  }

  const hits = uniquePinned.filter((id) => theory.bestClues.includes(id)).length;
  const matchQuality = hits === 2 ? 'Strong Evidence Match' : hits === 1 ? 'Partial Evidence Match' : 'Plausible Alternative';
  const debrief = DEBRIEFS[theory.id];

  return {
    valid: true,
    theoryId: theory.id,
    theoryTitle: theory.title,
    pinnedClueIds: uniquePinned,
    matchQuality,
    debriefTitle: debrief.title,
    debriefText: debrief.text,
    historicalNote: debrief.note,
  };
}
