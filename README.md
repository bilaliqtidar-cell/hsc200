# HSC200 Test Lab

Static study site for the HSC200 term test (UTM, Fall 2026): lecture notes for L2 to L11, 443 MCQs, 73 short answers, 29 diagram-labelling sets, flashcards, a timed mock test, interactive tools and a third-person open world.

No build step. Deploy as a static site (Vercel: framework preset "Other", no build command, output directory = repo root). Open `index.html`.

**Course figures:** the images in `img/d_*`, `img/f_*` and `img/p_*` are from the instructor's slides. The course syllabus prohibits redistributing course materials, so keep this repository and any deployment private.

## Third-party assets
- three.js r160 and examples (MIT): `vendor/three.module.min.js`, `vendor/jsm/`
- opentype.js 1.3.4 (MIT): `vendor/opentype.module.min.js`
- EB Garamond and Inter (SIL OFL 1.1, via Fontsource): `vendor/font_*.js`
- BodyParts3D, © The Database Center for Life Science, CC BY 4.0: `vendor/human.mesh.js`, `vendor/human2.mesh.js`
- Fox model (glTF Sample Assets): PixelMannen CC0, tomkranis CC BY 4.0, AsoboStudio and scurest CC BY 4.0: `vendor/fox.mesh.js`
- Microsoft Rocketbox Avatar Library and animations (MIT): `vendor/people/`
- Poly Haven models, textures and HDRI (CC0): `vendor/env/`, `img/t_*`, `img/sky.jpg`
- Audio via OpenGameArt: birds by isaiah658 (CC0), wind-01 by AntumDeluge (CC-BY 3.0), running water by HippoDevelopment (CC-BY 3.0), footsteps by Fantozzi (CC0): `vendor/audio.js`
- Ray Optics Simulation (Apache 2.0) is linked, not included.
