# Working on Hearth UI

## The contract

`src/api/types.ts` mirrors the records in `hearth-services/src/Hearth.Domain` one for one, and
lists the hub methods and REST commands. Change both repos together; never change one side alone.

A new command needs three things here: a case in `Command` and `applyCommand`
(`src/state/reducers.ts`), its REST call in `requestFor` (`src/state/commands.ts`), and a test in
`tests/reducers.test.ts`. The demo house (`src/state/mock.ts`) must keep working for it.

## The panel

- Everything is drawn on a fixed 1920x1080 stage. Touch targets are at least 64px; no text under 18px.
- Animate only `transform` and `opacity`. The Raspberry Pi drops frames on anything else.
- Colours come from the tokens in `src/design/tokens.css`. Both themes (Dusk, Loam) must look right.
- Which cards Home shows, and when, is decided only in `src/screens/home/layout.ts`. Every layout
  must fill the 5x3 board exactly; `tests/layout.test.ts` checks this.
- No real addresses, names or account details in demo data or tests.

## Checks

```powershell
npm run lint
npm test
npm run build
```

To look at a change: `npm run dev`, then http://localhost:5177/?mock&time=07:42 (morning board)
and `?mock&time=19:42` (evening board).
