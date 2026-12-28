# Website

The website uses Solid 2 start mode and file-based routing.

From this directory, run `bun run dev` to start the development server and
`bun run build` to build the site. The build prerenders the homepage and every
documentation and guide route into `dist/client`; deploy that directory to a
static host. Run `bun run preview` to preview the production build locally.

Documentation and guides live in `docs/` and `guides/`, grouped by product.
Each Markdown file requires `name` and `description` frontmatter. Its name is
converted into the page's URL slug during the build.
