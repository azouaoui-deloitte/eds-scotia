# Pre-migration rules — reuse-first (Scotia MX)

> **À exécuter AVANT toute migration de page** (`.mx` et autres marchés Scotia). Cette étape
> accélère chaque migration : on décide quoi réutiliser *avant* d'écrire du code, au lieu de
> recoder/corriger après coup. Règle d'or : **réutiliser d'abord, créer en dernier recours.**

---

## Règle de complétude (NE JAMAIS surclaimer)

**Ne jamais déclarer une migration « parfaite / complète / pixel-perfect »** tant que la
**comparaison complète prod↔local, section par section et viewport par viewport, n'est pas
terminée à la toute fin**, avec preuve (captures alignées + mesures DOM). La self-validation d'un
agent sur ses propres captures a des angles morts : le QA final doit être **adversarial** (supposer
qu'il y a des deltas et prouver le contraire), et énumérer les deltas restants honnêtement. Si une
seule section n'a pas été re-comparée après le dernier fix, le statut est « en cours », pas
« complet ».

## QA / routage de modèle

Le QA de migration suit le prompt **Architecte/Dev/QA EDS** avec routage dynamique des modèles —
voir [`eds-migration-qa-prompt.md`](eds-migration-qa-prompt.md). En résumé : **Opus 5.5** pour
l'architecture (Phase 1) et le QA visuel/performance (Phase 4) ; **Sonnet 5.5** pour le
développement (Phase 2) et le QA de masse/données (Phase 3). Afficher
`[MODÈLE ACTIF : <modèle> | RAISON : <…>]` à chaque changement de phase.

## Étape 0 — Comparaison item-par-item sur tous les viewports (obligatoire)

Pour chaque nouvelle page à migrer, produire un **reuse map** *avant* de coder. Ne pas scraper en
headless pour cette étape : ouvrir **Chrome réel (headed)** sur la prod et comparer l'inventaire des
blocks MX existants, section par section, aux **3 viewports**.

### Viewports de référence (= prod)

| Viewport | Largeur | Particularité prod | Outil |
|----------|---------|--------------------|-------|
| Desktop | **1440** | grille pleine (2–3 col) | `playwright-cli resize 1440 900` |
| Tablet | **820** | `zoom: 0.75` sur `html` (plage 600–1023) | `resize 820 900` |
| Mobile | **375** | 1 colonne, header compact (INGRESA + hamburger) | `resize 375 812` |

Procédure (via le skill `playwright` / `playwright-cli`, cf. `docs/aem-ue-local.md`) :

```bash
export PWCLI="$HOME/.codex/skills/playwright/scripts/playwright_cli.sh"
"$PWCLI" open "<prod-url>" --browser chrome --headed
# fermer le bandeau cookies (bouton « Aceptar ») avant toute mesure/capture
"$PWCLI" resize 1440 900 && "$PWCLI" screenshot --filename /tmp/scotia-qa/<slug>/desktop.png
"$PWCLI" resize 820 900  && "$PWCLI" screenshot --filename /tmp/scotia-qa/<slug>/tablet.png
"$PWCLI" resize 375 812  && "$PWCLI" screenshot --filename /tmp/scotia-qa/<slug>/mobile.png
```

### Pour CHAQUE section / composant de la page, classer en 3 colonnes

1. **Réutiliser tel quel** — un block/variant MX existant couvre le besoin ; seul le **contenu/les
   assets** changent. (ex. header/footer XF, titres + filet rouge, listes à coches, `accordion`,
   zoom tablet.)
2. **Réutiliser avec petite extension** — même block, + une option UE / un skin CSS additif scopé
   `body.mx` ou `mx-*`. **Pas** un nouveau block. (ex. skin `product-card`, bandeau média en tête de
   carte, passage grille → 1 col mobile.)
3. **Custom / nouveau** — aucun pattern existant ne couvre l'item. Distinguer :
   - *nouveau vs homepage mais déjà codé en L1* (ex. `mx-ribbon`, `mx-tdc-picker`,
     `mx-rewards-calculator`) → réutiliser le variant L1 ;
   - *vraiment nouveau* → spécifier un nouveau variant (dernier recours).

Noter aussi, par item, **ce qui change entre viewports** (nb de colonnes, ribbon horizontal →
grille 2×2 → stack, carousel sous un breakpoint, hauteur ×2 en mobile) et si le block existant gère
déjà ces breakpoints.

### Livrable de l'étape 0

Un tableau par page écrit **avant** le code (format ci-dessous), p.ex. dans
`import-work/tools/mx/<slug>-reuse.md` ou en tête du block map :

| # | Section prod | Desktop | Tablet | Mobile | Décision | Block / variant | Action |
|---|--------------|---------|--------|--------|----------|-----------------|--------|
| 1 | Hero | … | … | … | Réutiliser | `cards mx-hero` | contenu+assets |
| 2 | Catalogue cartes | 3 col | 2–3 col | 1 col | Extension | `cards` + skin `product-card` | grille + CTA flèche |
| … | | | | | | | |

**Règle de sortie :** ne commencer à coder qu'une fois ce tableau rempli pour les 3 viewports. Si
le reuse rate est < ~80 %, revalider les décisions « nouveau » (souvent un variant existant suffit).

---

## Inventaire des blocks MX réutilisables (checklist rapide)

Comparer chaque item prod à cette liste **en premier** :

| Block / variant | Usage | Source |
|-----------------|-------|--------|
| `cards mx-hero` | Hero (rotator ou titre simple) | homepage |
| `cards mx-tiles` / `mx-mosaic` / `mx-wide` | Grilles produits / tuiles | homepage + L1 |
| `cards mx-feature` | Carte produit (bullets + CTA flèche) | L1 |
| `cards mx-keys` / `mx-keys-text` | Points-clés à icônes | homepage + L1 |
| `cards mx-boxes` | Boîtes colorées (tons) / Centro de Ayuda | homepage |
| `cards mx-media` | Bannières média / cross-sell | homepage + L1 |
| `cards mx-notice` | Bande légale / avis / T&C | homepage + L1 |
| `cards mx-icons mx-slider` | Slider d'icônes | homepage |
| `cards mx-marquee` | Carousel d'illustrations (défilement) | L1 |
| `columns mx-qr` | CTA QR ScotiaMóvil | homepage |
| `columns mx-brand` | Split marque (Singular, vidéo) | homepage |
| `tabs mx` | Onglets de contenu | homepage + L1 |
| `accordion` (+ `jsonLdBlocks`) | FAQ / « ya no se comercializan » | homepage + L1 |
| `cards mx-ribbon` | Nav ribbon + ancres hash | L1 (créditos) |
| `cards mx-tdc-picker` | Grille de tuiles TDC colorées | L1 (tarjetas) |
| `cards mx-rewards-calculator` | Calculatrice ScotiaPesos (taux authorés) | L1 (tarjetas) |
| Section styles `mx-l1*`, `styles/mx.css` / `mx-spacing.css` | Spacing, grilles, zoom tablet | global |
| Header / Footer **XF AEM** design `mx` | En-tête / pied (jamais EDS-only) | global |

---

## Rappels des règles de migration (inchangées)

- **Réutiliser avant de recoder** ; variantes `mx-*` additives, le Canada ne change jamais de rendu.
- Activation MX : section style `mx` → `styles/mx.css`, `body.mx`, `lang="es-MX"`.
- Header/footer = composants AEM en **Experience Fragments**, reliés par la ligne
  `/content/scotia/mx/**` de `/content/scotia/metadata`, template `page-template-mx`.
- **Validation = diff visuel réel (SSIM + % pixels), pas seulement les hauteurs de landmarks.**
  Pixel-perfect ±3px section-relative + états interactifs (hover, onglets actifs, accordéons,
  carousels, calculatrice).
- UE sur `https://127.0.0.1:8000` (pas `localhost`). AEM : Sling POST / packages **scoped** (filtres
  `/content/scotia/mx/...` + `/content/dam/scotia/mx`), **jamais** de package REPLACE.
- Authoring : **gras** = bouton primaire, *italique* = secondaire ; *italique* dans un titre = 2ᵉ
  ligne en Scotia Serif. Contenu par défaut quand possible, blocks sinon.
- Metadata via page properties + sheet MX : canonicals **sans `.aspx`**, JSON-LD en multifield
  `jsonLdBlocks`, pas d'IDs hardcodés (intégrations GTM/App Insights/LinkedIn via Cloud Manager).
- Assets : originaux dans `~/Desktop/scotia-mx-assets/` (+ `manifest.json`) puis DAM
  `/content/dam/scotia/mx` ; jamais de `cdn.aglty.io` en dur.

---

*Voir `mx-home-block-map.md` (homepage) et `../../import-work/tools/mx/L1-REUSE-PLAN.md` (L1) pour
des reuse maps complets déjà remplis comme référence.*
