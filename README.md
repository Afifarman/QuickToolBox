# QuickToolBox

<p align="center">
  <strong>One workspace. Everyday tools, made simple.</strong><br />
  A free-first collection of web utilities for students, creators, and everyday tasks.
</p>

<p align="center">
  <a href="https://quicktoolbox-bd.vercel.app"><strong>🌐 Live Website</strong></a>
  ·
  <a href="https://github.com/Afifarman/QuickToolBox/issues">Report an issue</a>
  ·
  <a href="https://github.com/Afifarman/QuickToolBox/pulls">Contribute</a>
</p>

<p align="center">
  <img alt="GitHub repository" src="https://img.shields.io/badge/GitHub-QuickToolBox-181717?logo=github" />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-App-black?logo=next.js" />
  <img alt="License" src="https://img.shields.io/badge/License-Apache--2.0-blue.svg" />
</p>

---

## ✨ About

**QuickToolBox** brings useful browser-based tools together in one place. The project is built with Next.js and is designed to make common tasks easier without requiring users to install desktop software.

- 🧮 **Calculators** — everyday, date, percentage, and student-focused calculations.
- 📄 **PDF & document utilities** — tools for common document workflows.
- 🖼️ **Image utilities** — browser-based image tasks and conversion tools.
- 🔄 **Converters** — useful text, file, and unit conversion workflows.
- 🤖 **AI experiences** — AI Assistant and experimental voice-assistant experiences, subject to provider and browser availability.
- 🎓 **Student tools** — tools and resources for learning and study workflows.

> Features evolve over time. Check the live website and the individual tool page for current availability. Experimental AI features may require a supported browser or an available AI provider.

## 🚀 Live Project

| Environment | URL |
| --- | --- |
| Production | [quicktoolbox-bd.vercel.app](https://quicktoolbox-bd.vercel.app) |
| Source code | [GitHub repository](https://github.com/Afifarman/QuickToolBox) |

The production website uses **quicktoolbox-bd.vercel.app** as its canonical public domain. Do not use the unregistered `quick-tool-box-vercel.app` domain.

## 🧰 Tech Stack

- **Framework:** Next.js
- **Language:** JavaScript
- **Styling:** CSS
- **Deployment:** Vercel
- **Authentication / data services:** Supabase (where configured)

## 💻 Run Locally

### Requirements

- Node.js **22.x** recommended
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Afifarman/QuickToolBox.git
cd QuickToolBox
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a local `.env.local` file when you need the related integrations:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Use the Supabase project URL and public client key from your own Supabase project. Never commit secrets, service-role keys, OAuth client secrets, or private API keys.

Optional AI provider credentials may be configured locally if you have access to a provider. Do not add paid credentials unless you intentionally choose to use a paid service.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Create a production build locally

```bash
npm run build
npm start
```

## ☁️ Deploy with Vercel

1. Import this GitHub repository into [Vercel](https://vercel.com/).
2. Select **Next.js** as the framework preset.
3. Use `npm run build` as the build command.
4. Configure the required environment variables for the features you enable.
5. Deploy a Preview first, verify it, and then promote a reviewed change to Production.

Recommended public environment configuration:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public Supabase client key |
| `NEXT_PUBLIC_SITE_URL` | Optional canonical site URL; production is `https://quicktoolbox-bd.vercel.app` |

Do not put private credentials in variables prefixed with `NEXT_PUBLIC_`.

## 🔐 Google Sign-In Configuration

If Google sign-in is enabled, configure the OAuth redirect URLs to match the active production domain and the Supabase project used by this application.

- **Production app callback:** `https://quicktoolbox-bd.vercel.app/auth/callback`
- **Production password reset:** `https://quicktoolbox-bd.vercel.app/reset-password`
- **Supabase Auth callback:** `https://cfwjmfaqtsuffemcltyd.supabase.co/auth/v1/callback`

Add the app callback and password-reset URLs to the Supabase project's **Authentication → URL Configuration → Redirect URLs**. In Google Cloud, use the Supabase Auth callback shown in the Supabase Google provider settings as the authorized redirect URI.

For Preview deployments, add only the exact Preview URL patterns you intend to support. Never copy credentials into this README or commit them to Git.

## 🧪 Quality & Testing

Before opening a pull request:

- Run `npm run build`.
- Run the repository's available test and lint scripts (check `package.json` for the current script names).
- Test affected pages at desktop and mobile widths.
- Verify keyboard navigation, form validation, and error states for changed tools.
- Confirm that environment-dependent features behave clearly when credentials are missing.

Do not describe a tool as working until its main user flow has been tested.

## 🤝 Contributing

Contributions, bug reports, and practical suggestions are welcome.

1. Open an issue describing the bug or proposed improvement.
2. Create a focused feature branch.
3. Make the smallest relevant change and test it.
4. Open a pull request with a clear summary and test evidence.

Please avoid committing secrets, generated build output, or unrelated changes.

## 🔒 Security

Please do not report security vulnerabilities in public issues. Review the repository's [Security Policy](https://github.com/Afifarman/QuickToolBox/security/policy) for the appropriate reporting process.

## 📄 License

This project is licensed under the **Apache License 2.0**. See [LICENSE](LICENSE) for details.

---

<p align="center">
  Built to make everyday digital tasks a little easier.
</p>
