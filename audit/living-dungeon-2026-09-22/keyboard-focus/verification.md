# Keyboard movement follows floor focus

Code dd97a69. Arrow/WASD movement is accepted only when the dungeon floor SVG itself has focus. Focus on figures, reading controls, tabs or the document body cannot spend a turn or replace a preview. Both board renderers identify their movement surface; Enter/Space figure inspection and L/Escape retain their existing handling. Help and accessible floor labels explain the focus requirement. No engine, scenario, save or AI changes.

Before fix: an isolated immediate-mode test failed at the Rook tab. ArrowUp produced an actual MOVE to (2,5), advancing the stored revision from21 to22. Evidence is preserved in before.log and before/.

After fix: eight desktop Chromium/small-iPhone WebKit checks passed. Four new cases cover immediate/preview modes through Rook, Traces, report disclosure, Enter-inspected figure, native select and document body; each preserves the stored journal. Explicitly focused floor movement then produces exactly one real act/turn in immediate mode, or a visible preview without journal mutation in preview mode. Existing keyboard/mouse/touch/reduced-motion tests and L-key autoplay-pause tests also pass. TypeScript, changed-file ESLint, diff checks pass. Desktop/mobile inspection screenshots reviewed. Help text subsequently clarified without changing behavior, and its lint/diff checks passed.

Two editing commands initially used a duplicated frontend path and failed before modifying target files; rerun in correct directory. No product behavior was inferred from those failed commands.

Production: Ready dpl_wAbTEiP2nbi3TFnijYqirFYW9g1K, https://delveworn-nss6qias8-crypto-mickle.vercel.app, delveworn.app alias verified. Read-only DOM shows the updated floor label and control hint. Original journey still Milo free, dark turn13, health40/40, energy14. No game actions taken.
