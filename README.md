# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.


## Shoply Ecosystem
- **Customer App (React Native / Expo):** [uchekingsley/shoply](https://github.com/uchekingsley/shoply)
- **Rider App (React Native / Expo, Feature-Based):** [uchekingsley/shoply-rider](https://github.com/uchekingsley/shoply-rider)
- **Backend API (Flask / PostgreSQL):** [uchekingsley/shoply-api](https://github.com/uchekingsley/shoply-api) — Live: `https://shoply-api-7wre.onrender.com`
- **Admin Dashboard (React / Vite):** [uchekingsley/shoply-admin](https://github.com/uchekingsley/shoply-admin) — Live: `https://uchekingsley.github.io/shoply-admin/`

## Documentation
See [`docs/README.md`](./docs/README.md) for the full developer documentation:
- [Ecosystem & Connection Guide](./docs/ECOSYSTEM.md)
- [Admin Console Guide](./docs/ADMIN_GUIDE.md)
- [Setup & Operations Runbook](./docs/SETUP_AND_RUNBOOK.md)

