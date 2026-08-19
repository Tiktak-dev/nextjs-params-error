# Reproduction — route export validation rejects string literal union params

Minimal reproduction for Next.js **16.3.1**, created with `create-next-app` defaults and
four small files added.

## Run

```bash
bun install   # or npm install
bun run build
```

Compilation succeeds. Type checking then fails with **two** errors.

## What this shows

### 1. Layouts reject a narrowed param type

`app/[locale]/layout.tsx` declares `params: Promise<{ locale: Locale }>`, where
`Locale = "fr" | "nl" | "en"`. The exhaustive set is declared by `generateStaticParams`
in the same file, and `dynamicParams = false` guarantees nothing else reaches the route.

```
Type 'LayoutProps<"/[locale]">' is not assignable to
type '{ children: ReactNode; params: Promise<{ locale: "fr" | "nl" | "en"; }>; }'.
  Type 'Promise<{ locale: string; }>' is not assignable to
  type 'Promise<{ locale: "fr" | "nl" | "en"; }>'.
```

`ParamMap` types every dynamic segment as `string`, derived from the folder name alone.
The return type of `generateStaticParams` is never taken into account.

### 2. Pages do **not** fail — and that is a second defect

`app/[locale]/page.tsx` declares the exact same narrowed `params` type and produces no
error. The generated contracts differ:

```ts
// .next/types/validator.ts
default: React.ComponentType<{ params: Promise<ParamMap[Route]> } & any>  // AppPageConfig
default: React.ComponentType<LayoutProps<Route>>                          // LayoutConfig
```

The page contract intersects with `any`, which absorbs any mismatch. Page `params` are
therefore never validated at all, while layouts are validated strictly.

This explains the asymmetry reported in #82820 ("for layouts and routes, but not for the
pages"), which was closed and locked without a cause being identified.

### 3. Child `generateStaticParams` receives the wrong param type

`app/[locale]/[slug]/page.tsx` follows the documented signature for a child
`generateStaticParams` — it receives the **parent's** params:

```tsx
// documented in generate-static-params.md, "Multiple Dynamic Segments"
export async function generateStaticParams({
  params: { category },
}: {
  params: { category: string }   // parent param only, no `product`
})
```

The generated contract instead types it as the full `ParamMap[Route]`, including the
segment the function is meant to produce:

```ts
generateStaticParams?: (props: { params: { locale: string; slug: string } }) => ...
```

Documentation and generated types disagree.

## Requires `strict: true`

`strictFunctionTypes` (implied by `strict`) is what makes parameter types checked
contravariantly. With `strictFunctionTypes: false` the layout errors disappear, because
bivariance accepts the narrowing.

`"strict": true` is the `create-next-app` default and is set in this repo unchanged.
Reports of "cannot reproduce" are likely from projects with strict mode off, or from
testing a page rather than a layout.

## Environment

```
next: 16.3.1
react / react-dom: 19.2.8
typescript: 5.9.3
```

Related: #82820 (closed, locked), discussion #83450.
