# push_contempt

🇮🇹 *[Versione italiana](README.it.md).*

WordPress/WooCommerce plugin with a tabbed admin page to manage stock, bulk
prices, sales reports, catalog health, SEO and product upload. The
"mechanical" operations (everything except extracting/writing texts with AI)
work by themselves, calling the plugin's native REST API — no external server,
no AI cost on the shop side. The two operations that really need an AI
assistant (reading local product folders, writing SEO texts) go through the
companion MCP server `push_contempt_mcp` (separate repo): the user connects
their own AI assistant (Claude Code, Cursor, Windsurf or another MCP client)
with their own subscription, and the plugin neither pays for nor manages any AI
on the server side.

## Requirements

- WordPress 6.4+, PHP 8.0+
- WooCommerce active
- [Yoast SEO](https://wordpress.org/plugins/wordpress-seo/) active, if you want
  the SEO fields read/written by the "SEO" tab (SEO title, meta description,
  focus keyword) to have a real effect in the SERP — without Yoast the plugin
  works anyway, only those fields stay unused

## Installation

### Option A — from wp-admin, no terminal (recommended for a site already in production)

From this repo's **Releases** page download the zip of the latest version
(`push_contempt-X.Y.Z.zip`, attached automatically to every release — already built,
ready to use). Then wp-admin → Plugins → Add New → Upload Plugin → choose the
zip → Install → Activate.

**It does not work with the "Code → Download ZIP" button** of the repo's main
page: that downloads the source code, which does not contain `build/` (the
compiled JS, ignored by git) — the plugin would activate but its admin page
would stay empty. You need the zip from the Releases page.

### Option B — from source (for development, or if there are no releases yet)

```sh
cd wp-content/plugins
git clone https://github.com/ness1-contempt/push_contempt.git
cd push_contempt
npm install
npm run build   # generates build/, required: without it there is no admin UI
```

Then activate "Push Contempt" from wp-admin → Plugins. A new "Push Contempt"
menu item appears (it requires the `manage_woocommerce` capability, so it is
visible to Admin and Shop Manager).

`composer install` **is not needed** to use the plugin: the dependencies in
`composer.json` are all for development (phpcs, phpunit, wp-phpunit), needed
only to work on the code (see Commands).

### Updates

The plugin does not update itself: to move to a new version, download the zip
from the Releases page and upload it from wp-admin as for the installation
(Plugins → Add New → Upload Plugin; WordPress offers to replace the installed
version). An automatic check of GitHub releases was tried and removed: on some
hosting (for example Altervista) the server can only contact a list of allowed
sites, and GitHub is not on it.

## Language

The interface's source language is English; Italian is in `languages/` (`.po`,
`.mo` for PHP and a JSON for the React app) and WordPress uses it on Italian
sites. Other languages are added with a `push-contempt-<locale>.po` file in the
same folder. After changing translatable strings, regenerate everything with
`bin/i18n.sh` (it updates `.pot` and `.po`, then compiles `.mo` and JSON): new
strings arrive in the `.po` untranslated, to be completed. The competitor
scorecard criteria arrive already written by the MCP server (`PUSH_CONTEMPT_LANG`
there).

## First connection with the AI assistant

From the **Settings** tab a native WordPress Application Password is generated
with one click (it does not expire by itself). Copy the three values shown
(`WP_SITE_URL`/`WP_APP_USER`/`WP_APP_PASSWORD`) into the `.env` of
`push_contempt_mcp` on the computer where your AI assistant runs — from then on
the "Upload products" and "SEO" tabs show whether the connection is active and
prepare the ready message to paste into the chat.

## The Content tab: descriptions, ALT and links

Three sections on the products' texts, all read from the plugin's REST API without AI; whatever requires writing text
is done with the customer's AI assistant (`push_contempt_mcp`), and each section prepares the message to give it.

- **Descriptions**: length of the description and short description, and the **base** (the state before the first
  intervention) and **previous** (the one just replaced) versions, with "Back to the base", "Back to the previous" and
  "Use the current one as base", also on several products at once. Same scheme as the SEO versions.
- **Images (ALT)**: for each product how many images have a missing ALT or one without the focus keyword (two Yoast
  checks), and manual editing of the ALT text.
- **Links**: how many internal and outgoing links each product's description has, and which have no outgoing link.

In the SEO, Content and Catalog health tables the **Type and price** column shows the type (simple, variable,
grouped, external) and the price; for variable and grouped products it is the minimum–maximum range, never a single
number.

## The Blog tab: articles written by the AI assistant, always as drafts

The plugin writes nothing with AI: it offers the customer's assistant (`push_contempt_mcp`) the material and a place
to leave the articles, which are **always born as drafts** (a person reviews and publishes them from wp-admin). It
does not depend on the shop's sector: everything starts from the brief.

- **Blog brief**: topic, audience, tone, language, length, how many articles at a time, product categories to
  feature, free notes and the **Optimize for AEO and GEO** option (on by default): saved in the plugin, the assistant
  reads it by itself and the message to paste into the chat stays short. With the option on the MCP server hands it
  the writing rules for answer engines and generative AIs (the rules live in the server, they do not depend on user
  files).
- **Ready message** to copy into the assistant's chat, with the rules that must not be skipped (plan approved before
  writing, no invented data, at least one source, no generated images, never publish).
- **Draft articles**: title (with a link to the editor), words, internal and external links and linked products.

A title already used by another article blocks the creation (no duplicates if the same series is run again), and
only drafts are edited from here: a published article is changed from wp-admin.

## The SEO tab: versions and comparison with competitors

The tab has two parts, both with a collapsible guide on the page itself.

### The three versions of the SEO fields

When the AI assistant writes a product's SEO title, meta description and focus
keyword, the plugin keeps three versions, so nothing is lost:

- **Base**: the starting point, i.e. how the product was before the first
  intervention (normally what was in Yoast). It does not change while you work.
  Only the user can redefine it, with «Use the current one as the new base»: from
  then on the base is no longer the Yoast original and that state can no longer
  be recovered (the confirmation says so, and the base badge changes from blue
  «Original» to orange «Set by you»).
- **Previous**: the version you come from, i.e. the one there was before the
  last write or the last restore. It is taken from Yoast's live values, so it
  also includes corrections made by hand.
- **Current**: the one in use now in Yoast. It is not copied: it is read live.
  The origin shown is whoever wrote last (e.g. «competitor x.com»), or «manual
  edit» if someone changed it by hand since then.

From the «Versions» column → «Show versions» you see the three versions side by
side. «Back to the base» and «Back to the previous» put those texts back in
Yoast; the version left becomes the "previous", so you can always go back. For
several products tick «Select» and use the bar above the table; every action
asks for confirmation. The versions concern only the three SEO fields (not the
description) and a product has them only after the plugin has written its SEO
fields at least once.

### Competitors and comparison

The «Competitors and comparison» section shows the sites the user had their AI
assistant analyze, with a score from 0 to 9 per area (titles, meta
descriptions, headings, structured data, content, technical aspects).

1. **Ask for the analysis** to the assistant, e.g. "Analyze the site https://…
   and tell me how its SEO is". It runs on the user's computer (not on the
   WordPress site) and takes from a few tens of seconds to a couple of minutes.
2. **The result appears in the table.** Clicking a site you see the evidence
   behind each score and the limits that lowered an area.
3. **Have your own site analyzed too**: it appears first as «Your site» and the
   others show the difference area by area, (+2) = two points better than you,
   (−1) = one point worse.
4. **The user decides** whether and for which areas to use a competitor as
   inspiration, from the «Rewrite with inspiration from a competitor» panel: tick
   the products in the first column of the table, choose the analyzed site, the
   areas (SEO titles and/or meta description: the two that correspond to the
   fields written by the assistant) and, if you want, the maximum accepted
   similarity level (from 0, none, to 9, copy). The panel writes nothing: it
   prepares a message to paste to the assistant, which writes original texts,
   checks them with `controlla_somiglianza` before applying them (if the level
   was not set the user chooses it after seeing the results) and applies them
   with the competitor as origin. Changes are undone from the versions.

The score measures only the structure (not ranking, authority, speed or quality
of the texts) and is only a reference: a mediocre site can be a good model for a
single area. Only the scores and the evidence reach the plugin, never the texts
of the analyzed pages.

## Commands

| What | Command |
|---|---|
| Install the JS dependencies | `npm install` |
| Build the React admin | `npm run build` |
| React admin in watch mode | `npm run start` |
| JS lint | `npm run lint:js` |
| Install the PHP development dependencies | `docker exec -w <plugin-path-in-container> <container> composer install` |
| PHP lint (WPCS) | `bin/dev.sh phpcs` |
| Automatic PHP lint fix | `bin/dev.sh phpcbf` |
| PHP tests (pure logic) | `bin/dev.sh phpunit` |
| PHP integration tests (REST controllers) | see below |
| JS tests | `npm run test:unit` |
| Regenerate the translations | `bin/i18n.sh` |
| End-to-end tests of the SEO and Content tabs (Playwright) | see `e2e/README.md` |

`bin/dev.sh` runs the PHP commands inside a Docker container that has PHP
installed (designed for the `ols-docker-env` development environment): if your
host has PHP natively, use `composer`/`vendor/bin/phpcs`/`vendor/bin/phpunit`
directly instead of going through the script.

### Integration tests

The REST controllers are tested on real WordPress and WooCommerce (`tests/Integration/`,
`phpunit-integration.xml.dist`): internal requests with `rest_do_request()`, permissions,
validation, product meta and options, on a test database. You need WordPress and
WooCommerce downloaded in a separate folder and an empty database **whose name contains
"test"** (the configuration refuses the others, because it is emptied at every run):

```bash
bin/install-wp-tests.sh /tmp/wp-core          # WordPress and WooCommerce at the versions tested in CI
export WP_TESTS_WP_DIR=/tmp/wp-core WP_TESTS_DB_HOST=127.0.0.1 \
       WP_TESTS_DB_NAME=wordpress_test WP_TESTS_DB_USER=<user> WP_TESTS_DB_PASSWORD=<password>
vendor/bin/phpunit -c phpunit-integration.xml.dist
```

In the `ols-docker-env` environment it runs in the `litespeed` container (`bin/dev.sh php vendor/bin/phpunit -c
phpunit-integration.xml.dist` with the variables passed by `docker exec -e`), with `WP_TESTS_DB_HOST=mysql`. Never use
the development site's WordPress folder as `WP_TESTS_WP_DIR`: its `object-cache.php` points to the real Redis. In CI
it is the `integration` job; the WordPress and WooCommerce versions are pinned in the workflow.

## Structure

- `push-contempt.php` — bootstrap: plugin header, translations, registration of the REST routes, registration of the admin page
- `includes/Rest/` — one controller per REST endpoint (see below), always with a `permission_callback` on `manage_woocommerce` and native WooCommerce/WordPress APIs, never direct SQL except where explicitly justified
- `includes/CatalogHealth.php` / `includes/PricingCalculator.php` — pure calculation logic, without WordPress dependencies, tested with PHPUnit
- `includes/Admin/MenuPage.php` — menu registration and loading of the React app (with its translations)
- `src/components/` — React app (`@wordpress/scripts`), one tab per area
- `languages/` — translations: `push-contempt.pot` (all the strings) and the Italian `.po`/`.mo`/JSON, generated by `bin/i18n.sh`
- `tests/` — PHPUnit on the pure-logic classes; `tests/Integration/` — the REST controllers on real WordPress and WooCommerce; `e2e/` — the SEO and Content tabs in a browser (Playwright) on a throwaway site in Italian

## REST endpoints (namespace `push-contempt/v1`)

Route names and parameters are Italian, like the MCP server's tools. Messages follow the site's language.

| Route | Method | What it does |
|---|---|---|
| `/scorte` | GET | products out of stock or below the stock threshold, including the variations of variable products (`variante`, `variante_id`) |
| `/vendite` | GET | sales report by product in a period |
| `/ordini` | GET | list of orders by status (native WooCommerce) and time window, without personal data |
| `/ordini/<id>` | GET | detail of an order, with customer data |
| `/salute-catalogo` | GET | published but incomplete products |
| `/catalogo/riepilogo` | GET | read-only: products per status, number and total size of the images (for the MCP server's local catalog export) |
| `/catalogo/esporta` | GET | read-only: all products (drafts and private included, trash excluded) in pages with a cursor (`dopo_id`, `quanti` up to 100, `max_px`, `solo_id`): categories with path (main one first), descriptions, prices, stock, Yoast SEO, attributes, variations and images with URL and ALT |
| `/prezzi/calcola` | GET | preview of the price update for a category |
| `/prezzi/applica` | POST | applies the approved price update |
| `/seo/stato` | GET | SEO overview of the whole catalog |
| `/seo/prodotto` | GET/POST | reading/writing a product's Yoast fields (keeps base and previous); when reading also type and price (for variable products the `prezzo_min`/`prezzo_max` range) |
| `/concorrenti` | GET/POST/DELETE | SEO analyses of competitor sites sent by the MCP server (scores per area), shown in the SEO tab |
| `/seo/varianti` | GET/POST | SEO of a variable product's variations: attributes, variations (price, SKU, image, description) and problems; in writing description/SKU (`solo_anteprima` does not save; refuses variations not belonging to the product and SKUs in use) |
| `/seo/schema-varianti` | GET/POST | switch of the `ProductGroup` structured data of variable products (`attivo`) |
| `/seo/ripristina` | POST | `ids` + `versione` (`base` or `precedente`): puts that version of the Yoast fields back; the version left becomes the previous |
| `/seo/base` | POST | `ids`: uses the current values as the new base (no longer the Yoast original) |
| `/descrizione/prodotto` | GET/POST | reading/writing description and short description (HTML filtered with `wp_kses_post`); keeps base and previous |
| `/descrizione/stato` | GET | overview of the descriptions: lengths, type and price, keyword, saved versions |
| `/descrizione/base` | POST | `ids`: uses the current descriptions as the new base |
| `/descrizione/ripristina` | POST | `ids` + `versione` (`base` or `precedente`): puts that version of the descriptions back; the version left becomes the previous |
| `/alt/stato` | GET | all the products with their images and how many have a missing ALT or one without the keyword |
| `/alt/prodotto` | GET/POST | ALT text of the featured image, the gallery and (in variable products) the variations; in writing it refuses attachments that do not belong to the product |
| `/prodotti` | GET | catalog list with title search: sku, stock, type and price (variable and grouped with the `prezzo_min`/`prezzo_max` range) |
| `/blog/brief` | GET/POST | the shop's guidelines for the blog (topic, audience, tone, language, length, articles at a time, product categories, notes); POST changes only the fields sent |
| `/blog/contesto` | GET | shop, brief, categories, best-selling products (with address and image) and existing articles: the material to write consistent articles |
| `/blog/articoli` | GET/POST | GET: list by `stato` (`draft`, `publish`, `any`) and `ricerca`. POST: creates an article **as a draft** (title, HTML content, category, tags, image, ALT, Yoast SEO, linked products); 409 if the title already exists (unless `consenti_duplicato`) |
| `/blog/articoli/<id>` | GET/POST | GET: the whole article. POST: changes only the fields sent, **only if it is a draft** (409 otherwise) |
| `/link/prodotto` | GET | links of the description split into internal, external and other, with `ha_link_in_uscita` |
| `/link/prodotti` | GET | summary of the links of all products (`stato`, `solo_senza_link_in_uscita`): totals per product and how many without outgoing links |
| `/prodotti` | POST | creates a product as a draft (title, description, price, category, images, SEO); with `tipo=variable` and `attributi` it creates a variable product (one variation per combination, single price, no stock); `solo_anteprima` writes nothing; with `percorso_categoria` (list of names from the root) the missing categories are created one inside the other and the product goes in the last one; 409 if a category name already exists somewhere else |
| `/categorie/verifica` | POST | `percorsi`: for each category path what would be done (exists / to create / conflict) and the names that appear in different places; read-only |
| `/prodotti/pubblica` | POST | publishes drafts, in two steps: `solo_anteprima` (default) lists `da_pubblicare`, `non_pubblicabili` and a `codice_conferma`; the real publication requires it and refuses it (409) if the products or their SEO fields changed after the preview |
| `/categorie` | GET/POST | GET: product category tree (id, path, level, products, address). POST: creates a category on its own (`nome`, `madre`, `solo_anteprima` by default); refuses a name already present in any branch (409), a non-existent parent and more than 5 levels |
| `/categorie/sposta` | POST | changes a category's parent, in two steps as above (`id`, `nuova_madre`, `solo_anteprima`, `codice_conferma`); refuses the default category, cycles and more than 5 levels |
| `/prodotti/bozze` | GET | products created and not yet published (with type and number of variations) |
| `/cache/svuota` | POST | empties the object cache and then, if LiteSpeed Cache is installed, the page cache: called by the MCP server after every write visible on the site |
| `/credenziali` | GET/POST | status/generation of the Application Password for `push_contempt_mcp` |

All of them require authentication (wp-admin session for the browser's calls,
Application Password for `push_contempt_mcp`'s calls) and the
`manage_woocommerce` capability.

## Notes

- The React admin uses `wp-scripts` so there is no custom build step (webpack
  is configured by `@wordpress/scripts`).
- The "Upload products" and "SEO" tabs (AI writing part) never run anything by
  themselves: they prepare a ready message to paste into your own AI assistant,
  which then calls `push_contempt_mcp`. The browser cannot read files from the
  customer's filesystem nor run a language model, so this step cannot be
  automated from here.
- Products created via `/prodotti` are always born as drafts, never published
  automatically: they stay in the "Draft products" list of the "Upload
  products" tab until they are reviewed and published by hand from wp-admin.
