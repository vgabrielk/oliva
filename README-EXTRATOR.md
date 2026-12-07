# Extrator de Vídeos & Lottie do Lottielab

Script automatizado de **Engenharia Reversa** para baixar qualquer animação do [Lottielab](https://www.lottielab.com) em resolução nativa vetorial (1800x1060 ou original), sem compressão de tela e **sem marca d'água**.

---

## 🖥️ Mini Sistema Desktop (Executável)

Foi compilado um executável nativo do Windows pronto para rodar com interface visual:

👉 **[LottielabExtractor.exe](file:///c:/Users/vfeli/OneDrive/Documentos/clientes/sites/analuiza/LottielabExtractor.exe)**

Basta dar **duplo clique no `LottielabExtractor.exe`** para abrir o aplicativo de desktop:
- **Interface Visual Moderna** em Dark Mode / Glassmorphism;
- **Pré-visualização Interativa em Tempo Real** do Lottie antes de renderizar;
- **Barra de Progresso ao Vivo** quadro a quadro;
- **Opções Visuais** de FPS (30, 60, 100), Qualidade (CRF) e Remoção Automática de Marca d'água;
- **Player Integrado de Vídeo** pós-renderização;
- **Botão "Abrir Pasta"** que destaca o arquivo diretamente no Windows Explorer.

---

## 🚀 Como Usar via Terminal (Linha de Comando)

### 1. Usando o atalho `.bat` (Windows):
```cmd
extrair-lottie.bat https://www.lottielab.com/editor?project=28187e71-ec06-4887-94ac-ba397a4fcf4c
```

### 2. Usando o Node.js:
```bash
node scripts/extract-lottie.js https://www.lottielab.com/editor?project=28187e71-ec06-4887-94ac-ba397a4fcf4c
```

---

## 🎯 Exemplos Personalizados

### Salvar com nome ou destino específico:
```bash
node scripts/extract-lottie.js 28187e71-ec06-4887-94ac-ba397a4fcf4c images/meu-novo-video.mp4
```

### Ajustar Taxa de Quadros (FPS) ou Qualidade (CRF):
```bash
# 60 FPS com qualidade perceptualmente sem perdas (CRF 14)
node scripts/extract-lottie.js <URL_OU_ID> --fps 60 --crf 14

# 30 FPS mais leve
node scripts/extract-lottie.js <URL_OU_ID> --fps 30 --crf 18
```

---

## ⚙️ O que o script faz automaticamente:
1. **Engenharia Reversa da API Lottielab**: Consulta os endpoints internos do projeto, páginas e artboards mapeados.
2. **Download dos Assets Originais**: Baixa o arquivo vetorial com os assets em alta definição do CDN.
3. **Remoção de Watermark**: Remove automaticamente o layer `Group Layer 8` / marca d'água (*"Made with Lottielab"*).
4. **Renderizador Headless Integrado**: Utiliza o Google Chrome em modo headless com interpolação vetorial perfeita quadro a quadro.
5. **Compilação H.264 Lossless**: Gera o arquivo `.mp4` com cores vibrantes via `ffmpeg` e salva também a versão limpa `.json`.
