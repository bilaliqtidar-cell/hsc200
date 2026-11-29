HSC.add({
id:'L2',num:2,title:'Conventions',sub:'Planes, orientation, light, form and line',
learn:[
{h:'Why conventions exist',html:`<p>Conventions create a <b>common language by which form is described both visually and literally</b>. <b>Precision and consistency</b> allow meaningful comparison and better understanding, and the vocabulary is <b>universal</b>. Ambiguous words like <i>top, bottom, up, down</i> are avoided.</p>`},
{h:'Planes of section',html:`<table class="t"><tr><th>Plane</th><th>Divides the body into</th></tr>
<tr><td><b>Sagittal</b></td><td>Left and right parts (anywhere, not necessarily equal)</td></tr>
<tr><td><b>Midsagittal</b></td><td>Exactly equal left and right halves, through the midline</td></tr>
<tr><td><b>Coronal</b></td><td>Front (ventral/anterior) and back (dorsal/posterior)</td></tr>
<tr><td><b>Transverse</b></td><td>Upper (superior) and lower (inferior); perpendicular to the other two</td></tr></table>
<p>The same planes apply to the quadruped (the bulldog slides): a sagittal plane runs head to tail; a transverse plane cuts across the body.</p><p><b>Key rule:</b> planes follow the body's own axes, not the floor. A transverse plane always cuts across the long axis (in a dog: head end vs tail end). Coronal always separates the back (spine) side from the belly side (in a dog it is horizontal, called the dorsal plane). Midsagittal is the special sagittal plane exactly on the midline; medial is a direction, not a plane.</p>`,tool:'body3d',diag:'planes'},
{h:'Spatial orientation',html:`<table class="t"><tr><th>Term</th><th>Meaning</th></tr>
<tr><td>Superior / Inferior</td><td>Toward the head / toward the feet</td></tr>
<tr><td>Anterior (Ventral) / Posterior (Dorsal)</td><td>Front (belly side) / back</td></tr>
<tr><td>Medial / Lateral</td><td>Toward the midline / away from the midline</td></tr>
<tr><td>Proximal / Distal</td><td>Nearer to / farther from a limb's attachment to the trunk</td></tr>
<tr><td>Palmar / Plantar</td><td>Palm of the hand / sole of the foot</td></tr></table>
<p><b>Quadrupeds:</b> cranial or rostral (toward the head), caudal (toward the tail), dorsal (back), ventral (belly). In a four-legged animal "superior" is the back, so these body-based terms replace it.</p>
<p><b>The brain ("BUT..."):</b> the neuraxis bends. In the forebrain, rostral = anterior and caudal = posterior. Along the brainstem, rostral = superior and caudal = inferior, and dorsal/ventral rotate with it.</p>`,diag:'orient'},
{h:'Lighting',html:`<p>A <b>single source of light</b> is optimal to reveal form and texture. The <b>main light should be 45° up and to the left</b> of the subject (the scientific convention: <b>upper left light</b>). A <b>secondary source or reflected light</b> fills in shadows and adds information.</p>
<p>On a lit sphere you see: <b>highlight</b> (brightest, facing the light), <b>core shadow</b> (darkest band on the object, where the surface turns away), <b>reflected light</b> (light bounced back into the shadow side), the <b>cast shadow</b> on the ground, with a dark <b>umbra</b> near the object and a soft <b>penumbra</b> edge.</p>`,tool:'light',diag:'sphere',figs:[['f_93_1','Reflected or secondary light fills the shadow side']]},
{h:'Representing form',html:`<ul><li><b>The moon:</b> at full moon (light from straight behind the viewer) the surface looks flat; near the terminator, raking light reveals crater Copernicus in depth.</li>
<li><b>The skull:</b> a frontal flash flattens it; side light from the upper left shows depth. Illustrators exaggerate light/shadow to convey information.</li>
<li><b>Surface planes:</b> each plane of a cube facing a different direction gets its own value.</li>
<li><b>Concavity vs convexity:</b> the same shape reads as a bump or a dent depending on where the shadow falls relative to the light. With upper-left light, a convex bump is lit upper left; a concave dent is shadowed upper left and lit lower right.</li>
<li><b>Texture:</b> <b>matte</b> (diffuse, no sharp highlight), <b>smooth</b>, <b>glossy</b> (a sharp <b>specular highlight</b>, like the cerylonid beetle).</li></ul>`,figs:[['f_104_0','Concavity and convexity: the palette'],['f_105_1','Cerylonid beetle: glossy specular highlights']],diag:'skull'},
{h:'Qualities of line',html:`<p>Line describes <b>edges, angles, surface markings, colour boundaries, texture, tonal shading and contour</b>. Varying line weight conveys depth: heavier lines sit forward, thinner lines recede or show internal structure. <b>Contour lines</b> follow the surface (the bent hose) to show volume. Contoured crosshatching wraps around form.</p>`,figs:[['f_111_0','Qualities of line']]}
],
mcq:[
['Which plane divides the body into left and right parts that need not be equal?','Sagittal','Coronal','Transverse','Frontal-oblique','A sagittal plane can be anywhere left of or right of the midline. Only the midsagittal plane is exactly through the midline.'],
['Which plane divides the body exactly into equal left and right halves?','Midsagittal','Sagittal','Coronal','Transverse','The midsagittal plane passes through the midline (marked by the navel), giving equal halves.'],
['Which plane divides the body into dorsal and ventral (back and front) parts?','Coronal','Sagittal','Transverse','Midsagittal','The coronal plane separates front from back.'],
['Which plane divides the body into superior and inferior parts?','Transverse','Coronal','Sagittal','Midsagittal','The transverse plane cuts across horizontally, perpendicular to the coronal and sagittal planes.'],
['The transverse plane is perpendicular to which planes?','Both the coronal and sagittal planes','Only the sagittal plane','Only the coronal plane','Neither; it is parallel to both','Transverse is horizontal; coronal and sagittal are both vertical.'],
['A structure closer to the midline of the body is described as:','Medial','Lateral','Distal','Superior','Medial = toward the midline. Lateral = away from it.'],
['A structure farther from the midline is described as:','Lateral','Medial','Proximal','Ventral','Lateral = away from the midline (not "left").'],
['On a limb, "proximal" means:','Nearer to the limb\'s attachment to the trunk','Farther from the attachment','Closer to the midline of the body','Toward the front of the body','Proximal/distal are measured along a limb from where it attaches.'],
['The wrist is ____ to the elbow.','Distal','Proximal','Medial','Superior only','The wrist is farther from the shoulder attachment than the elbow.'],
['The palm-side surface of the hand is called:','Palmar','Plantar','Dorsal','Caudal','Palmar = palm; plantar = sole of the foot.'],
['The sole of the foot is the ____ surface.','Plantar','Palmar','Ventral','Rostral','Plantar refers to the sole.'],
['In human anatomical position, "anterior" is equivalent to:','Ventral','Dorsal','Caudal','Lateral','Anterior (front) = ventral in a standing human.'],
['In human anatomical position, "posterior" is equivalent to:','Dorsal','Ventral','Medial','Plantar','Posterior (back) = dorsal.'],
['In a quadruped such as a dog, the direction toward the head is:','Cranial (rostral)','Caudal','Superior','Distal','Cranial/rostral = toward the head; caudal = toward the tail.'],
['In a quadruped, the direction toward the tail is:','Caudal','Cranial','Rostral','Anterior only','Caudal = toward the tail.'],
['In a quadruped, the back of the animal is described as:','Dorsal','Ventral','Superior','Plantar','Dorsal = back; ventral = belly.'],
['Why are words like "top", "bottom", "up" and "down" avoided in scientific illustration?','They are ambiguous; they change with the viewer\'s or specimen\'s position','They are too informal for publication','They only apply to human anatomy','They cannot be translated into other languages','Orientation terms are relative to the body, so they stay correct whatever its position.'],
['According to the lecture, conventions in scientific illustration exist mainly to:','Create a common language for describing form visually and literally','Make illustrations more decorative','Protect the illustrator\'s copyright','Reduce printing costs','Precision and consistency allow meaningful comparison and better understanding.'],
['Precision and consistency in conventions allow:','Meaningful comparison and better understanding','Faster drawing times','Use of more colours','Larger file sizes','Direct quote from the slides.'],
['Why does the lecture say "BUT..." when showing the brain?','The neuraxis bends, so rostral/caudal and dorsal/ventral change direction between brain and brainstem','The brain has no orientation terms','Brain illustrations always use upper-right lighting','The brain is only ever drawn in transverse section','Above the bend rostral = anterior; along the brainstem rostral = superior.'],
['Along the brainstem, "rostral" points:','Superior (toward the top of the head)','Posterior','Inferior','Lateral','The brainstem is roughly vertical, so rostral is superior there.'],
['How many light sources are optimal to reveal form and texture?','One main (single) source','Two equal sources','Three-point lighting','Diffuse light from all sides','A single source of light is optimal; a secondary/reflected light only fills shadows.'],
['The scientific lighting convention places the main light:','45° up and to the upper left of the subject','Directly in front of the subject','Upper right at 45°','Directly below the subject','Upper left, 45°.'],
['What is the role of a secondary or reflected light?','It fills in shadows and adds additional information','It replaces the main light','It removes all shadows','It creates the highlight','Slide: secondary source or reflected light fills in shadows and adds information.'],
['On a lit sphere, the brightest area facing the light source is the:','Highlight','Core shadow','Penumbra','Reflected light','Highlight faces the light directly.'],
['The darkest band on the object itself, between the lit side and the reflected light, is the:','Core shadow','Cast shadow','Umbra','Highlight','The core shadow sits where the surface turns away from the light, before reflected light bounces back.'],
['Light bounced from the surroundings back onto the shadow side of an object is:','Reflected light','Core shadow','Specular highlight','Penumbra','Reflected light lightens the shadow edge.'],
['The shadow an object throws onto the surface beneath it is the:','Cast shadow','Core shadow','Highlight','Reflected light','Cast shadow = on the ground plane.'],
['The darkest part of the cast shadow, closest to the object, is the:','Umbra','Penumbra','Core shadow','Highlight','Umbra = dark core of the cast shadow; penumbra = soft outer edge.'],
['The soft, lighter outer edge of a cast shadow is the:','Penumbra','Umbra','Core shadow','Reflected light','Penumbra = partial shadow.'],
['A glossy surface is identified by:','A sharp specular highlight','No highlight at all','A wide, soft highlight only','A darker cast shadow','Glossy surfaces reflect a crisp specular highlight (the beetle example).'],
['Compared with a glossy sphere, a matte sphere shows:','A soft, diffuse highlight with no sharp specular spot','A sharper specular highlight','No core shadow','No cast shadow','Matte surfaces scatter light.'],
['Why does crater Copernicus show more depth in a crescent moon than at full moon?','Raking (low-angle) light casts shadows that reveal form; frontal light flattens it','The moon is closer at the crescent phase','Full moon light is coloured','Copernicus is only visible at crescent','The skull photographed with flash shows the same flattening.'],
['A skull photographed with an on-camera flash looks flat because:','The light comes from the front, so there are few shadows to show depth','The flash is too dim','Flash makes surfaces glossy','The skull is out of focus','Frontal light illuminates everything evenly and depth cues disappear.'],
['When drawing, illustrators often ____ light and shadow to convey information.','Exaggerate','Remove','Average out','Avoid','The lecture notes that artists exaggerate features to convey form.'],
['In the "surface planes" cube examples, why does each face read differently?','Each plane faces a different direction relative to the light, so it receives a different value','Each face is a different colour','The cube is in two-point perspective','The faces have different textures','Shading by plane makes a 2D drawing appear 3D.'],
['The same dimple can read as concave or convex depending on:','Where the light and shadow fall','The line weight used','The paper colour','The scale bar','With upper-left light, a convex bump is lit upper left; a concave dent is shadowed upper left.'],
['Which is NOT one of the qualities of line listed in the lecture?','Perspective','Edges','Tonal shading','Colour boundaries','The seven: edges, angles, surface markings, colour boundaries, texture, tonal shading, contour.'],
['Which list matches the qualities of line from the lecture?','Edges, angles, surface markings, colour boundaries, texture, tonal shading, contour','Hue, saturation, luminosity, temperature','Alignment, contrast, proximity, repetition','Convergence, foreshortening, diminution','The others are colour elements, design principles and perspective characteristics.'],
['Changing line weight in an illustration (thinner lines) generally signals:','Parts that are farther away or internal','Parts that are closest to the viewer','Areas in highlight only','Colour boundaries only','Heavier lines come forward; thinner lines recede.'],
['Contour lines (the bending hose example) show:','The three-dimensional volume of a surface by following its form','Only the outer edge of the object','The colour of the object','The scale of the object','Lines that wrap around the surface describe volume.']
],
sa:[
['Name the four planes of section and state what each divides the body into.','Sagittal: left/right (any position). Midsagittal: exactly equal left/right through the midline. Coronal: front/back (ventral/dorsal). Transverse: superior/inferior, perpendicular to the other two.'],
['State the standard lighting convention in scientific illustration and give two reasons for it.','A single main light source, 45° up and to the left (upper left). A single source best reveals form and texture; a consistent convention lets viewers read concave vs convex correctly and compare images. A secondary/reflected light fills shadows and adds information.'],
['Label the six light/shadow areas on a sphere under a single light.','Highlight, core shadow, reflected light, cast shadow, umbra (dark core of cast shadow), penumbra (soft edge of cast shadow).'],
['Define medial, lateral, proximal and distal.','Medial: toward the midline. Lateral: away from the midline. Proximal: nearer to a limb\'s attachment. Distal: farther from the attachment.'],
['List the seven qualities of line.','Edges, angles, surface markings, colour boundaries, texture, tonal shading, contour.'],
['Why are conventions used in scientific illustration? Give three points from the lecture.','They create a common language for describing form visually and literally; precision and consistency allow meaningful comparison and better understanding; the vocabulary is universal; ambiguous words (top, bottom, up, down) are avoided.'],
['Give the directional terms used for a quadruped and explain why "superior" is not used.','Cranial/rostral (head), caudal (tail), dorsal (back), ventral (belly). The animal\'s body is horizontal, so body-based terms stay correct while "superior" would point at the back.'],
['Explain why the moon and the skull look flat under frontal light, and what fixes it.','Light from the viewer\'s direction leaves few shadows, so depth cues disappear. Raking or upper-left side light creates highlights, core shadows and cast shadows that reveal form.']
]});
