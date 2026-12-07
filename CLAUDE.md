# UI Constitution (web)

Every new page or dialog MUST look like the existing ones. Copy `pages/TeachersPage.tsx` as the reference; do not invent a new layout or style.

## Page skeleton (in this order)
1. Wrap in `<MainLayout>`.
2. Header row: `Box` with `mb: 3`, flex, space-between. Left: `Typography variant="h4" gutterBottom` title + `variant="body2" color="text.secondary"` one-line subtitle. Right: outlined **Refresh** button (`Refresh` icon, `mr: 2`) then contained primary **Add X** button (`Add` icon).
3. Search: one full-width `TextField size="small" variant="outlined"` with a "Search ... " placeholder, `mb: 2`.
4. `<ListSummary noun count filtered items />` (components/ListSummary.tsx) for totals. Never hand-roll a counts strip.
5. Data in `TableContainer component={Paper}` + MUI `Table`. Header cells and body cells MUST be the same count and order.
6. Row actions, right-aligned, `IconButton size="small"` with a `title`: view (`Visibility`), edit (`Edit`), delete (`Delete` warning/soft, `DeleteForever` error/hard). Destructive actions ask for confirmation.
7. Show a `CircularProgress` while loading; show an `Alert severity="error"` on load failure.

## Dialogs
`Dialog maxWidth="sm" fullWidth`; `DialogTitle`; fields are `TextField fullWidth margin="normal"`; actions are Cancel (text) + primary contained button. Disable the submit button while saving (no double submit). Required fields marked `required`/`*`.

## Rules
- Use the MUI theme only: no hard-coded colours, fonts or px sizes outside `sx` spacing. No other UI library.
- Currency via `formatCurrency`, dates via `formatDate`; never format inline.
- Year-scoped data (students, batches, fee-records, attendance, expenses) follows the selected academic year via the axios interceptor in `academicYear.ts`; default is the current year.
- Add the page to `Sidebar.tsx` and the router; reuse `services/*` + `types`.
- Chips: small, colour by status. Money in green only for amounts received.
- Mobile app parity: same field names, labels and ordering as the Android screen of the same feature.
- Before finishing: `npx tsc --noEmit`, and look at the page in a browser next to Teachers.
