# private.flights-dashboard

Internal dashboard frontend for `dashboard.private.flights`.

## Local use

1. Run `npm install`.
2. Run `npm run build` to generate `assets/js/runtime-config.js`.
3. Run `npm run preview`.
4. Open `http://localhost:4173/login.html`.

## Amplify

- Build command: `npm run build`
- Output directory: `.`
- Environment variables:
  - `DASHBOARD_API_URL=https://api.private.flights`
  - `DASHBOARD_API_PREFIX=/dashboard`
  - `DASHBOARD_APP_URL=https://dashboard.private.flights`

Enable Amplify access control/basic auth and attach the custom domain `dashboard.private.flights`.
