// Imports the generated Elementor documents into WordPress. Runs through the Novamira execute-php ability
// (so: no named functions, no classes, no variable function calls). Data files live in
// wp-content/novamira-sandbox/beactive-data/ and are written there by novamira/write-file.
// Edit $ONLY to limit a run to some documents, or set it to null for everything.

$ONLY = array('home', 'header', 'footer');
$DRY = false;

$report = array('only' => $ONLY, 'dry' => $DRY, 'errors' => array(), 'documents' => array(), 'menu' => null, 'conditions' => null, 'kit' => null);
if (!class_exists('Elementor\Plugin')) { $report['errors'][] = 'Elementor is not loaded'; return $report; }
$dir = WP_CONTENT_DIR . '/novamira-sandbox/beactive-data/';
if (!file_exists($dir . 'manifest.json')) { $report['errors'][] = 'manifest.json is missing in ' . $dir; return $report; }
$manifest = json_decode(file_get_contents($dir . 'manifest.json'), true);
if (!is_array($manifest)) { $report['errors'][] = 'manifest.json is not valid JSON'; return $report; }

$manager = \Elementor\Plugin::$instance->documents;
$ids = array();
$existing = get_posts(array('post_type' => array('page', 'elementor_library'), 'post_status' => 'any', 'numberposts' => -1, 'meta_key' => '_beactive_key'));
foreach ($existing as $p) { $ids[get_post_meta($p->ID, '_beactive_key', true)] = $p->ID; }

// 1. Load documents, create missing posts so that page IDs exist for links and conditions.
$data = array();
foreach ($manifest['docs'] as $d) {
  if ($ONLY !== null && !in_array($d['key'], $ONLY, true)) { continue; }
  $doc = json_decode(file_get_contents($dir . $d['file']), true);
  if (!is_array($doc) || empty($doc['elements'])) { $report['errors'][] = 'invalid document file ' . $d['file']; continue; }
  $data[$d['key']] = $doc;
  if (isset($ids[$d['key']])) { continue; }
  if ($DRY) { continue; }
  $post = $doc['post'];
  $type = $post['post_type'] === 'page' ? 'wp-page' : $post['template_type'];
  $created = $manager->create($type, array('post_type' => $post['post_type'], 'post_status' => $post['post_status'], 'post_title' => $post['post_title'], 'post_name' => $post['post_name']), array('_beactive_key' => $d['key']));
  if (is_wp_error($created)) { $report['errors'][] = 'cannot create ' . $d['key'] . ': ' . $created->get_error_message(); continue; }
  $ids[$d['key']] = $created->get_main_id();
}

// 2. WordPress menu for the header (links point at the drafts until launch). Created before saving so the header renders.
if (!$DRY && !empty($manifest['menu']) && isset($data['header'])) {
  $menu = $manifest['menu'];
  $term = term_exists($menu['slug'], 'nav_menu');
  $menu_id = $term ? (int) $term['term_id'] : wp_create_nav_menu($menu['name']);
  $old = wp_get_nav_menu_items($menu_id);
  if ($old) { foreach ($old as $it) { wp_delete_post($it->ID, true); } }
  $position = 0;
  foreach ($menu['items'] as $it) {
    $url = isset($ids[$it['key']]) ? get_preview_post_link($ids[$it['key']]) : '#';
    $position++;
    $parent = wp_update_nav_menu_item($menu_id, 0, array('menu-item-title' => $it['title'], 'menu-item-url' => $url, 'menu-item-type' => 'custom', 'menu-item-status' => 'publish', 'menu-item-position' => $position));
    if (!empty($it['children'])) {
      foreach ($it['children'] as $child) {
        $position++;
        $childUrl = (isset($ids[$child['key']]) ? get_preview_post_link($ids[$child['key']]) : '#') . (isset($child['hash']) ? $child['hash'] : '');
        wp_update_nav_menu_item($menu_id, 0, array('menu-item-title' => $child['title'], 'menu-item-url' => $childUrl, 'menu-item-type' => 'custom', 'menu-item-status' => 'publish', 'menu-item-position' => $position, 'menu-item-parent-id' => (int) $parent));
      }
    }
  }
  $items = wp_get_nav_menu_items($menu_id);
  $report['menu'] = array('id' => $menu_id, 'slug' => $menu['slug'], 'items' => $items ? count($items) : 0);
}

// 3. Global colors and typography (new entries only; existing defaults are left alone).
if (!$DRY && !empty($manifest['kit'])) {
  $kit = $manager->get(get_option('elementor_active_kit'), false);
  if ($kit) {
    $stored = get_post_meta($kit->get_main_id(), '_elementor_page_settings', true);
    $stored = is_array($stored) ? $stored : array();
    $changed = false;
    foreach (array('custom_colors', 'custom_typography') as $k) {
      $incoming = isset($manifest['kit'][$k]) ? $manifest['kit'][$k] : array();
      $current = isset($stored[$k]) && is_array($stored[$k]) ? $stored[$k] : array();
      $ours = array();
      foreach ($incoming as $c) { $ours[$c['_id']] = $c; }
      $merged = array();
      foreach ($current as $c) {
        $id = isset($c['_id']) ? $c['_id'] : '';
        if ($id !== '' && isset($ours[$id])) { if ($ours[$id] !== $c) { $changed = true; } $merged[] = $ours[$id]; unset($ours[$id]); } else { $merged[] = $c; }
      }
      if ($ours) { $changed = true; }
      foreach ($ours as $c) { $merged[] = $c; }
      $stored[$k] = $merged;
    }
    if (!$changed) { $report['kit'] = array('saved' => 'unchanged', 'custom_colors' => count($stored['custom_colors']), 'custom_typography' => count($stored['custom_typography'])); }
    else {
      $saved = $kit->save(array('settings' => $stored));
      $after = get_post_meta($kit->get_main_id(), '_elementor_page_settings', true);
      $report['kit'] = array('saved' => $saved, 'custom_colors' => isset($after['custom_colors']) ? count($after['custom_colors']) : null, 'custom_typography' => isset($after['custom_typography']) ? count($after['custom_typography']) : null);
    }
  }
}

// 4. Fill media URLs and page links, then save each document through the Elementor API.
foreach ($data as $key => $doc) {
  if (!isset($ids[$key])) { continue; }
  $post_id = $ids[$key];
  $json = wp_json_encode($doc);
  $json = preg_replace('/"url":"","id":"(\d+)"/', '"url":"__BA_MEDIA_$1__","id":"$1"', $json);
  $found = array();
  preg_match_all('/__BA_MEDIA_(\d+)__/', $json, $found);
  foreach (array_unique($found[1]) as $mediaId) { $json = str_replace('__BA_MEDIA_' . $mediaId . '__', (string) wp_get_attachment_url((int) $mediaId), $json); }
  foreach ($ids as $k => $pageId) { $json = str_replace('{preview:' . $k . '}', get_preview_post_link($pageId), $json); }
  $json = preg_replace('/\{preview:[a-z]+\}/', '#', $json);
  $doc = json_decode($json, true);
  if (!is_array($doc)) { $report['errors'][] = 'document could not be re-decoded for ' . $key; continue; }
  $report['documents'][$key] = array('id' => $post_id, 'status_before' => get_post_status($post_id));
  if ($DRY) { continue; }
  $document = $manager->get($post_id, false);
  if (!$document) { $report['errors'][] = 'no Elementor document for ' . $key . ' (#' . $post_id . ')'; continue; }
  if (isset($doc['post']['post_title'])) { wp_update_post(array('ID' => $post_id, 'post_title' => $doc['post']['post_title'])); }
  $ok = $document->save(array('elements' => $doc['elements'], 'settings' => $doc['settings']));
  if (!$ok) { $report['errors'][] = 'save failed for ' . $key . ' (#' . $post_id . ')'; continue; }

  // Verification: count what was stored against what was sent, and render the document.
  $expected = 0;
  $stack2 = $doc['elements'];
  $unknown = array();
  $types = \Elementor\Plugin::$instance->widgets_manager->get_widget_types();
  while ($stack2) { $n = array_pop($stack2); $expected++; if (!empty($n['widgetType']) && !isset($types[$n['widgetType']])) { $unknown[] = $n['widgetType']; } foreach ($n['elements'] as $c) { $stack2[] = $c; } }
  $savedData = json_decode(get_post_meta($post_id, '_elementor_data', true), true);
  $count = 0;
  $stack3 = is_array($savedData) ? $savedData : array();
  while ($stack3) { $n = array_pop($stack3); $count++; if (!empty($n['elements'])) { foreach ($n['elements'] as $c) { $stack3[] = $c; } } }
  $html = \Elementor\Plugin::$instance->frontend->get_builder_content($post_id, false);
  $css = \Elementor\Core\Files\CSS\Post::create($post_id);
  $css->update();
  $report['documents'][$key] = array(
    'id' => $post_id, 'status' => get_post_status($post_id), 'type' => get_post_type($post_id),
    'sent' => $expected, 'stored' => $count, 'unknown_widgets' => $unknown,
    'html_length' => strlen($html), 'widgets_rendered' => substr_count($html, 'elementor-widget elementor-widget-'),
    'empty_widgets' => substr_count($html, 'elementor-widget-empty'), 'css_length' => strlen((string) $css->get_stylesheet()),
    'css_file' => $css->get_path(), 'css_file_exists' => file_exists($css->get_path()),
    'preview' => get_preview_post_link($post_id), 'edit' => get_edit_post_link($post_id, ''),
  );
}

// 5. Show the new header and footer only on the new pages (more specific than the site-wide templates).
if (!$DRY && isset($ids['header']) && isset($ids['footer']) && in_array('header', array_keys($data), true)) {
  $conditions = array();
  foreach ($manifest['pages'] as $k) { if (isset($ids[$k])) { $conditions[] = array('include', 'singular', 'page', $ids[$k]); } }
  $cm = \ElementorPro\Modules\ThemeBuilder\Module::instance()->get_conditions_manager();
  $report['conditions'] = array('header' => $cm->save_conditions($ids['header'], $conditions), 'footer' => $cm->save_conditions($ids['footer'], $conditions), 'count' => count($conditions));
}

return $report;
