# Yiwen Ding — Personal Portfolio

Personal portfolio and resume site for Yiwen Ding, a Penn Master of Applied Science in Computer Science candidate and software engineer.

🔗 **Live Site**: [https://www.dingonewen.dev](https://www.dingonewen.dev)

---

## Stack

| Layer | Tech |
|---|---|
| Generator | Jekyll + GitHub Pages |
| Theme base | [modern-resume-theme](https://github.com/sproogen/modern-resume-theme) (heavily customized) |
| Styling | SCSS — Atom One Dark, Consolas monospace |
| Content | `_config.yml` — YAML with Liquid + Markdown (kramdown GFM) |
| Interactivity | Vanilla JS |

---

## Customizations

### Visual Theme
- **Atom One Dark** color scheme — `#282c34` background, green/purple/blue/yellow/red accents
- Consolas monospace typography throughout
- Colors integrated into base SCSS partials (`_sass/`), with narrowly scoped overrides for legacy theme selectors

### Animations & Effects
- `nameReveal` — name fade-in with letter-spacing collapse
- `fadeInUp` — staggered paragraph reveal in About section
- **Scroll-triggered reveal** — IntersectionObserver adds `.is-visible` as cards enter viewport
- **Cursor spotlight** — `--mouse-x`/`--mouse-y` CSS custom properties drive radial-gradient overlay on cards
- Card lift on hover: `translateY(-4px)` + box-shadow
- Social icon hover: green circle → blue ring outline transition
- **Resume chooser** — accessible, animated SDE / TPM PDF download menu beneath the profile photo; supports pointer, keyboard, outside-click, and `Esc` dismissal
- **Live-photo loop** — muted, inline MP4 loop in “More About Me,” with a responsive layout and the same visual treatment as the accompanying photo

### Layout
- **Three-column layout** (`layout: three-col`) — image (38%) | quote/body (35%) | title/details (27%)
- **Three-column right** (`layout: three-col-right`) — details left, image center, body right; poster zoom hover
- Entry thumbnail images with `object-fit: contain`, hover scale, `loading="lazy"`
- `border: weak` dashed separators between entries

### Header
- Status badge with pulsing green dot
- Hover-to-reveal contact info (anti-scraping)
- Console easter egg (Atom One Dark themed)

### Resume downloads
- SDE and TPM PDFs are configured through `resume_sde_url` and `resume_tpm_url` in `_config.yml`
- Store the PDFs in `assets/resume/` using the configured filenames

---

## Content

### Education
- **Penn MAS-CS** — University of Pennsylvania (Aug 2025 – May 2027), GPA 3.9
- **BS Food Science** — Cornell University, Magna Cum Laude (2018–2022), GPA 3.9
- **BEng Food Science & Engineering** — China Agricultural University, Dual Degree (2018–2022)

### Experience
- **Cronwell** — Software Engineering Intern (Jun 2026 – Present)
- **FIFA World Cup 2026** — Accreditation & Fan Operations Support (May – Jul 2026)
- **Amerigo Scientific** — Project Manager (Jun 2023 – May 2025)
- **Cornell O'Brien Lab** — Clinical Research Coordinator (Dec 2022 – Jun 2023)
- **Eurofins Lancaster Laboratories** — Associate Scientist (Aug – Dec 2022)

### Projects
- **Vellum** — LLM-powered autonomous email agent with integration testing sandbox
- **MOSH Synapse** — Omnichannel analytics with CoxPH churn model + DCF LTV simulator
- **Dingle** — Hybrid BM25 + vector search engine with RAG (C++ server from scratch)
- **Branch Barber** — Chrome extension: AI chat history as interactive thinking tree
- **Ding's NeuroAtlas** — Interactive 3D brain anatomy from MRI data
- **Oystraz** — Gamified health tracking with virtual character
- **Genetic Data Explorer** — Genetic variant annotation with ACMG visualizations
- **Clinical Research** — USDA-funded DHA bioavailability study (O'Brien Lab)
- **Microbiota Research** — Bumblebee gut microbiota (*Insect Science* + *PNAS*)

---

## Local Development

Use Docker Desktop with WSL integration enabled (or Docker Engine and the Compose plugin on Linux). Ruby and Bundler run inside the container; they are not required on the host. From the repository directory, start the site:

```bash
docker compose -f .docker-compose.yml up -d
docker compose -f .docker-compose.yml logs -f
```

Open <http://localhost:4000> after the logs report that the server is running. The first start downloads the Ruby image and installs the gems, which can take several minutes. Stop following logs with `Ctrl+C`; the server keeps running. To stop the server:

```bash
docker compose -f .docker-compose.yml down
```

The project directory is mounted into the container. Jekyll watches for changes using polling, including when the repository is on the Windows filesystem under `/mnt/c` in WSL; refresh the browser after a rebuild. Polling on `/mnt/c` can be slower than working from the WSL Linux filesystem. Jekyll reads `_config.yml` only at startup: after editing it, restart the service with `docker compose -f .docker-compose.yml restart`, then check the logs again.

The existing `Gemfile` uses the `github-pages` gem. The container uses Ruby 3.3.4, matching the Ruby version listed by GitHub Pages, and stores installed gems and the local dependency lockfile in a named Docker volume rather than changing the repository. Since the Gemfile is not version-pinned, the locally resolved gem version can differ from GitHub's deployed version. Site output is generated inside the container. Run `docker compose -f .docker-compose.yml down -v` only if you also want to remove the gem cache; the next start will download the gems again.

---

## File Structure

```
_config.yml              # All content and site config
Gemfile                  # Local GitHub Pages / Jekyll dependency
.docker-compose.yml      # Containerized local development
assets/
  main.scss              # Custom styles: animations, layouts, refinements
  js/index.js            # Scroll reveal, cursor spotlight, console easter egg
  resume/                # Downloadable SDE and TPM resume PDFs
  more-about-me-live.mp4 # Muted looping video used in “More About Me”
_sass/                   # Base theme partials (dark-adapted)
  base.scss              # Bootstrap grid, Font Awesome, reset
  type.scss              # Typography, colors
  modern-resume-theme.scss  # Layout grid, cards, profile, quote, footer
  button.scss            # Social icon buttons
  icons.scss             # Social icon list
_includes/
  section-list.html      # Renders all list sections (left, right, three-col, three-col-right)
  header.html            # Status badge, contact hover-reveal, config-driven social icons
  about.html             # Profile image + about content
  a.html                 # Anchor helper for project links
_layouts/
  default.html           # Base page layout
index.md                 # Homepage (layout: default)
```

---

## Cleanup

Removed unused files inherited from the original template fork, including:
- `_test/` — CI test fixtures for upstream theme
- `lib/`, `*.gemspec` — Ruby gem metadata
- `app.json`, `Procfile`, `.dockerignore`, `docker-compose.yml` — Heroku/Docker
- Legacy v1 and dark-mode compatibility paths (site is always dark)
- `.github/ISSUE_TEMPLATE/` — upstream issue templates
- Duplicate `assets/favicon.ico`

---

## Credits

- Original theme: [modern-resume-theme](https://github.com/sproogen/modern-resume-theme) by [@sproogen](https://github.com/sproogen) — MIT License
- Color scheme: Atom One Dark
- Icons: [Font Awesome](https://fontawesome.com/) 6.7.2

---

*Last updated: November 2026*
