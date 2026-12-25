// What can be observed on a specimen. The keys are used in data/properties.csv.
const option = (key, name, name_de, extra = {}) => ({ key, name, name_de, ...extra });

export const TESTS = [
  { key: 'lustre', name: 'Lustre', name_de: 'Glanz', color: '#86680f', hint: 'Turn a fresh surface in the light.', hint_de: 'Frische Fläche im Licht drehen.', options: [
    option('metallic', 'Metallic', 'Metallglanz'), option('adamantine', 'Adamantine', 'Diamantglanz'), option('glassy', 'Glassy', 'Glasglanz'),
    option('pearly', 'Pearly', 'Perlmuttglanz'), option('silky', 'Silky', 'Seidenglanz'), option('greasy', 'Greasy', 'Fettglanz'), option('dull', 'Dull', 'Matt')] },
  { key: 'streak', name: 'Streak', name_de: 'Strich', color: '#7a3527', hint: 'Rub it on unglazed porcelain. Colourless counts as white.', hint_de: 'Auf unglasiertem Porzellan reiben. Farblos zählt als weiß.', options: [
    option('white', 'White', 'Weiß', { swatch: '#f0eee8' }), option('grey', 'Grey', 'Grau', { swatch: '#8c8f94' }), option('black', 'Black', 'Schwarz', { swatch: '#17181a' }),
    option('brown', 'Brown', 'Braun', { swatch: '#7b4a26' }), option('red', 'Red', 'Rot', { swatch: '#a83226' }), option('orange', 'Orange', 'Orange', { swatch: '#e0832a' }),
    option('yellow', 'Yellow', 'Gelb', { swatch: '#dcb83c' }), option('green', 'Green', 'Grün', { swatch: '#4f9a63' }), option('blue', 'Blue', 'Blau', { swatch: '#4678c0' })] },
  { key: 'hardness', name: 'Hardness', name_de: 'Ritzhärte', color: '#4a687c', hint: 'The softest tool that scratches it. Nail 2.5, copper coin 3.5, knife 5.5.', hint_de: 'Das weichste Werkzeug, das es ritzt. Nagel 2,5, Kupfermünze 3,5, Messer 5,5.', options: [
    option('nail', 'Fingernail', 'Fingernagel', { range: [0, 2.5] }), option('copper', 'Copper coin', 'Kupfermünze', { range: [2.5, 3.5] }),
    option('knife', 'Knife', 'Messer', { range: [3.5, 5.5] }), option('glass', 'None, scratches glass', 'Nichts, ritzt Glas', { range: [5.5, 7] }), option('hard', 'Scratches even quartz', 'Ritzt sogar Quarz', { range: [7.01, 10] })] },
  { key: 'cleavage', name: 'Cleavage', name_de: 'Spaltbarkeit', color: '#1c6b50', hint: 'Count the flat, shiny break directions and look at their angle.', hint_de: 'Glatte, glänzende Bruchrichtungen zählen und den Winkel ansehen.', options: [
    option('none', 'None', 'Keine'), option('one', '1 direction', '1 Richtung'), option('two90', '2, about 90°', '2, etwa 90°'), option('two120', '2, about 60° and 120°', '2, etwa 60° und 120°'),
    option('cube', '3 at 90°, cubes', '3 mit 90°, Würfel'), option('three', '3, not all 90°', '3, nicht alle 90°'), option('many', '4 or more', '4 oder mehr')] },
  { key: 'colors', name: 'Colour', name_de: 'Farbe', color: '#5a4990', hint: 'The weakest clue. Many minerals come in several colours.', hint_de: 'Das schwächste Merkmal. Viele Minerale haben mehrere Farben.', options: [
    option('colorless', 'Colourless', 'Farblos', { swatch: 'clear' }), option('white', 'White', 'Weiß', { swatch: '#f0eee8' }), option('grey', 'Grey', 'Grau', { swatch: '#8c8f94' }), option('black', 'Black', 'Schwarz', { swatch: '#17181a' }),
    option('brown', 'Brown', 'Braun', { swatch: '#7b4a26' }), option('red', 'Red, pink', 'Rot, rosa', { swatch: '#b8404a' }), option('orange', 'Orange', 'Orange', { swatch: '#e0832a' }), option('yellow', 'Yellow, golden', 'Gelb, golden', { swatch: '#dcb83c' }),
    option('green', 'Green', 'Grün', { swatch: '#4f9a63' }), option('blue', 'Blue', 'Blau', { swatch: '#4678c0' }), option('violet', 'Violet', 'Violett', { swatch: '#8a62b8' })] },
  { key: 'special', name: 'Special tests', name_de: 'Besonderes', color: '#7c2436', several: true, hint: 'Several can apply at once. Never lick an unknown mineral.', hint_de: 'Hier geht mehreres gleichzeitig. Unbekannte Minerale nie ablecken.', options: [
    option('acid', 'Fizzes with dilute acid', 'Braust mit verd. Salzsäure', { also: ['acidpowder'] }), option('magnetic', 'Magnetic', 'Magnetisch', { also: ['weakmagnetic'] }), option('salty', 'Tastes salty', 'Schmeckt salzig'),
    option('heavy', 'Feels heavy, over 4 g/cm³', 'Auffällig schwer, über 4 g/cm³'), option('sheets', 'Splits into thin sheets', 'Spaltet in dünne Blättchen'), option('conchoidal', 'Conchoidal fracture', 'Muscheliger Bruch'),
    option('marks', 'Marks paper', 'Färbt auf Papier ab'), option('malleable', 'Bends, can be hammered flat', 'Verformbar statt spröde')] },
];

export const REMARKS = {
  acidpowder: ['Fizzes only when powdered', 'Braust nur als Pulver'],
  weakmagnetic: ['Weakly magnetic', 'Schwach magnetisch'],
  radioactive: ['Radioactive', 'Radioaktiv'],
  garlic: ['Smells of garlic when struck', 'Riecht beim Anschlagen nach Knoblauch'],
};

/** Minerals that are easily confused, with the test that separates them. */
export const NOTES = {
  copper: ['Copper red, often with a green or black coating.', 'Kupferrot, oft mit grünem oder schwarzem Überzug.'], silver: ['Tarnishes dark grey to black.', 'Läuft dunkelgrau bis schwarz an.'],
  gold: ['Yellow streak and soft. Pyrite has a black streak and is hard.', 'Gelber Strich und weich. Pyrit hat einen schwarzen Strich und ist hart.'], platinum: ['Harder than silver and never tarnishes.', 'Härter als Silber und läuft nicht an.'],
  vaterite: ['Third form of CaCO₃ besides calcite and aragonite. Rare and unstable.', 'Dritte Form von CaCO₃ neben Calcit und Aragonit. Selten und instabil.'], cristobalite: ['High-temperature form of SiO₂. White balls in obsidian.', 'Hochtemperaturform von SiO₂. Weiße Kügelchen in Obsidian.'],
  coesite: ['High-pressure form of SiO₂. Not recognisable by hand, found at impact craters. The photo shows its host rock from the Ries crater.', 'Hochdruckform von SiO₂. Von Hand nicht erkennbar, kommt an Einschlagkratern vor. Das Foto zeigt das Wirtsgestein aus dem Nördlinger Ries.'], stishovite: ['Forms at even higher pressure than coesite. Not recognisable by hand. The photo shows its host rock from the Ries crater.', 'Braucht noch höheren Druck als Coesit. Von Hand nicht erkennbar. Das Foto zeigt das Wirtsgestein aus dem Nördlinger Ries.'],
  bastnasite: ['Important ore of the rare earths cerium and lanthanum.', 'Wichtiges Erz der Seltenen Erden Cer und Lanthan.'], fluorapatite: ['The most common apatite.', 'Der häufigste Apatit.'],
  plagioclase: ['Fine parallel lines on the cleavage (polysynthetic twins). Series from albite to anorthite.', 'Feine parallele Streifen auf der Spaltfläche (polysynthetische Zwillinge). Reihe von Albit bis Anorthit.'],
  sanidine: ['K-feldspar of volcanic rocks. Cooled too fast to unmix.', 'Kalifeldspat der Vulkanite. Zu schnell abgekühlt, um sich zu entmischen.'], hauyne: ['Bright blue foid of alkaline lavas. Never together with quartz.', 'Leuchtend blauer Foid in Alkalivulkaniten. Nie zusammen mit Quarz.'],
  augite: ['Short and stubby, eight-sided cross-section. Hornblende is longer and six-sided.', 'Kurz und gedrungen, Querschnitt achtseitig. Hornblende ist länglicher und sechsseitig.'], omphacite: ['Grass green, with red garnet in eclogite. Never together with plagioclase.', 'Grasgrün, mit rotem Granat im Eklogit. Nie zusammen mit Plagioklas.'],
  actinolite: ['Green needles, typical of greenschist.', 'Grüne Nadeln, typisch für Grünschiefer.'], tremolite: ['White, silky needles in marble. Hard to tell from wollastonite.', 'Weiße, seidige Nadeln im Marmor. Kaum von Wollastonit zu unterscheiden.'],
  glaucophane: ['Blue-grey amphibole. It gives blueschist its colour.', 'Blaugrauer Amphibol. Gibt dem Blauschiefer seine Farbe.'], arfvedsonite: ['Black amphibole of syenite and phonolite.', 'Schwarzer Amphibol in Syenit und Phonolith.'],
  anthophyllite: ['Usually brown and fibrous, in metamorphic ultramafic rocks.', 'Meist braun und faserig, in metamorphen Ultrabasiten.'], talc: ['Feels soapy. Hardness 1 on the Mohs scale.', 'Fühlt sich seifig an. Härte 1 der Mohs-Skala.'],
  topaz: ['Hardness 8 on the Mohs scale. One perfect cleavage, unlike quartz.', 'Härte 8 der Mohs-Skala. Eine perfekte Spaltbarkeit, anders als Quarz.'], kaolinite: ['Clay mineral from weathered feldspar. Dry pieces stick to the tongue.', 'Tonmineral aus verwittertem Feldspat. Trockene Stücke kleben an der Zunge.'],
  montmorillonite: ['Clay mineral that swells in water.', 'Tonmineral, das in Wasser aufquillt.'], zoisite: ['Similar formula to epidote, but without iron and with a different crystal structure.', 'Ähnliche Formel wie Epidot, aber ohne Eisen und mit anderer Kristallstruktur.'],
  cordierite: ['Changes from violet blue to yellowish when turned.', 'Wechselt beim Drehen von violettblau zu gelblich.'], tourmaline: ['Long, grooved prisms with a rounded triangular cross-section. The formula is for black tourmaline.', 'Längs geriefte Säulen mit rundlich dreieckigem Querschnitt. Die Formel gilt für schwarzen Turmalin.'],
  titanite: ['Wedge-shaped crystals.', 'Keilförmige Kristalle.'], carnallite: ['Tastes bitter and turns wet in moist air.', 'Schmeckt bitter und zerfließt in feuchter Luft.'], jadeite: ['Very tough. Forms at high pressure.', 'Sehr zäh. Entsteht bei hohem Druck.'],
  halite: ['Tastes salty. Sylvite is bitter.', 'Schmeckt salzig, Sylvin dagegen bitter.'], sylvite: ['Tastes bitter and salty.', 'Schmeckt bitter-salzig.'],
  pyrite: ['Cubes with fine lines. Harder than gold and brittle.', 'Würfel mit feiner Streifung. Härter als Gold und spröde.'], marcasite: ['Same formula as pyrite, but spear or comb shapes instead of cubes.', 'Gleiche Formel wie Pyrit, aber Speer- oder Kammformen statt Würfel.'],
  kyanite: ['About 4.5 along the blade, 6 to 7 across it. One perfect cleavage, a second one is weaker.', 'Längs der Stängel etwa 4,5, quer 6 bis 7. Eine sehr gute Spaltbarkeit, eine zweite ist schwächer.'], calcite: ['Clear pieces show everything double.', 'Klare Stücke zeigen alles doppelt.'],
  staurolite: ['Often twinned as a cross.', 'Oft als Kreuz verzwillingt.'], albite: ['Plagioclase shows fine parallel lines on the cleavage.', 'Plagioklas zeigt feine parallele Streifen auf der Spaltfläche.'],
  'k-feldspar': ['No fine parallel lines, unlike plagioclase.', 'Keine feinen parallelen Streifen, anders als Plagioklas.'], quartz: ['No cleavage. This separates it from feldspar.', 'Keine Spaltbarkeit. Das trennt ihn von Feldspat.'],
  hornblende: ['Cleavage angle 56° and 124°. Pyroxene has about 90°.', 'Spaltwinkel 56° und 124°. Pyroxen hat etwa 90°.'], diopside: ['Cleavage angle about 90°. Hornblende has 56° and 124°.', 'Spaltwinkel etwa 90°. Hornblende hat 56° und 124°.'],
  biotite: ['Springs back when bent, like all mica.', 'Federt beim Biegen zurück, wie alle Glimmer.'], chlorite: ['Bends but does not spring back, unlike mica.', 'Biegt sich, federt aber nicht zurück, anders als Glimmer.'],
  hematite: ['Red streak, even when it looks black.', 'Roter Strich, auch wenn es schwarz aussieht.'], nepheline: ['Greasy lustre. Never together with quartz.', 'Fettglanz. Kommt nie zusammen mit Quarz vor.'],
};
