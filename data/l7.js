HSC.add({
id:'L7',num:7,title:'Production standards',sub:'Colour space, gamut, file formats, compression, PPI/LPI/DPI',
learn:[
{h:'Colour space and gamut',html:`<p><b>RGB:</b> additive colour, R+G+B = white; the way colour is displayed on a monitor; based on light, not pigments. <b>CMYK:</b> subtractive colour; remove inks to get white (the blank sheet of white paper); the way colour is printed on a page; called <b>"process colour"</b>.</p><p><b>Gamut</b> = the range of colours a device can display or capture. <b>Human eye: widest gamut</b> (millions and millions of colours). <b>RGB (monitor): wide gamut</b> (millions of colours). <b>CMYK: smallest gamut.</b></p>`,figs:[['f_221_1','RGB vs CMYK gamut']]},
{h:'File formats',html:`<p>Different formats originated with competing hardware and software platforms. Some are <b>platform specific</b> (.bmp, .pict, .targa), some <b>production specific</b> (.ai, .psd, .indd), some <b>delivery specific</b> (.eps, .png, .gif).</p>
<table class="t"><tr><th>Format</th><th>Facts</th></tr>
<tr><td><b>TIFF (1986)</b></td><td>Tagged Image File Format. Developed by <b>Aldus</b> (originators of PageMaker) <b>and Microsoft</b>; now owned by Adobe. Cross-platform, <b>for print</b>. Supports RGB, CMYK and layers (2005). Built-in <b>lossless LZW</b> compression if desired.</td></tr>
<tr><td><b>PDF (1993)</b></td><td>Portable Document Format. Adobe, for platform-independent file interchange (free Acrobat Reader). Replacing EPS as the standard page description format. Supports RGB and CMYK. Contains pixel, vector, font and printer-specific information.</td></tr>
<tr><td><b>JPEG (1994)</b></td><td>Joint Photographic Experts Group (a committee of mathematicians and engineers). A file format <i>and</i> a compression algorithm (codec). Designed for rapid streaming via <b>lossy</b> compression. Supports RGB and CMYK but <b>use only with RGB</b>. For web photos or when small size is critical. Never for archiving originals, print, or <b>astronomical, medical or legal/forensic imaging</b>. JPEG 2000 supports paths.</td></tr>
<tr><td><b>GIF (1987)</b></td><td>Graphic Interchange Format (pronounced "jif"). CompuServe, for online transmission. Limited RGB colour table: <b>max 256 colours</b>. Supports <b>transparency and animation</b> (multiple images in one file). Good for flat-colour graphics.</td></tr>
<tr><td><b>PNG (1995)</b></td><td>Portable Network Graphic ("PNG, Not GIF"). <b>Patent-free</b> improvement over GIF. <b>Lossless</b>. Supports 24-bit colour, greyscale and transparency. <b>No CMYK, no animation.</b></td></tr></table>
<p><b>Anti-aliasing</b> softens jagged pixel edges by blending edge pixels; non-anti-aliased edges look stair-stepped.</p>`,figs:[['f_224_0','Anti-alias vs non-anti-alias']]},
{h:'Compression',html:`<p><b>Lossless:</b> <b>redundancy reduction</b>, a more efficient way of encoding colour information. <b>Reversible.</b> <b>LZW (Lempel-Ziv-Welch)</b> is used in TIFF and GIF. (Example: a 2.9 MB TIFF becomes 1.3 MB with LZW; a busier image only compresses to 1.6 MB.)</p><p><b>Lossy (JPEG):</b> <b>irrelevancy reduction</b>: removes data to enhance <b>luminance at the expense of chroma</b>. <b>Irreversible and cumulative</b> (re-saving loses more). Data is analyzed and reduced in <b>8-pixel blocks</b>.</p><p><b>Lossy (GIF):</b> file size falls because the colour table is reduced (256 colours or shades of grey). Irreversible. Use as few colours as necessary for further savings.</p>`,figs:[['f_226_0','Lossless LZW compression results']]},
{h:'Resolution: PPI, LPI, DPI',html:`<ul><li><b>PPI</b> (pixels per inch): the resolution of a digital raster file (scan, photo, art). Vector files have <b>no resolution</b>.</li><li><b>LPI</b> (lines per inch): the resolution of a <b>halftone</b> (the line screen used in reproduction).</li><li><b>DPI</b> (dots per inch): the resolution of a <b>printer</b>, counting its physical "machine dots" (you cannot see these). A monitor, projector, phone or tablet is NOT measured in dpi.</li></ul>
<p><b>Web:</b> 72 ppi (newer monitors 94 ppi and up). <b>Print:</b> the correct pixel resolution is typically <b>double the line screen</b>: <b>133 lpi x 2 = 266 ppi</b> (typical book and magazine), often rounded to 300; <b>150 lpi x 2 = 300 ppi</b>. The handout allows 1.5 to 2 times lpi. A 300 dpi laser printer supports only about 50 to 60 lpi; more dpi means more machine dots per halftone dot, so smoother tones.</p>
<p><b>Halftones:</b> tonal information is converted to a pattern of dots. Dot size conforms to the % grey of the original in each cell of the halftone screen. The dot pattern is transferred to a plate, where dots are treated to attract ink (hydrophilic for water-based ink, hydrophobic for oil-based). Historically made with a camera: lights at 45°, image reversed, high contrast film behind a glass screen.</p>`,tool:'ppi',diag:'dpi',figs:[['f_240_0','Halftones']]},
{h:'The bottom line',html:`<table class="t"><tr><th></th><th>Print</th><th>Web / multimedia</th></tr><tr><td>Colour space</td><td><b>CMYK</b></td><td><b>RGB</b></td></tr><tr><td>Files</td><td><b>TIFF, PDF</b></td><td><b>GIF, JPG, PNG</b></td></tr><tr><td>Resolution</td><td><b>2 x line screen (lpi)</b></td><td><b>72 ppi</b></td></tr></table><p>Files for download/web distribution: <b>PDF</b>.</p>`}
],
mcq:[
['Gamut is defined as:','The range of colours a device can display or capture','The number of pixels per inch','The compression ratio of a file','The angle of a halftone screen','Slide definition.'],
['Which has the widest gamut?','The human eye','An RGB monitor','CMYK print','A GIF file','Eye > RGB > CMYK.'],
['Which has the smallest gamut?','CMYK','RGB','The human eye','CIE 1931','Print reproduces the fewest colours.'],
['CMYK is also known as:','Process colour','Spot colour','Emissive colour','Indexed colour','"Process colour".'],
['In CMYK, how do you get white?','Remove the inks: white is the blank paper','Add all four inks','Add cyan and yellow','Use the K plate','Subtractive colour.'],
['RGB is based on:','Light, not pigments','Pigments','Ink density','Halftone dots','Monitors emit light.'],
['.bmp, .pict and .targa are examples of formats that are:','Platform specific','Production specific','Delivery specific','Lossless only','They began on particular hardware platforms.'],
['.ai, .psd and .indd are examples of formats that are:','Production specific','Platform specific','Delivery specific','Animated','Native application files.'],
['.eps, .png and .gif are examples of formats that are:','Delivery specific','Production specific','Platform specific','Print-only','Used to deliver finished work.'],
['Which file formats are recommended for print?','TIFF and PDF','JPG and GIF','PNG and GIF','BMP and PNG','The bottom line slide.'],
['Which file formats are recommended for the web or multimedia?','GIF, JPG and PNG','TIFF and PDF','AI and PSD','EPS and TIFF','The bottom line slide.'],
['Which format is recommended for download/web distribution of documents?','PDF','TIFF','GIF','BMP','Platform-independent.'],
['TIFF stands for:','Tagged Image File Format','Text Image File Format','Transfer Interchange File Format','Total Image Font Format','1986.'],
['TIFF was originally developed by:','Aldus and Microsoft (now owned by Adobe)','CompuServe','The Joint Photographic Experts Group','Apple','Aldus were the originators of PageMaker.'],
['Which compression is built into TIFF, if desired?','Lossless LZW','Lossy JPEG','8-pixel block reduction','Colour-table reduction to 256 colours','TIFF + LZW stays lossless.'],
['PDF was introduced in:','1993','1986','1987','1995','Portable Document Format, 1993.'],
['PDF contains:','Pixel, vector, font and printer-specific information','Only pixel information','Only vector information','Only RGB data','It packages a whole page.'],
['PDF is replacing which format as the standard page description format?','EPS','TIFF','GIF','BMP','Slide: replacing EPS.'],
['JPEG stands for:','Joint Photographic Experts Group','Joint Pixel Encoding Grid','Java Photo Exchange Graphic','Joint Print Export Group','A committee of mathematicians and engineers.'],
['JPEG is described as:','Both a file format and a compression algorithm (codec)','Only a file format','A printing process','A colour space','Format + codec.'],
['JPEG supports CMYK but should only be used with:','RGB','CMYK','Spot colours','Indexed colour','Use JPEG for screen images.'],
['JPEG must NOT be used for:','Astronomical, medical or legal/forensic imaging','Web photographs','Email attachments','Thumbnails','Lossy compression destroys data.'],
['Why not use JPEG for archiving original work?','Its lossy compression is destructive','It cannot store colour','It is too large','It only supports 256 colours','Each save loses more data.'],
['GIF was developed by:','CompuServe','Adobe','Aldus','Microsoft','For online image transmission, 1987.'],
['The maximum number of colours in a GIF is:','256','16.7 million','65,536','2','Limited RGB colour table.'],
['Which format supports animation?','GIF','PNG','JPEG','TIFF','Multiple images stored in one file.'],
['A flat-colour logo with few colours is a good candidate for:','GIF compression','JPEG compression','Mezzotint','CMYK conversion','A photo with complex tones suits JPEG.'],
['A photograph with complex tonal ranges is a good candidate for:','JPEG compression','GIF compression','A 2-bit file','Spot colour','JPEG for continuous-tone web images.'],
['PNG was created as:','A patent-free improvement over GIF','A replacement for PDF','A print format','A lossy photo format','"PNG, Not GIF".'],
['Which is TRUE of PNG?','Lossless, supports 24-bit colour and transparency, no CMYK or animation','Lossy, supports CMYK and animation','Limited to 256 colours','Developed by CompuServe in 1987','PNG, 1995.'],
['Lossless compression works by:','Redundancy reduction: more efficient encoding of colour information','Removing data the eye is less sensitive to','Reducing the colour table','Lowering the resolution','Reversible.'],
['LZW stands for:','Lempel-Ziv-Welch','Lossless Zip Wrapper','Layered Zone Width','Low Zoom Window','Used in TIFF and GIF.'],
['Lossy JPEG compression works by:','Irrelevancy reduction: keeping luminance at the expense of chroma','Redundancy reduction','Removing every other pixel','Converting to CMYK','The eye is more sensitive to brightness than colour.'],
['JPEG data is analyzed and reduced in blocks of:','8 pixels','2 pixels','256 pixels','72 pixels','8-pixel blocks.'],
['Lossy compression is described as:','Irreversible and cumulative','Reversible','Only applied once','Lossless after the first save','Re-saving a JPEG loses more each time.'],
['GIF compression reduces file size mainly by:','Reducing the colour table (256 colours or greys)','Discarding chroma in 8-pixel blocks','Adding layers','Vectorizing the image','Use as few colours as necessary.'],
['Anti-aliasing:','Softens jagged edges by blending edge pixels','Removes colour','Adds halftone dots','Converts RGB to CMYK','Non-anti-aliased edges look stair-stepped.'],
['PPI measures:','The resolution of a digital raster file','The resolution of a halftone','The resolution of a printer','The resolution of a vector file','Pixels per inch.'],
['LPI measures:','The resolution of a halftone (line screen)','The resolution of a digital file','A printer\'s machine dots','Monitor brightness','Lines per inch.'],
['DPI measures:','A printer\'s physical machine dots per inch','The pixels in an image file','The halftone line screen','A monitor\'s resolution','You cannot see machine dots.'],
['Which device\'s resolution is NOT measured in dpi?','A computer monitor','A laser printer','An imagesetter','An inkjet printer','Screens are measured in ppi.'],
['What is the resolution of a vector file?','It has no resolution (resolution-independent)','72 ppi','300 ppi','Twice the line screen','Only pixel files have ppi.'],
['The standard resolution for web and interactive media is:','72 ppi','300 ppi','133 lpi','600 dpi','Newer monitors exceed 94 ppi.'],
['The correct pixel resolution for print is typically:','Double the line screen (lpi)','Equal to the printer dpi','72 ppi','Half the line screen','2 x lpi.'],
['A typical book or magazine uses 133 lpi. What file resolution is needed?','266 ppi','133 ppi','72 ppi','600 ppi','133 x 2 = 266 (often rounded to 300).'],
['A job printed at 150 lpi needs a file resolution of:','300 ppi','150 ppi','225 ppi','75 ppi','150 x 2 = 300.'],
['Why is 266 ppi often rounded up to 300 ppi?','It is easier to remember and allows some enlargement without pixellation','Printers require exactly 300','JPEG requires it','Monitors display 300 ppi','From the PPI/LPI/DPI handout.'],
['In a halftone, the size of each dot conforms to:','The % grey value of the original image within each cell of the screen','The printer\'s dpi','The ink colour','The paper size','Dots vary in size but are equally spaced.'],
['A higher-dpi printer (600 vs 300 dpi) produces smoother halftones because:','More machine dots make up each halftone dot, giving a greater range of dot sizes','It uses more ink colours','It uses a coarser line screen','It converts to RGB','Shown on the 300 vs 600 dpi slide.'],
['Dots on a printing plate are treated to:','Attract ink (hydrophilic or hydrophobic depending on the ink)','Repel all ink','Change colour','Become transparent','Hydrophilic for water-based, hydrophobic for oil-based ink.']
],
sa:[
['Give the correct colour space, file formats and resolution for print and for the web.','Print: CMYK, TIFF/PDF, 2 x line screen (e.g. 300 ppi). Web/multimedia: RGB, JPG/GIF/PNG, 72 ppi. Distribution/download: PDF.'],
['Define PPI, LPI and DPI and explain how they relate.','PPI: resolution of a digital raster file. LPI: resolution of the halftone line screen. DPI: printer machine dots. File ppi should be ~2 x lpi; more printer dpi allows more halftone tones at a given lpi.'],
['Calculate the resolution needed for a 133 lpi magazine and explain the rounding.','133 x 2 = 266 ppi, usually rounded to 300 ppi because it is easy to remember and allows some enlargement without pixellation.'],
['Compare lossless and lossy compression, with an example of each.','Lossless: redundancy reduction, reversible (LZW in TIFF/GIF). Lossy: irrelevancy reduction, luminance kept at the expense of chroma, irreversible and cumulative, 8-pixel blocks (JPEG); GIF reduces the colour table to 256.'],
['Why must JPEG not be used for medical, astronomical or forensic images?','Its lossy compression permanently discards image data, so the image is no longer a faithful record.'],
['Compare GIF and PNG.','GIF (1987, CompuServe): max 256 colours, transparency and animation, lossy colour-table reduction. PNG (1995): patent-free GIF replacement, lossless, 24-bit, greyscale and transparency; no CMYK, no animation.'],
['Define gamut and rank the eye, RGB and CMYK.','Gamut: the range of colours a device can display or capture. Eye widest > RGB wide > CMYK smallest.']
]});
