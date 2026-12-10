<?php
if (!defined('ABSPATH')) { exit; }
/**
 * BeActive: load the site's original CSS, JS and fonts on every front-end page
 * (also inside the Elementor editor preview), and remove Hello Elementor's
 * own styles so they do not override the original design.
 *
 * Pages built with the new Elementor design (post meta `_beactive_key`) are skipped:
 * they use Elementor's own container layout and the Hello Elementor theme styles.
 */

$beactive_is_new_design = function () {
	static $cache = array();
	$id = get_queried_object_id();
	if ( ! isset( $cache[ $id ] ) ) {
		$cache[ $id ] = ( $id && (string) get_post_meta( $id, '_beactive_key', true ) !== '' );
	}
	return $cache[ $id ];
};

add_action( 'wp_enqueue_scripts', function () use ( $beactive_is_new_design ) {
	if ( $beactive_is_new_design() ) { return; }
	$dir = WP_CONTENT_DIR . '/uploads/beactive/';
	$url = content_url( '/uploads/beactive/' );
	$css_ver = file_exists( $dir . 'style.css' ) ? (string) filemtime( $dir . 'style.css' ) : '1';
	$js_ver  = file_exists( $dir . 'main.js' ) ? (string) filemtime( $dir . 'main.js' ) : '1';

	wp_enqueue_style( 'beactive-fonts', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@600;700;800&display=swap', array(), null );
	wp_enqueue_style( 'beactive-style', $url . 'style.css', array(), $css_ver );
	$bridge_ver = file_exists( $dir . 'bridge.css' ) ? (string) filemtime( $dir . 'bridge.css' ) : '1';
	wp_enqueue_style( 'beactive-bridge', $url . 'bridge.css', array( 'beactive-style' ), $bridge_ver );
	wp_enqueue_script( 'beactive-main', $url . 'main.js', array(), $js_ver, true );
}, 20 );

add_filter( 'body_class', function ( $classes ) use ( $beactive_is_new_design ) {
	if ( $beactive_is_new_design() ) { return $classes; }
	$classes[] = 'ba-site';
	return $classes;
} );

// The new design pages are English; WordPress itself is installed in Indonesian.
add_filter( 'language_attributes', function ( $output ) use ( $beactive_is_new_design ) {
	if ( $beactive_is_new_design() ) { return 'lang="en"'; }
	return $output;
} );

// Elementor's frontend UI strings (lightbox, carousel announcements) and the theme's skip link are
// translated to Indonesian site-wide; the new design pages are English, so their source text wins.
$beactive_english_ui = array(
	'Share on Facebook', 'Share on X', 'Pin it', 'Download', 'Download image', 'Fullscreen', 'Zoom',
	'Share', 'Play Video', 'Previous', 'Next', 'Close', 'Previous slide', 'Next slide',
	'This is the first slide', 'This is the last slide', 'Go to slide',
);
add_filter( 'gettext_elementor', function ( $translation, $text ) use ( $beactive_is_new_design, $beactive_english_ui ) {
	if ( $beactive_is_new_design() && in_array( $text, $beactive_english_ui, true ) ) { return $text; }
	return $translation;
}, 10, 2 );
add_filter( 'gettext_hello-elementor', function ( $translation, $text ) use ( $beactive_is_new_design ) {
	if ( $beactive_is_new_design() && 'Skip to content' === $text ) { return $text; }
	return $translation;
}, 10, 2 );

// The Elementor header/footer template prints no <main>, so the skip link target (#content) and the
// main landmark are supplied around the printed content on the new design pages only.
add_action( 'elementor/page_templates/header-footer/before_content', function () use ( $beactive_is_new_design ) {
	if ( $beactive_is_new_design() ) { echo '<main id="content">'; }
} );
add_action( 'elementor/page_templates/header-footer/after_content', function () use ( $beactive_is_new_design ) {
	if ( $beactive_is_new_design() ) { echo '</main>'; }
} );

add_action( 'wp_enqueue_scripts', function () use ( $beactive_is_new_design ) {
	if ( $beactive_is_new_design() ) { return; }
	foreach ( array( 'hello-elementor', 'hello-elementor-theme-style', 'hello-elementor-header-footer' ) as $handle ) {
		wp_dequeue_style( $handle );
	}
}, 99 );

add_action( 'wp_head', function () use ( $beactive_is_new_design ) {
	if ( $beactive_is_new_design() ) { return; }
	echo "<meta name=\"theme-color\" content=\"#FF5722\">\n";
	echo "<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n";
	if ( ! has_site_icon() ) {
		echo "<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='32' y2='32' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0' stop-color='%23FF5722'/%3E%3Cstop offset='1' stop-color='%23E91E63'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath fill='url(%23g)' d='M18.5 1.5 6 18.5h7.5L11 30.5 25 13h-7.5l1-11.5z'/%3E%3C/svg%3E\">\n";
	}
}, 2 );
