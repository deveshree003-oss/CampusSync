# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## SyncScan OCR service

SyncScan sends timetable images to the CampusSync OCR service. Start the
backend from the sibling `ocr-service` directory, then run the frontend:

```powershell
.\.venv\Scripts\python.exe -m uvicorn ocr_service.api:app --host 127.0.0.1 --port 8001
npm run dev
```

The Vite development proxy targets `http://127.0.0.1:8001` by default. To use
another backend base URL, copy `.env.example` to `.env.local` and set
`VITE_OCR_API_BASE_URL`. In production builds this public URL is used by the
browser; deploy a same-origin API proxy or configure the backend to allow the
frontend origin. Gemini credentials remain on the backend and must never be
placed in a `VITE_` variable.

After confirming a timetable, SyncScan stores the reviewed grid and its
confirmed schedule in browser localStorage so it is available after a reload.
After a scan, the browser console reports preparation/cropping, request,
response parsing, timetable parsing, React commit, and total elapsed times.
The timing record includes only status and image size/dimension metadata, not
the image or extracted timetable contents.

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
