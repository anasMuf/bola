# Arena latihan 1v1 (tahap 1-5, tombol bertahan, kondisi attack/defend/bola lepas)

```bash
pnpm install
git init            # sekali saja, agar husky aktif
pnpm prepare
pnpm dev
```

- `packages/engine`: logika permainan, TypeScript murni. Angka rasa main di `src/config/tuning.ts`.
- `apps/web`: renderer canvas, input, dan HUD (TanStack Router, Jotai, Tailwind).
