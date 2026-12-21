# Pipeline em lote (GitHub Actions)

Coloque cada vídeo gerado pelo Claude em `projects/<nome-do-projeto>/` contendo `index.html` (e, opcionalmente, `song.wav`/`song.mp3` e `package.json`).

## Como rodar
1. Envie os arquivos para um repositório público no GitHub (sem chaves de API).
2. Abra a aba **Actions** -> **Batch Video Render** -> **Run workflow**.
3. Opcionalmente informe `projects` (ex.: `corinthians-origem,derbi-analise`), `fps`, `width` e `height`.
4. Baixe os `.mp4` em **Artifacts** ao final de cada job.

## Dica para animações determinísticas
Se a cena expuser `window.__seek = (t) => { ... }`, o `scripts/render-project.mjs` captura quadro a quadro com exatidão. Caso contrário, adapte o loop para o seu player/motor.
