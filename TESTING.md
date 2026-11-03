# Testing Strategy

## Scope and tools

| Tier | Tool | Status |
|---|---|---|
| Unit | Vitest (MIT) + `@testing-library/react` for hooks | **Set up, 4 areas covered** |
| Component | Vitest + `@testing-library/react` + `@testing-library/jest-dom` | **Set up, no tests yet** |
| E2E | Playwright (Apache-2.0) | **Set up, one smoke test** |
| CI | — | **Not wired up yet** (deliberate — see below) |

Vitest was chosen over Jest for unit/component tests: native ESM, minimal
config, and it reuses Vite's own CSS/`@/*`-path handling instead of needing
a separate `moduleNameMapper`/CSS-mock setup. Both are MIT-licensed — there's
no unit-test runner that's Apache-2.0, and MIT carries the same zero
licensing cost. Playwright (Apache-2.0) covers e2e.

## Running tests

```bash
npm test              # unit + component, once
npm run test:watch    # unit + component, watch mode
npm run test:e2e      # e2e — see e2e/README.md for the one-time auth setup
```

## What's covered right now

Four areas were picked as the first targets because each one matches a real
bug class this app has already hit:

1. **Mappers** (`utilities/Jv/mappers.test.ts`) — `mapCustomerTransferResponse`,
   `mapBadDebtResponse`, `mapManualTdsResponse`, `mapWriteOffResponse`,
   `mapWriteBackResponse`. This is the exact "assumed shape ≠ real API
   shape" bug class (a field renamed between endpoints, a nested object
   where a flat id was expected) — each test is anchored to a payload shape
   confirmed against this app's actual responses.
2. **Validators** (`hooks/Jv/UseJVValidation.test.ts`) — every JV type's
   required-field checks, including the transaction-date-cannot-be-in-the-
   future rule (pinned with `vi.useFakeTimers`/`vi.setSystemTime`, with
   explicit before/on/after-today cases).
3. **Async hooks with races** (`hooks/UseJournalVoucherList.test.ts`) — a
   direct regression test for the stale-response race fixed earlier: an
   older, slower request's response arriving after a newer one must not
   overwrite it. Uses manually-resolved deferred promises to control
   resolution order deterministically.
4. **Policy pipeline** (`tests/policy/policyConfig.test.ts`) — a lint-like
   check over `lib/Default.config.json` itself: no key duplicated across
   buckets, every key matches the naming convention's suffix list, and
   `public/app-config/defaultPolicies.json` is actually in sync (catches
   "forgot to run `node generatePolicyConfig.js`"). This only reads that
   JSON file and the generated output — it never imports or exercises any
   submodule code (see the lib/ exclusion below).

Also incidentally covered as test setup for #3: `hooks/Jv/UseJVLogTabs.test.ts`
— localStorage restore-after-mount, and the debounced fallback-to-first-
visible-tab behavior (including that a self-correcting policy blip cancels
the pending fallback instead of firing it).

## What's deliberately NOT covered yet

- **No component-render tests yet.** The tooling (`jsdom`, RTL,
  `jest-dom` matchers) is wired up and ready — `vitest.config.ts` already
  sets `environment: "jsdom"` — but the first pass targeted pure logic for
  speed/signal. Good next candidates: `WriteJvDocumentsTable`/
  `UnsettledDocumentsTable` (policy-gated column visibility actually
  rendering correctly, not just the hook returning the right array),
  footer buttons' `disable` wiring.
- **Only one e2e test.** It proves the Playwright + captured-session setup
  actually works end to end against a real logged-in session — see
  `e2e/README.md` for the one-time auth capture step this needs (the login
  gate is a real SSO redirect, not a scriptable form, so e2e tests reuse a
  manually-captured `storageState` rather than logging in per run). Real
  flows (create → submit → approve, tab persistence across refresh, lock
  acquisition) are the natural next additions, each needs a bit of
  test-data planning (which depot/role the captured session has) first.
- **No CI wiring.** Deliberate for now — get the suite established and
  trusted locally first. Wiring a GitHub Actions workflow for `npm test` is
  a small, separate follow-up whenever that's wanted; e2e in CI is a bigger
  one (needs a way to refresh/store the captured session as a secret, or a
  genuinely scriptable test-mode login).

## Out of scope: lib/

`lib/Common` and `lib/Elements` are shared submodules — **no test in this
suite imports from or exercises code inside either one**, and no test file
is ever added inside them. `vitest.config.ts` excludes both directories
from test discovery as a backstop. This project's tests only cover
project-owned code; a submodule has (or should have) its own test suite in
its own repo. `lib/Default.config.json` is the one exception that's fine to
read in a test — it's project-owned data living under `lib/`, not submodule
code (see `tests/policy/policyConfig.test.ts`, which only parses JSON and
never imports anything executable from `lib/Common`/`lib/Elements`).

## Conventions for new tests

- Colocate unit/component tests next to the source file:
  `Foo.ts` → `Foo.test.ts` (matches this project's existing `UseX.ts` /
  `Use<X>.test.ts` naming — the `unicorn/filename-case` lint warning on
  these is expected and already present on the source files themselves).
- Tests that exercise something project-owned but with no single source
  file to colocate with (the policy *config*, not any one function) live
  under `tests/<area>/`.
- `lib/Elements` / `lib/Common` (submodules) are out of scope entirely —
  see "Out of scope: lib/" above. Don't add a test file inside either one,
  and don't write a project-side test that imports a submodule function
  just to pin down its behavior.
- Mock `gatewayFetch` (`@/lib/Common/constants-generation/ui/urlContext`)
  and `useConstants` (`@/lib/Common/constants-generation/ui/utils`) at the
  module level with `vi.mock` for any hook test that would otherwise need
  real network/session context — see `UseJournalVoucherList.test.ts` and
  `UseJVValidation.test.ts` for the pattern.
- When testing a hook via `renderHook`, never pass a fresh object/array
  literal as a prop inline in the render callback — if the hook's own
  effect causes a re-render (e.g. by calling `setState`), that literal is a
  new reference every render, which can retrigger a `useCallback`/`useEffect`
  whose deps include it, in an unbounded loop unrelated to whatever the
  test means to exercise. Hoist shared fixture objects to a constant instead
  (see `STABLE_ADV_FILTER`/`STABLE_ORGANIZATION`/`STABLE_ROLE` in
  `UseJournalVoucherList.test.ts`).
