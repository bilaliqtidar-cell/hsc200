HSC.add({
id:'L3',num:3,title:'Discipline conventions & perspective',sub:'Botany, zoology, palaeontology; aerial and linear perspective',
learn:[
{h:'Conventions shared by every discipline',html:`<ol><li>Drawings should <b>show all diagnostic parts or structures</b>.</li><li><b>Cardinal views</b> should be adhered to, if possible, while <b>avoiding distortion and foreshortening</b>.</li><li>A <b>lifelike interpretation</b> is preferred.</li><li><b>Include a scale bar</b>.</li></ol><p>Three disciplines covered: <b>botany, zoology, palaeontology</b>.</p>`},
{h:'Botanical illustration',html:`<p>Shows <b>roots, stems, leaves, seeds, vascular system, reproductive organs and habitat</b> (Regina Hughes, <i>Lychnis alba</i>; Alice Tangerini).</p>`},
{h:'Zoological illustration',html:`<ul><li>Animals show <b>bilateral symmetry</b> (Haeckel's plates show other symmetries too).</li>
<li><b>Arthropods:</b> show <b>only one set of appendages in lateral view</b>. <b>Habitus illustrations</b> show the whole animal (beetles). Snodgrass's anatomy plates use labelled parts.</li>
<li><b>Fish:</b> traditional measurement points establish shape: <b>standard length, fork length, body depth</b> (T. Britt Griswold).</li>
<li><b>Amphibians:</b> standard measurements for frogs and salamanders (David Dennis).</li>
<li><b>Birds:</b> diagrammatic topography of a songbird; wing feather layers. The joint that looks like a backward "knee" is the <b>ankle</b>: birds stand on their toes (bird vs human-in-bird-posture comparison).</li></ul>`,diag:'feet'},
{h:'Foot posture',html:`<table class="t"><tr><th>Posture</th><th>Walks on</th><th>Slide example</th></tr><tr><td><b>Plantigrade</b></td><td>Whole sole</td><td>Squirrel (and humans)</td></tr><tr><td><b>Digitigrade</b></td><td>Toes</td><td>Dog (and birds)</td></tr><tr><td><b>Unguligrade</b></td><td>Tips of the digits (hooves)</td><td>Deer</td></tr></table>`},
{h:'Palaeontological illustration',html:`<p>Presents fossil evidence: specimen drawings with scale bars (Diane Scott's <i>Owenetta</i>, procolophonids, <i>Labidosaurus</i> with a 2 cm bar), skeletal reconstructions (Gregory S. Paul) and life restorations (<i>Gerobatrachus</i> by Michael Skrepnick).</p>`},
{h:'Perspective',html:`<p><b>Perspective</b> = the optical effect that conveys <b>distance, space and solidity</b>, <b>based on one viewpoint</b>. Two kinds: <b>aerial</b> and <b>linear</b>.</p>
<p><b>Aerial perspective:</b> the effect of <b>moisture and airborne particulate matter</b> on our perception of distant objects. Results in the diminution of <b>tone, colour, texture and detail</b> (distant objects look paler and bluer). Used in medical art too: Jean Miller's "landscape of the liver".</p>
<p><b>Linear perspective:</b> a system for creating an illusion of depth on a two-dimensional surface:</p>
<ul><li><b>Convergence:</b> parallel lines appear to meet at the horizon.</li><li><b>Foreshortening:</b> equal distances appear to become shorter as they recede.</li><li><b>Diminution:</b> equal-sized objects appear to get smaller as they recede.</li></ul>`,figs:[['f_140_2','Aerial perspective: tone, colour, texture and detail diminish'],['f_141_0','Jean A. Miller, landscape of the liver']]},
{h:'One-, two- and three-point',html:`<table class="t"><tr><th>Type</th><th>Vanishing points</th><th>Key trait</th></tr><tr><td><b>One-point</b></td><td>1 VP on the horizon line</td><td>Face-on view down tracks or a hallway</td></tr><tr><td><b>Two-point</b></td><td>VP1 and VP2 on the horizon line</td><td>Corner view; verticals stay vertical</td></tr><tr><td><b>Three-point</b></td><td>VP1, VP2 on the horizon + VP3 above or below</td><td>Looking down (Empire State) or up; verticals converge too</td></tr></table>
<p>The <b>horizon line</b> sits at the viewer's eye level.</p>`,tool:'persp',diag:'persp'},
{h:'History of perspective',html:`<p><b>Giotto di Bondone</b> (1266/7 to 1337): early attempts at depth. <b>Filippo Brunelleschi</b> (1377 to 1446): Florence, credited with linear perspective. <b>Leon Battista Alberti</b> (1404 to 1472): codified it. <b>Albrecht Dürer</b>: <i>A draughtsman drawing a portrait</i> (1532) shows a perspective drawing device. <b>Raphael</b>: <i>School of Athens</i> (c.1510 to 11), a one-point composition. <b>Hans Vredeman de Vries</b>: <i>Perspective</i> (1604).</p>`}
],
mcq:[
['Which is NOT one of the general discipline-specific conventions?','Use dramatic lighting from below','Show all diagnostic parts or structures','Use cardinal views, avoiding distortion and foreshortening','Include a scale bar','The four: diagnostic parts, cardinal views, lifelike interpretation, scale bar.'],
['Why include a scale bar in a scientific illustration?','It shows the true size of the specimen','It marks the light direction','It indicates the plane of section','It is required for copyright','A scale bar lets viewers judge actual size.'],
['Cardinal views should be used, if possible, while avoiding:','Distortion and foreshortening','Colour','Scale bars','Labels','Slide wording.'],
['Which interpretation is preferred in discipline-specific illustration?','A lifelike interpretation','An abstract interpretation','A cartoon interpretation','A purely diagrammatic interpretation','"A lifelike interpretation is preferred."'],
['Which three disciplines were covered?','Botany, zoology, palaeontology','Botany, geology, chemistry','Zoology, astronomy, medicine','Microbiology, botany, ecology','The lecture covered botany, zoology and palaeontology.'],
['Which item is listed as part of botanical illustration?','Habitat','Bilateral symmetry','Fork length','Foot posture','Botany: roots, stems, leaves, seeds, vascular system, reproductive organs, habitat.'],
['Which list matches the components of botanical illustration?','Roots, stems, leaves, seeds, vascular system, reproductive organs, habitat','Head, thorax, abdomen, appendages','Standard length, fork length, body depth','Skull, mandible, vertebrae','The other lists belong to arthropods, fish and vertebrate skeletons.'],
['Zoological illustration emphasizes which type of symmetry in most animals?','Bilateral symmetry','Radial symmetry only','Asymmetry','Rotational symmetry','The zoological slide shows the bilateral symmetry of human and dog.'],
['In a lateral view of an arthropod, the convention is to:','Show only one set of appendages','Show all appendages from both sides','Omit all appendages','Draw appendages in a different colour','Showing the far-side legs creates clutter, so only the near set is drawn.'],
['A "habitus" illustration shows:','The whole organism in its natural overall form','Only the mouthparts','A cross-section','The habitat only','Habitus illustrations (the beetles) show the entire animal.'],
['Which measurements appear on the traditional fish diagram?','Standard length, fork length and body depth','Wingspan and tarsus length','Snout-vent length only','Shell height and width','T. Britt Griswold\'s diagram shows the traditional points for measurements.'],
['Standard measurements for frogs and salamanders belong to which illustration category?','Amphibian illustration','Fish illustration','Arthropod illustration','Bird illustration','The David Dennis diagram.'],
['The backward-bending joint in a bird\'s leg that looks like a knee is actually the:','Ankle','Knee','Hip','Wrist','Birds stand on their toes, so the visible joint is the ankle (bird vs human comparison).'],
['A dog walks on its toes. Its foot posture is:','Digitigrade','Plantigrade','Unguligrade','Palmar','Digitigrade = on the digits.'],
['A squirrel (and a human) walks on the whole sole. Its foot posture is:','Plantigrade','Digitigrade','Unguligrade','Plantar-flexed','Plantigrade = sole flat.'],
['A deer walks on the tips of its digits (hooves). Its foot posture is:','Unguligrade','Digitigrade','Plantigrade','Cursorial','Unguligrade = on hooves.'],
['Birds share which foot posture with dogs?','Digitigrade','Plantigrade','Unguligrade','None','Birds walk on their toes.'],
['The diagram of a songbird with labelled feather tracts is called a:','Diagrammatic topography','Habitus illustration','Cladogram','Life restoration','Nancy Halliday\'s "Diagrammatic topography of a songbird".'],
['Palaeontological illustration primarily presents:','Evidence from fossils','Living habitats only','Microscopic cell structure','Plant reproductive organs','Specimen drawings and reconstructions present fossil evidence.'],
['The Labidosaurus skull illustrations by Diane Scott include:','A 2 cm scale bar','A colour key','A vanishing point','A habitus view','Scale bars are a convention in palaeontological figures.'],
['Perspective is defined as the optical effect that conveys:','Distance, space and solidity','Colour and temperature','Texture and gloss','Symmetry and balance','And it is based on one viewpoint.'],
['Perspective is based on:','One viewpoint','Two viewpoints','The light source','The scale bar','A single fixed viewpoint.'],
['What are the two kinds of perspective?','Aerial and linear','Linear and radial','Aerial and atmospheric','Isometric and oblique','Aerial and linear.'],
['Aerial perspective is caused by:','Moisture and airborne particulate matter','Converging parallel lines','The camera lens','Foreshortening','The atmosphere between viewer and object.'],
['Aerial perspective results in the diminution of:','Tone, colour, texture and detail','Size only','Line weight and contour','Hue and temperature only','Four things diminish with distance.'],
['Which is NOT diminished in aerial perspective?','Size of objects','Tone','Detail','Texture','Size diminution belongs to linear perspective.'],
['Distant mountains appearing paler and bluer are an example of:','Aerial perspective','One-point perspective','Foreshortening','Convergence','Atmospheric haze.'],
['Linear perspective is:','A system for creating an illusion of depth on a two-dimensional surface','The effect of haze on distant objects','A colour system','A printing method','Slide definition.'],
['"Parallel lines appear to meet at the horizon" describes:','Convergence','Foreshortening','Diminution','Aerial perspective','Convergence.'],
['"Equal distances appear to become shorter as they recede" describes:','Foreshortening','Convergence','Diminution','Proximity','Foreshortening.'],
['"Equal-sized objects appear to get smaller as they recede" describes:','Diminution','Convergence','Foreshortening','Aerial perspective','Diminution.'],
['One-point perspective has:','A single vanishing point on the horizon line','Two vanishing points on the horizon line','Three vanishing points','No horizon line','Railway tracks and the hallway examples.'],
['Two-point perspective has:','Two vanishing points on the horizon line, with verticals staying vertical','One vanishing point','Two vanishing points above and below the horizon','Three vanishing points','Used for a corner view of a building.'],
['Three-point perspective adds a third vanishing point that is:','Above or below the horizon line, so vertical lines also converge','On the horizon between VP1 and VP2','At the viewer\'s eye','At infinity to the left','The Empire State Building from above.'],
['The horizon line in linear perspective corresponds to:','The viewer\'s eye level','The ground line','The top of the picture','The vanishing point of verticals','Horizon = eye level.'],
['A view straight down a railway track is best drawn in:','One-point perspective','Two-point perspective','Three-point perspective','Aerial perspective only','All lines converge to one VP.'],
['A bird\'s-eye view looking down on a skyscraper uses:','Three-point perspective','One-point perspective','Two-point perspective','No perspective','The verticals converge to a VP below.'],
['Who is credited with developing linear perspective in Renaissance Florence?','Filippo Brunelleschi','Albrecht Dürer','Giotto','Raphael','Brunelleschi (1377 to 1446).'],
['Leon Battista Alberti (1404 to 1472) is associated with:','The history and codification of linear perspective','The invention of lithography','The camera obscura','The first printing press','Listed with Brunelleschi on the perspective slides.'],
['Dürer\'s 1532 woodcut "A draughtsman drawing a portrait" shows:','A device for drawing in correct perspective','A printing press','A camera obscura','An engraving tool','A grid/sighting device for perspective.'],
['Raphael\'s "School of Athens" is used as an example of:','Linear perspective','Aerial perspective','Mezzotint','Chromolithography','A classic central vanishing point.'],
['Which earlier painter (1266/7 to 1337) is shown at the start of the history of perspective?','Giotto di Bondone','Brunelleschi','Vredeman de Vries','Raphael','Giotto preceded the mathematical system.'],
['Hans Vredeman de Vries published:','Perspective (1604)','Micrographia (1665)','De humani corporis fabrica (1543)','The Pencil of Nature (1844)','His 1604 book on perspective.'],
['Radivoj Krstic\'s "Human Microscopic Anatomy" illustration is used as an example of:','Three-point perspective','Aerial perspective','One-point perspective','A habitus view','The red construction lines show three VPs.']
],
sa:[
['List the four conventions shared by botanical, zoological and palaeontological illustration.','Show all diagnostic parts or structures; use cardinal views if possible, avoiding distortion and foreshortening; a lifelike interpretation is preferred; include a scale bar.'],
['Name the components shown in botanical illustration.','Roots, stems, leaves, seeds, vascular system, reproductive organs, habitat.'],
['Define plantigrade, digitigrade and unguligrade and give the slide example of each.','Plantigrade: walks on the whole sole (squirrel, human). Digitigrade: walks on the toes (dog, birds). Unguligrade: walks on the tips of the digits/hooves (deer).'],
['Define perspective and compare aerial and linear perspective.','Perspective: the optical effect that conveys distance, space and solidity, based on one viewpoint. Aerial: moisture and particulates diminish tone, colour, texture and detail of distant objects. Linear: a system for an illusion of depth on a 2D surface using convergence, foreshortening and diminution.'],
['Define convergence, foreshortening and diminution.','Convergence: parallel lines appear to meet at the horizon. Foreshortening: equal distances appear shorter as they recede. Diminution: equal-sized objects appear smaller as they recede.'],
['Distinguish one-, two- and three-point perspective.','One-point: one VP on the horizon. Two-point: two VPs on the horizon; verticals stay vertical. Three-point: two VPs on the horizon plus a third above or below; verticals converge.'],
['State the arthropod lateral-view convention and explain why.','Show only one set of appendages in lateral view, so the far-side legs do not clutter and obscure the diagnostic structures.'],
['Name four figures in the history of perspective drawing.','Giotto, Brunelleschi, Alberti, Dürer (also Raphael, Vredeman de Vries).']
]});
