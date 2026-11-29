/* CMYK process-print halftone. Adapted from three.js HalftoneShader (MIT, (c) three.js authors, by meatbags):
   the RGB channel screens are replaced with four subtractive ink screens (C, M, Y, K) on white paper. */
export const CMYKHalftoneShader = {
	uniforms: {
		tDiffuse: { value: null }, shape: { value: 1 }, radius: { value: 6 },
		rotC: { value: 105 * Math.PI / 180 }, rotM: { value: 75 * Math.PI / 180 }, rotY: { value: 90 * Math.PI / 180 }, rotK: { value: 45 * Math.PI / 180 },
		plates: { value: [ 1, 1, 1, 1 ] }, scatter: { value: 0 }, width: { value: 1 }, height: { value: 1 }, zoom: { value: 1 }, panOff: { value: [ 0, 0 ] }, split: { value: 0 }
	},
	vertexShader: `

		varying vec2 vUV;

		void main() {

			vUV = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);

		}`,
	fragmentShader: `

		#define SQRT2_MINUS_ONE 0.41421356
		#define SQRT2_HALF_MINUS_ONE 0.20710678
		#define PI2 6.28318531
		#define SHAPE_DOT 1
		#define SHAPE_ELLIPSE 2
		#define SHAPE_LINE 3
		#define SHAPE_SQUARE 4
		#define BLENDING_LINEAR 1
		#define BLENDING_MULTIPLY 2
		#define BLENDING_ADD 3
		#define BLENDING_LIGHTER 4
		#define BLENDING_DARKER 5
		uniform sampler2D tDiffuse;
		uniform float radius;
		uniform float rotC;
		uniform float rotM;
		uniform float rotY;
		uniform float rotK;
		uniform vec4 plates;
		uniform float zoom;
		uniform vec2 panOff;
		uniform float split;
		uniform float scatter;
		uniform float width;
		uniform float height;
		uniform int shape;
				varying vec2 vUV;
				const int samples = 8;

		float blend( float a, float b, float t ) {

		// linear blend
			return a * ( 1.0 - t ) + b * t;

		}

		float hypot( float x, float y ) {

		// vector magnitude
			return sqrt( x * x + y * y );

		}

		float rand( vec2 seed ){

		// get pseudo-random number
			return fract( sin( dot( seed.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );

		}

		float distanceToDotRadius( float channel, vec2 coord, vec2 normal, vec2 p, float angle, float rad_max ) {

		// apply shape-specific transforms
			float dist = hypot( coord.x - p.x, coord.y - p.y );
			float rad = channel;

			if ( shape == SHAPE_DOT ) {

				rad = pow( abs( rad ), 1.125 ) * rad_max;

			} else if ( shape == SHAPE_ELLIPSE ) {

				rad = pow( abs( rad ), 1.125 ) * rad_max;

				if ( dist != 0.0 ) {
					float dot_p = abs( ( p.x - coord.x ) / dist * normal.x + ( p.y - coord.y ) / dist * normal.y );
					dist = ( dist * ( 1.0 - SQRT2_HALF_MINUS_ONE ) ) + dot_p * dist * SQRT2_MINUS_ONE;
				}

			} else if ( shape == SHAPE_LINE ) {

				rad = pow( abs( rad ), 1.5) * rad_max;
				float dot_p = ( p.x - coord.x ) * normal.x + ( p.y - coord.y ) * normal.y;
				dist = hypot( normal.x * dot_p, normal.y * dot_p );

			} else if ( shape == SHAPE_SQUARE ) {

				float theta = atan( p.y - coord.y, p.x - coord.x ) - angle;
				float sin_t = abs( sin( theta ) );
				float cos_t = abs( cos( theta ) );
				rad = pow( abs( rad ), 1.4 );
				rad = rad_max * ( rad + ( ( sin_t > cos_t ) ? rad - sin_t * rad : rad - cos_t * rad ) );

			}

			return rad - dist;

		}

		struct Cell {

		// grid sample positions
			vec2 normal;
			vec2 p1;
			vec2 p2;
			vec2 p3;
			vec2 p4;
			float samp2;
			float samp1;
			float samp3;
			float samp4;

		};

		vec4 getSample( vec2 point ) {

		// multi-sampled point
			vec4 tex = texture2D( tDiffuse, vec2( point.x / width, point.y / height ) );
			float base = rand( vec2( floor( point.x ), floor( point.y ) ) ) * PI2;
			float step = PI2 / float( samples );
			float dist = radius * 0.66;

			for ( int i = 0; i < samples; ++i ) {

				float r = base + step * float( i );
				vec2 coord = point + vec2( cos( r ) * dist, sin( r ) * dist );
				tex += texture2D( tDiffuse, vec2( coord.x / width, coord.y / height ) );

			}

			tex /= float( samples ) + 1.0;
			return tex;

		}

		Cell getReferenceCell( vec2 p, vec2 origin, float grid_angle, float step ) {

		// get containing cell
			Cell c;

		// calc grid
			vec2 n = vec2( cos( grid_angle ), sin( grid_angle ) );
			float threshold = step * 0.5;
			float dot_normal = n.x * ( p.x - origin.x ) + n.y * ( p.y - origin.y );
			float dot_line = -n.y * ( p.x - origin.x ) + n.x * ( p.y - origin.y );
			vec2 offset = vec2( n.x * dot_normal, n.y * dot_normal );
			float offset_normal = mod( hypot( offset.x, offset.y ), step );
			float normal_dir = ( dot_normal < 0.0 ) ? 1.0 : -1.0;
			float normal_scale = ( ( offset_normal < threshold ) ? -offset_normal : step - offset_normal ) * normal_dir;
			float offset_line = mod( hypot( ( p.x - offset.x ) - origin.x, ( p.y - offset.y ) - origin.y ), step );
			float line_dir = ( dot_line < 0.0 ) ? 1.0 : -1.0;
			float line_scale = ( ( offset_line < threshold ) ? -offset_line : step - offset_line ) * line_dir;

		// get closest corner
			c.normal = n;
			c.p1.x = p.x - n.x * normal_scale + n.y * line_scale;
			c.p1.y = p.y - n.y * normal_scale - n.x * line_scale;

		// scatter
			if ( scatter != 0.0 ) {

				float off_mag = scatter * threshold * 0.5;
				float off_angle = rand( vec2( floor( c.p1.x ), floor( c.p1.y ) ) ) * PI2;
				c.p1.x += cos( off_angle ) * off_mag;
				c.p1.y += sin( off_angle ) * off_mag;

			}

		// find corners
			float normal_step = normal_dir * ( ( offset_normal < threshold ) ? step : -step );
			float line_step = line_dir * ( ( offset_line < threshold ) ? step : -step );
			c.p2.x = c.p1.x - n.x * normal_step;
			c.p2.y = c.p1.y - n.y * normal_step;
			c.p3.x = c.p1.x + n.y * line_step;
			c.p3.y = c.p1.y - n.x * line_step;
			c.p4.x = c.p1.x - n.x * normal_step + n.y * line_step;
			c.p4.y = c.p1.y - n.y * normal_step - n.x * line_step;

			return c;

		}

		
		vec4 toCMYK( vec3 c ) {
			float k = 1.0 - max( max( c.r, c.g ), c.b );
			float d = max( 1.0 - k, 1e-4 );
			return vec4( ( 1.0 - c.r - k ) / d, ( 1.0 - c.g - k ) / d, ( 1.0 - c.b - k ) / d, k );
		}
		vec2 viewUV( vec2 uv ) { return ( uv - 0.5 ) / zoom + 0.5 + panOff; }
		float inkAt( vec2 point, int ch ) {
			vec4 tex = texture2D( tDiffuse, viewUV( vec2( point.x / width, point.y / height ) ) );
			float base = rand( vec2( floor( point.x ), floor( point.y ) ) ) * PI2;
			float step = PI2 / float( samples );
			float dist = radius * 0.66;
			for ( int i = 0; i < samples; ++i ) {
				float r = base + step * float( i );
				vec2 coord = point + vec2( cos( r ) * dist, sin( r ) * dist );
				tex += texture2D( tDiffuse, viewUV( vec2( coord.x / width, coord.y / height ) ) );
			}
			tex /= float( samples ) + 1.0;
			vec4 k = toCMYK( tex.rgb );
			return ch == 0 ? k.x : ch == 1 ? k.y : ch == 2 ? k.z : k.w;
		}
		float coverage( vec2 p, int ch, float angle, float aa ) {
			Cell c = getReferenceCell( p, vec2( 0.0 ), angle, radius );
			float d1 = distanceToDotRadius( inkAt( c.p1, ch ), c.p1, c.normal, p, angle, radius );
			float d2 = distanceToDotRadius( inkAt( c.p2, ch ), c.p2, c.normal, p, angle, radius );
			float d3 = distanceToDotRadius( inkAt( c.p3, ch ), c.p3, c.normal, p, angle, radius );
			float d4 = distanceToDotRadius( inkAt( c.p4, ch ), c.p4, c.normal, p, angle, radius );
			float res = ( d1 > 0.0 ? clamp( d1 / aa, 0.0, 1.0 ) : 0.0 ) + ( d2 > 0.0 ? clamp( d2 / aa, 0.0, 1.0 ) : 0.0 )
				+ ( d3 > 0.0 ? clamp( d3 / aa, 0.0, 1.0 ) : 0.0 ) + ( d4 > 0.0 ? clamp( d4 / aa, 0.0, 1.0 ) : 0.0 );
			return clamp( res, 0.0, 1.0 );
		}
		void main() {
			vec2 p = vec2( vUV.x * width, vUV.y * height );
			if ( vUV.x < split ) { gl_FragColor = vec4( texture2D( tDiffuse, viewUV( vUV ) ).rgb, 1.0 ); return; }
			float aa = ( radius < 2.5 ) ? radius * 0.5 : 1.25;
			vec3 paper = vec3( 1.0 );
			vec3 col = paper;
			// process inks printed as overlapping (subtractive) layers on white paper
			if ( plates.x > 0.5 ) col *= mix( vec3( 1.0 ), vec3( 0.0, 0.68, 0.94 ), coverage( p, 0, rotC, aa ) );
			if ( plates.y > 0.5 ) col *= mix( vec3( 1.0 ), vec3( 0.93, 0.0, 0.55 ), coverage( p, 1, rotM, aa ) );
			if ( plates.z > 0.5 ) col *= mix( vec3( 1.0 ), vec3( 1.0, 0.95, 0.0 ), coverage( p, 2, rotY, aa ) );
			if ( plates.w > 0.5 ) col *= mix( vec3( 1.0 ), vec3( 0.12, 0.12, 0.14 ), coverage( p, 3, rotK, aa ) );
			if ( split > 0.0 && abs( vUV.x - split ) * width < 1.0 ) col = vec3( 1.0, 0.82, 0.0 );
			gl_FragColor = vec4( col, 1.0 );
		}
`
};
