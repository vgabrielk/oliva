// MotionStudio Pro — Frontend (Untitled UI Design System)
// Tabs: Lottielab + Jitter.video

// ─── Estado Global ───────────────────────────────────────
let currentAnimation = null;
let currentLottieData = null;
let currentProjectMeta = null;
let activeTab = 'lottie';

// ─── Referências DOM ─────────────────────────────────────
// Tabs & Header
const tabBtns = document.querySelectorAll('.uui-tab');
const panelLottie = document.getElementById('panel-lottie');
const panelJitter = document.getElementById('panel-jitter');
const pageTitle = document.getElementById('pageTitle');
const pageDescription = document.getElementById('pageDescription');

// Preview (compartilhado)
const lottieContainer = document.getElementById('lottieContainer');
const jitterPreviewContainer = document.getElementById('jitterPreviewContainer');
const jitterPlaceholder = document.getElementById('jitterPlaceholder');
const jitterThumb = document.getElementById('jitterThumb');
const resultVideo = document.getElementById('resultVideo');
const resultActions = document.getElementById('resultActions');
const resultFileDetails = document.getElementById('resultFileDetails');
const btnOpenFolder = document.getElementById('btnOpenFolder');
const btnDownloadMp4 = document.getElementById('btnDownloadMp4');
const previewTag = document.getElementById('previewTag');
const previewTitle = document.getElementById('previewTitle');

// Lottie tab
const projectUrlInput = document.getElementById('projectUrl');
const btnInspect = document.getElementById('btnInspect');
const metaBox = document.getElementById('metaBox');
const metaProjectName = document.getElementById('metaProjectName');
const metaDimensions = document.getElementById('metaDimensions');
const metaDuration = document.getElementById('metaDuration');
const outputFolderInput = document.getElementById('outputFolder');
const btnBrowseLottie = document.getElementById('btnBrowseLottie');
const outputFilenameInput = document.getElementById('outputFilename');
const btnExtract = document.getElementById('btnExtract');
const progressBox = document.getElementById('progressBox');
const progressStepText = document.getElementById('progressStepText');
const progressPercentText = document.getElementById('progressPercentText');
const progressBarFill = document.getElementById('progressBarFill');

// Jitter tab
const jitterUrlInput = document.getElementById('jitterUrl');
const jitterFpsSelect = document.getElementById('jitterFps');
const jitterQualitySelect = document.getElementById('jitterQuality');
const jitterFolderInput = document.getElementById('jitterFolder');
const btnBrowseJitter = document.getElementById('btnBrowseJitter');
const jitterFilenameInput = document.getElementById('jitterFilename');
const btnJitterExtract = document.getElementById('btnJitterExtract');
const jitterProgressBox = document.getElementById('jitterProgressBox');
const jitterProgressStepText = document.getElementById('jitterProgressStepText');
const jitterProgressPercentText = document.getElementById('jitterProgressPercentText');
const jitterProgressBarFill = document.getElementById('jitterProgressBarFill');

let systemPaths = { exports: '', desktop: '', downloads: '' };

async function initPaths() {
  try {
    const r = await fetch('/api/paths');
    const data = await r.json();
    if (data.ok) {
      systemPaths = data;
      if (!outputFolderInput.value) outputFolderInput.value = data.exports;
      if (!jitterFolderInput.value) jitterFolderInput.value = data.exports;
    }
  } catch (e) {}
}

async function browseFolderFor(targetInput, btn) {
  const prevText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span>Abrindo...</span>';
  try {
    const r = await fetch('/api/browse-folder');
    const data = await r.json();
    if (data.ok && data.folder) {
      targetInput.value = data.folder;
    }
  } catch (e) {} finally {
    btn.disabled = false;
    btn.innerHTML = prevText;
  }
}

btnBrowseLottie.addEventListener('click', () => browseFolderFor(outputFolderInput, btnBrowseLottie));
btnBrowseJitter.addEventListener('click', () => browseFolderFor(jitterFolderInput, btnBrowseJitter));

document.querySelectorAll('.uui-chip-btn').forEach(chip => {
  chip.addEventListener('click', () => {
    const type = chip.dataset.folderType;
    const pathVal = systemPaths[type];
    if (!pathVal) return;
    if (activeTab === 'lottie') outputFolderInput.value = pathVal;
    else jitterFolderInput.value = pathVal;
  });
});

// ─── Sistema de Tabs ──────────────────────────────────────
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    if (tab === activeTab) return;
    activeTab = tab;

    // Atualizar estado visual dos botões da tab
    tabBtns.forEach(b => {
      const isActive = b.dataset.tab === tab;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    // Alternar painéis de configuração
    panelLottie.classList.toggle('hidden', tab !== 'lottie');
    panelJitter.classList.toggle('hidden', tab !== 'jitter');

    // Atualizar cabeçalho e monitor direito
    if (tab === 'lottie') {
      pageTitle.textContent = 'Extrator Lottielab';
      pageDescription.textContent = "Renderize projetos vetoriais do Lottielab em MP4 H.264 com precisão frame-a-frame e sem marca d'água.";
      lottieContainer.classList.remove('hidden');
      jitterPreviewContainer.classList.add('hidden');
      previewTitle.textContent = 'Monitor Vetorial Lottielab';
      previewTag.textContent = currentLottieData ? 'Prévia Interativa' : 'Aguardando Inspeção';
    } else {
      pageTitle.textContent = 'Extrator Jitter.video';
      pageDescription.textContent = 'Capture animações WebGL2 / CanvasKit diretamente de links públicos do Jitter em 60/120 FPS.';
      lottieContainer.classList.add('hidden');
      jitterPreviewContainer.classList.remove('hidden');
      previewTitle.textContent = 'Monitor WebGL2 Jitter.video';
      previewTag.textContent = 'Captura em Tempo Real';
    }

    // Esconder vídeo de resultado anterior ao trocar de aba
    resultVideo.classList.add('hidden');
    resultActions.classList.add('hidden');

    if (tab === 'jitter' && jitterUrlInput.value.trim()) {
      clearTimeout(jitterDebounceTimer);
      jitterDebounceTimer = setTimeout(triggerJitterAutoPreview, 300);
    }
  });
});

// ─── Lottie: Inspecionar Projeto ─────────────────────────
async function inspectProject() {
  const url = projectUrlInput.value.trim();
  if (!url) return;

  btnInspect.disabled = true;
  btnInspect.innerHTML = '<span>Consultando...</span>';

  try {
    const res = await fetch(`/api/inspect?url=${encodeURIComponent(url)}`);
    const data = await res.json();

    if (!data.ok) {
      alert('Falha ao analisar o projeto: ' + (data.error || 'Verifique se a URL está correta.'));
      return;
    }

    currentProjectMeta = data;
    currentLottieData = data.lottie;

    // Atualizar métricas
    metaBox.classList.remove('hidden');
    metaProjectName.textContent = data.projectName;
    metaDimensions.textContent = `${data.width} × ${data.height}`;
    metaDuration.textContent = `${data.duration.toFixed(2)}s (${data.totalFrames}f)`;

    // Sugerir nome de arquivo
    const safeName = data.projectName.toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-');
    outputFilenameInput.value = `${safeName}.mp4`;

    // Renderizar Lottie interativo na área de preview
    if (currentAnimation) {
      currentAnimation.destroy();
    }

    lottieContainer.innerHTML = '';
    resultVideo.classList.add('hidden');
    resultActions.classList.add('hidden');
    lottieContainer.classList.remove('hidden');
    previewTag.textContent = 'Prévia Interativa';
    previewTag.className = 'uui-badge uui-badge-brand';

    currentAnimation = lottie.loadAnimation({
      container: lottieContainer,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      animationData: currentLottieData
    });

  } catch (err) {
    alert('Erro de conexão ao analisar projeto: ' + err.message);
  } finally {
    btnInspect.disabled = false;
    btnInspect.innerHTML = `
      <svg class="uui-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
      <span>Analisar</span>
    `;
  }
}

// ─── Lottie: Iniciar Extração ─────────────────────────────
async function startExtraction() {
  if (!currentProjectMeta) {
    await inspectProject();
    if (!currentProjectMeta) return;
  }

  const fps = parseInt(document.getElementById('outputFps').value, 10);
  const crf = parseInt(document.getElementById('outputQuality').value, 10);
  const filename = outputFilenameInput.value.trim() || 'video.mp4';
  const removeWatermark = document.getElementById('removeWatermark').checked;

  btnExtract.disabled = true;
  btnExtract.innerHTML = '<span>Renderizando quadros...</span>';
  progressBox.classList.remove('hidden');
  resultActions.classList.add('hidden');
  progressBarFill.style.width = '0%';
  progressPercentText.textContent = '0%';
  progressStepText.textContent = 'Inicializando motor headless...';

  const params = new URLSearchParams({
    id: currentProjectMeta.id,
    artboardId: currentProjectMeta.artboardId,
    cdnHash: currentProjectMeta.cdnHash,
    fps: fps,
    crf: crf,
    folder: outputFolderInput.value.trim(),
    filename: filename,
    removeWatermark: removeWatermark
  });

  const eventSource = new EventSource(`/api/extract-stream?${params.toString()}`);

  eventSource.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);

      if (msg.type === 'progress') {
        progressBarFill.style.width = `${msg.percent}%`;
        progressPercentText.textContent = `${msg.percent}%`;
        progressStepText.textContent = msg.step;
      } else if (msg.type === 'complete') {
        eventSource.close();
        btnExtract.disabled = false;
        btnExtract.innerHTML = `
          <svg class="uui-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
          <span>Renderizar e Exportar MP4</span>
        `;
        progressBox.classList.add('hidden');

        // Exibir vídeo gerado
        lottieContainer.classList.add('hidden');
        resultVideo.classList.remove('hidden');
        resultVideo.src = `${msg.videoUrl}&nocache=${Date.now()}`;
        resultVideo.load();
        resultVideo.play().catch(() => {});
        previewTag.textContent = 'MP4 Salvo no Destino';
        previewTag.className = 'uui-badge uui-badge-brand';

        resultActions.classList.remove('hidden');
        resultFileDetails.textContent = `${msg.filename} • ${msg.sizeMb} MB • Salvo em: ${msg.localPath}`;
        btnDownloadMp4.href = msg.videoUrl;
        btnDownloadMp4.download = msg.filename;

        btnOpenFolder.onclick = () => {
          fetch(`/api/open-folder?file=${encodeURIComponent(msg.localPath)}`);
        };
      } else if (msg.type === 'error') {
        eventSource.close();
        btnExtract.disabled = false;
        btnExtract.innerHTML = `<span>Tentar Novamente</span>`;
        alert('Erro durante a extração: ' + msg.error);
      }
    } catch (e) {
      console.error('Erro ao processar mensagem SSE:', e);
    }
  };

  eventSource.onerror = (e) => {
    eventSource.close();
    btnExtract.disabled = false;
    btnExtract.innerHTML = `<span>Tentar Novamente</span>`;
    console.error('Conexão SSE encerrada com erro', e);
  };
}

// ─── Jitter: Auto-Preview ao colar URL ───────────────────
let jitterDebounceTimer = null;
let activeJitterPreviewES = null;

function triggerJitterAutoPreview() {
  const url = jitterUrlInput.value.trim();
  if (!url || !url.includes('jitter.video')) return;

  if (activeJitterPreviewES) {
    activeJitterPreviewES.close();
    activeJitterPreviewES = null;
  }

  jitterProgressBox.classList.remove('hidden');
  jitterProgressBarFill.style.width = '15%';
  jitterProgressPercentText.textContent = '15%';
  jitterProgressStepText.textContent = 'Gerando prévia real do Scene no monitor...';
  previewTag.textContent = 'Renderizando Prévia...';

  const params = new URLSearchParams({ url, preview: 'true' });
  const es = new EventSource(`/api/extract-jitter?${params.toString()}`);
  activeJitterPreviewES = es;

  es.onmessage = (ev) => {
    try {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'progress') {
        jitterProgressBarFill.style.width = `${msg.percent}%`;
        jitterProgressPercentText.textContent = `${msg.percent}%`;
        jitterProgressStepText.textContent = `Prévia: ${msg.step}`;
      } else if (msg.type === 'complete') {
        es.close();
        activeJitterPreviewES = null;
        jitterProgressBox.classList.add('hidden');
        jitterPreviewContainer.classList.add('hidden');
        resultVideo.classList.remove('hidden');
        resultVideo.src = `${msg.videoUrl}&nocache=${Date.now()}`;
        resultVideo.load();
        resultVideo.play().catch(() => {});
        previewTag.textContent = `Prévia Real: ${msg.title || 'Scene'} (${msg.width}×${msg.height})`;
        previewTag.className = 'uui-badge uui-badge-brand';
        if (msg.title) {
          const safe = msg.title.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '');
          if (safe) jitterFilenameInput.value = `${safe}.mp4`;
        }
      } else if (msg.type === 'error') {
        es.close();
        activeJitterPreviewES = null;
        jitterProgressBox.classList.add('hidden');
      }
    } catch (e) {}
  };
  es.onerror = () => {
    es.close();
    activeJitterPreviewES = null;
    jitterProgressBox.classList.add('hidden');
  };
}

jitterUrlInput.addEventListener('input', () => {
  const url = jitterUrlInput.value.trim();
  if (!url) return;
  clearTimeout(jitterDebounceTimer);
  jitterDebounceTimer = setTimeout(triggerJitterAutoPreview, 750);
});

let lottieDebounceTimer = null;
projectUrlInput.addEventListener('input', () => {
  const url = projectUrlInput.value.trim();
  if (!url) return;
  clearTimeout(lottieDebounceTimer);
  lottieDebounceTimer = setTimeout(inspectProject, 650);
});

// ─── Jitter: Extrair Vídeo ────────────────────────────────
async function startJitterExtraction() {
  const url = jitterUrlInput.value.trim();
  if (!url) {
    alert('Cole a URL do Jitter.video antes de continuar.');
    return;
  }

  if (!url.includes('jitter.video')) {
    alert('URL inválida. Use um link de arquivo do Jitter.video:\nhttps://jitter.video/file/?id=...');
    return;
  }

  if (activeJitterPreviewES) {
    activeJitterPreviewES.close();
    activeJitterPreviewES = null;
  }

  const fps = parseInt(jitterFpsSelect.value, 10);
  const crf = parseInt(jitterQualitySelect.value, 10);
  const filename = jitterFilenameInput.value.trim() || 'jitter-export.mp4';

  btnJitterExtract.disabled = true;
  btnJitterExtract.innerHTML = '<span>Capturando Scene 1:1...</span>';
  jitterProgressBox.classList.remove('hidden');
  resultActions.classList.add('hidden');
  jitterProgressBarFill.style.width = '5%';
  jitterProgressPercentText.textContent = '5%';
  jitterProgressStepText.textContent = 'Abrindo Jitter no Chrome Headless...';

  const params = new URLSearchParams({
    url,
    fps,
    crf,
    folder: jitterFolderInput.value.trim(),
    filename
  });
  const eventSource = new EventSource(`/api/extract-jitter?${params.toString()}`);

  eventSource.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);

      if (msg.type === 'progress') {
        jitterProgressBarFill.style.width = `${msg.percent}%`;
        jitterProgressPercentText.textContent = `${msg.percent}%`;
        jitterProgressStepText.textContent = msg.step;
      } else if (msg.type === 'complete') {
        eventSource.close();
        btnJitterExtract.disabled = false;
        btnJitterExtract.innerHTML = `
          <svg class="uui-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polygon points="10 8 16 12 10 16 10 8"></polygon>
          </svg>
          <span>Capturar Canvas e Exportar MP4</span>
        `;
        jitterProgressBox.classList.add('hidden');

        // Exibir vídeo resultado no painel direito
        jitterPreviewContainer.classList.add('hidden');
        resultVideo.classList.remove('hidden');
        resultVideo.src = `${msg.videoUrl}&nocache=${Date.now()}`;
        resultVideo.load();
        resultVideo.play().catch(() => {});
        previewTag.textContent = `${msg.title || 'Jitter'} (${msg.width}×${msg.height}) — Salvo!`;
        previewTag.className = 'uui-badge uui-badge-brand';

        resultActions.classList.remove('hidden');
        resultFileDetails.textContent = `${msg.filename} • ${msg.sizeMb} MB • Salvo em: ${msg.localPath}`;
        btnDownloadMp4.href = msg.videoUrl;
        btnDownloadMp4.download = msg.filename;

        btnOpenFolder.onclick = () => {
          fetch(`/api/open-folder?file=${encodeURIComponent(msg.localPath)}`);
        };
      } else if (msg.type === 'error') {
        eventSource.close();
        btnJitterExtract.disabled = false;
        btnJitterExtract.innerHTML = `<span>Tentar Novamente</span>`;
        alert('Erro durante a captura Jitter: ' + msg.error);
      }
    } catch (e) {
      console.error('Erro ao processar mensagem SSE Jitter:', e);
    }
  };

  eventSource.onerror = (e) => {
    eventSource.close();
    btnJitterExtract.disabled = false;
    btnJitterExtract.innerHTML = `<span>Tentar Novamente</span>`;
    console.error('Conexão SSE Jitter encerrada com erro', e);
  };
}

// ─── Event Listeners ──────────────────────────────────────
btnInspect.addEventListener('click', inspectProject);
btnExtract.addEventListener('click', startExtraction);
btnJitterExtract.addEventListener('click', startJitterExtraction);

projectUrlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') inspectProject();
});

jitterUrlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startJitterExtraction();
});

// Auto-analisar se houver URL Lottie no carregamento
window.addEventListener('DOMContentLoaded', () => {
  initPaths();
  if (projectUrlInput.value) {
    inspectProject();
  }
});

// Avisar o servidor ao fechar a janela para encerramento limpo
window.addEventListener('beforeunload', () => {
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/api/shutdown');
  } else {
    fetch('/api/shutdown', { method: 'POST', keepalive: true }).catch(() => {});
  }
});
