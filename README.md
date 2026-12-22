# Sylvode Documentation

Official documentation for the [Sylvode](https://github.com/sylvode) ecosystem.

**Live site:** [docs.sylvode.org](https://docs.sylvode.org) · **Community:** [community.sylvode.org](https://community.sylvode.org)

## Products

| Product | Path | Status |
|---------|------|--------|
| Sylvode | `/sylvode/` | Available (10 languages) |
| PRX | `/prx/` | Available (10 languages) |
| WAF | `/waf/` | Available (10 languages) |
| SD | `/sd/` | Available (10 languages) |
| Tensvode | `/tensvode/` | Available (10 languages) |
| Dist | `/dist/` | Available (10 languages) |
| Memory | `/memory/` | Available (10 languages) |
| Email | `/email/` | Available (10 languages) |

## Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production (the script raises the Node.js heap limit to 8 GB;
# the build peaks at about 7 GB of resident memory)
npm run build

# Preview production build
npm run preview
```

## Structure

```
site/
  en/prx/          # English PRX docs
  zh/prx/          # Chinese PRX docs
  .vitepress/
    config.ts      # VitePress config
    theme/         # Custom theme
    locales/       # i18n sidebar/nav configs
```

## Contributing

1. Fork and clone this repo
2. Create a feature branch
3. Write/edit markdown files in `site/{lang}/{product}/`
4. Run `npm run dev` to preview
5. Submit a PR

## License

Apache-2.0
