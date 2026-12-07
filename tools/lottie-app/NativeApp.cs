using System;
using System.Diagnostics;
using System.IO;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using System.Windows.Threading;
using WinForms = System.Windows.Forms;

namespace MotionStudioNative {
    public class MainWindow : Window {
        // Estado
        private string activeMode = "lottie"; // "lottie" ou "jitter"
        private string projectRoot;
        private string defaultExportsDir;
        private string lastGeneratedVideoPath = null;
        private Process activeProcess = null;
        private DispatcherTimer urlDebounceTimer;
        private string lastPreviewedUrl = "";
        private bool isExtractingFinal = false;

        // URLs salvas por aba
        private string savedLottieUrl = "https://www.lottielab.com/editor?project=28187e71-ec06-4887-94ac-ba397a4fcf4c";
        private string savedJitterUrl = "https://jitter.video/file/?id=fmE5N7mBo3iOvS9zJcGGNJvv&nodeId=5y6hlvGfAl1HK8PVJz_gE";
        private string savedLottieFilename = "poster-showcase.mp4";
        private string savedJitterFilename = "blurry-text-spin.mp4";
        private bool suppressUrlTextChanged = false;

        // Controles UI
        private Button tabLottieBtn;
        private Button tabJitterBtn;
        private TextBlock lblStatusBadge;
        private Ellipse dotStatus;

        private TextBlock lblSectionTitle;
        private TextBlock lblSectionDesc;
        private TextBlock lblUrlFieldTitle;
        private TextBox txtUrl;
        private Button btnPasteUrl;
        private Button btnPreviewNow;

        // Métricas da Cena
        private Border metricsCard;
        private TextBlock valMetaTitle;
        private TextBlock valMetaRes;
        private TextBlock valMetaDur;

        // Destino e configurações
        private TextBox txtFolder;
        private TextBox txtFilename;
        private ComboBox cmbFps;
        private ComboBox cmbQuality;
        private CheckBox chkSaveJson;

        // Botão Principal + Progresso
        private Button btnExtract;
        private Border progressCard;
        private TextBlock lblProgressStep;
        private TextBlock lblProgressPct;
        private ProgressBar progressBar;

        // Monitor Direito
        private TextBlock lblMonitorTitle;
        private Border badgeMonitorTag;
        private TextBlock lblMonitorTagText;
        private MediaElement videoMonitor;
        private StackPanel emptyStatePanel;
        private TextBlock lblEmptyTitle;
        private TextBlock lblEmptyDesc;

        // Barra de Sucesso Inferior do Monitor
        private Border resultSuccessBar;
        private TextBlock lblResultDetails;
        private Button btnOpenExplorer;
        private Button btnPlayExternal;

        // Cores Untitled UI Dark Mode
        private static readonly Color ColBgPrimary = ColorFromHex("#0C0E12");
        private static readonly Color ColBgSecondary = ColorFromHex("#13161B");
        private static readonly Color ColBgTertiary = ColorFromHex("#1A1D24");
        private static readonly Color ColBgActive = ColorFromHex("#1F242F");
        private static readonly Color ColBorderPrimary = ColorFromHex("#22262F");
        private static readonly Color ColBorderSecondary = ColorFromHex("#333741");
        private static readonly Color ColTextPrimary = ColorFromHex("#F7F7F7");
        private static readonly Color ColTextSecondary = ColorFromHex("#CECFD2");
        private static readonly Color ColTextTertiary = ColorFromHex("#94979C");
        private static readonly Color ColBrand600 = ColorFromHex("#7F56D9");
        private static readonly Color ColBrand500 = ColorFromHex("#9E77ED");
        private static readonly Color ColSuccess500 = ColorFromHex("#17B26A");

        public MainWindow() {
            ResolveDirectories();
            InitializeWindow();
            BuildUntitledUiLayout();

            urlDebounceTimer = new DispatcherTimer {
                Interval = TimeSpan.FromMilliseconds(850)
            };
            urlDebounceTimer.Tick += (s, e) => {
                urlDebounceTimer.Stop();
                TriggerAutoPreview();
            };

            // Iniciar prévia automática da URL inicial após carregar a janela
            this.Loaded += (s, e) => {
                urlDebounceTimer.Start();
            };

            this.Closing += (s, e) => {
                KillActiveProcess();
            };
        }

        private void ResolveDirectories() {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            if (Directory.Exists(System.IO.Path.Combine(baseDir, "scripts"))) {
                projectRoot = baseDir;
            } else if (Directory.Exists(System.IO.Path.Combine(Directory.GetCurrentDirectory(), "scripts"))) {
                projectRoot = Directory.GetCurrentDirectory();
            } else {
                projectRoot = baseDir;
            }

            defaultExportsDir = System.IO.Path.Combine(projectRoot, "exports");
            if (!Directory.Exists(defaultExportsDir)) {
                try { Directory.CreateDirectory(defaultExportsDir); } catch {}
            }
        }

        private void InitializeWindow() {
            this.Title = "MotionStudio Pro — Lottielab & Jitter.video Extractor";
            this.Width = 1280;
            this.Height = 830;
            this.MinWidth = 1040;
            this.MinHeight = 740;
            this.WindowStartupLocation = WindowStartupLocation.CenterScreen;
            this.Background = new SolidColorBrush(ColBgPrimary);
            this.Foreground = new SolidColorBrush(ColTextPrimary);
            this.FontFamily = new FontFamily("Segoe UI");
        }

        private void BuildUntitledUiLayout() {
            Grid rootGrid = new Grid { Margin = new Thickness(28, 18, 28, 24) };
            rootGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); // Navbar
            rootGrid.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) }); // Main Grid

            // ═══════════════════════════════════════════════════════════
            // 1. TOP NAVBAR (Brand + Segmented Tabs + Status Badge)
            // ═══════════════════════════════════════════════════════════
            Border navBorder = new Border {
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(0, 0, 0, 1),
                Padding = new Thickness(0, 0, 0, 16),
                Margin = new Thickness(0, 0, 0, 20)
            };

            Grid navGrid = new Grid();
            navGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            navGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            navGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            // Brand Left
            StackPanel brandStack = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            Border logoBox = new Border {
                Width = 38, Height = 38,
                CornerRadius = new CornerRadius(8),
                Background = new LinearGradientBrush(ColBrand500, ColBrand600, 90),
                Margin = new Thickness(0, 0, 12, 0),
                Child = new TextBlock {
                    Text = "⚡", FontSize = 18,
                    HorizontalAlignment = HorizontalAlignment.Center,
                    VerticalAlignment = VerticalAlignment.Center,
                    Foreground = Brushes.White
                }
            };
            StackPanel brandTextStack = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            StackPanel titleRow = new StackPanel { Orientation = Orientation.Horizontal };
            titleRow.Children.Add(new TextBlock {
                Text = "MotionStudio", FontSize = 17, FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(ColTextPrimary), Margin = new Thickness(0, 0, 8, 0)
            });
            titleRow.Children.Add(new Border {
                Background = new SolidColorBrush(ColorFromHex("#261942")),
                BorderBrush = new SolidColorBrush(ColorFromHex("#53389E")),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(8, 1, 8, 2),
                VerticalAlignment = VerticalAlignment.Center,
                Child = new TextBlock { Text = "PRO Desktop", FontSize = 11, FontWeight = FontWeights.SemiBold, Foreground = new SolidColorBrush(ColorFromHex("#D6BBFB")) }
            });
            brandTextStack.Children.Add(titleRow);
            brandTextStack.Children.Add(new TextBlock {
                Text = "Extrator Nativo Lossless — Lottielab & Jitter.video",
                FontSize = 12, Foreground = new SolidColorBrush(ColTextTertiary)
            });
            brandStack.Children.Add(logoBox);
            brandStack.Children.Add(brandTextStack);
            Grid.SetColumn(brandStack, 0);
            navGrid.Children.Add(brandStack);

            // Center Segmented Tabs (Untitled UI Button Group)
            Border tabBarContainer = new Border {
                Background = new SolidColorBrush(ColBgSecondary),
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(4),
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center
            };
            StackPanel tabStack = new StackPanel { Orientation = Orientation.Horizontal };
            tabLottieBtn = CreateTabButton("🎬  Lottielab (SVG / JSON)", true);
            tabJitterBtn = CreateTabButton("⚡  Jitter.video (Scene 1:1)", false);
            tabLottieBtn.Click += (s, e) => SwitchTab("lottie");
            tabJitterBtn.Click += (s, e) => SwitchTab("jitter");
            tabStack.Children.Add(tabLottieBtn);
            tabStack.Children.Add(tabJitterBtn);
            tabBarContainer.Child = tabStack;
            Grid.SetColumn(tabBarContainer, 1);
            navGrid.Children.Add(tabBarContainer);

            // Right Status Indicator
            Border statusPill = new Border {
                Background = new SolidColorBrush(ColBgSecondary),
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(8),
                Padding = new Thickness(12, 6, 12, 6),
                VerticalAlignment = VerticalAlignment.Center
            };
            StackPanel statusRow = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            dotStatus = new Ellipse { Width = 8, Height = 8, Fill = new SolidColorBrush(ColSuccess500), Margin = new Thickness(0, 0, 8, 0), VerticalAlignment = VerticalAlignment.Center };
            lblStatusBadge = new TextBlock { Text = "Motor Pronto", FontSize = 12.5, FontWeight = FontWeights.Medium, Foreground = new SolidColorBrush(ColTextSecondary) };
            statusRow.Children.Add(dotStatus);
            statusRow.Children.Add(lblStatusBadge);
            statusPill.Child = statusRow;
            Grid.SetColumn(statusPill, 2);
            navGrid.Children.Add(statusPill);

            navBorder.Child = navGrid;
            Grid.SetRow(navBorder, 0);
            rootGrid.Children.Add(navBorder);

            // ═══════════════════════════════════════════════════════════
            // 2. MAIN CONTENT 2-COLUMN GRID
            // ═══════════════════════════════════════════════════════════
            Grid contentGrid = new Grid();
            contentGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(490) });
            contentGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(24) });
            contentGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });

            // ─── COLUNA ESQUERDA: CONFIGURAÇÕES ───
            Border leftCard = new Border {
                Background = new SolidColorBrush(ColBgSecondary),
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(12),
                Padding = new Thickness(22)
            };

            ScrollViewer leftScroll = new ScrollViewer {
                VerticalScrollBarVisibility = ScrollBarVisibility.Auto,
                HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled
            };

            StackPanel leftStack = new StackPanel();

            // Header da seção
            lblSectionTitle = new TextBlock {
                Text = "1. Fonte do Projeto Lottielab",
                FontSize = 15.5, FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(ColTextPrimary),
                Margin = new Thickness(0, 0, 0, 3)
            };
            lblSectionDesc = new TextBlock {
                Text = "Cole o link abaixo — o vídeo de prévia será renderizado automaticamente no monitor ao lado.",
                FontSize = 12.5, Foreground = new SolidColorBrush(ColTextTertiary),
                TextWrapping = TextWrapping.Wrap,
                Margin = new Thickness(0, 0, 0, 14)
            };
            leftStack.Children.Add(lblSectionTitle);
            leftStack.Children.Add(lblSectionDesc);

            // Campo URL
            lblUrlFieldTitle = CreateLabel("URL do Projeto *");
            leftStack.Children.Add(lblUrlFieldTitle);

            Grid urlRow = new Grid { Margin = new Thickness(0, 0, 0, 10) };
            urlRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            urlRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(8) });
            urlRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            urlRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(6) });
            urlRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            txtUrl = CreateTextBox(savedLottieUrl);
            txtUrl.TextChanged += OnUrlTextChanged;
            Grid.SetColumn(txtUrl, 0);
            urlRow.Children.Add(txtUrl);

            btnPasteUrl = CreateSecondaryButton("📋 Colar", 76);
            btnPasteUrl.Click += (s, e) => {
                if (Clipboard.ContainsText()) {
                    txtUrl.Text = Clipboard.GetText().Trim();
                }
            };
            Grid.SetColumn(btnPasteUrl, 2);
            urlRow.Children.Add(btnPasteUrl);

            btnPreviewNow = CreateSecondaryButton("👁️ Prévia", 80);
            btnPreviewNow.ToolTip = "Forçar atualização da prévia no monitor agora";
            btnPreviewNow.Click += (s, e) => {
                lastPreviewedUrl = "";
                TriggerAutoPreview();
            };
            Grid.SetColumn(btnPreviewNow, 4);
            urlRow.Children.Add(btnPreviewNow);

            leftStack.Children.Add(urlRow);

            // Card de Métricas Detectadas
            metricsCard = new Border {
                Background = new SolidColorBrush(ColBgPrimary),
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(8),
                Padding = new Thickness(14, 10, 14, 10),
                Margin = new Thickness(0, 2, 0, 14)
            };
            Grid metricsGrid = new Grid();
            metricsGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1.3, GridUnitType.Star) });
            metricsGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            metricsGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });

            valMetaTitle = new TextBlock { Text = "Detectando...", FontSize = 12.5, FontWeight = FontWeights.SemiBold, Foreground = new SolidColorBrush(ColTextPrimary), TextTrimming = TextTrimming.CharacterEllipsis };
            valMetaRes = new TextBlock { Text = "-", FontSize = 12.5, FontWeight = FontWeights.SemiBold, Foreground = new SolidColorBrush(ColorFromHex("#D6BBFB")), FontFamily = new FontFamily("Consolas") };
            valMetaDur = new TextBlock { Text = "-", FontSize = 12.5, FontWeight = FontWeights.SemiBold, Foreground = new SolidColorBrush(ColorFromHex("#D6BBFB")), FontFamily = new FontFamily("Consolas") };

            metricsGrid.Children.Add(CreateMetricColumn("PROJETO / SCENE", valMetaTitle, 0));
            metricsGrid.Children.Add(CreateMetricColumn("RESOLUÇÃO 1:1", valMetaRes, 1));
            metricsGrid.Children.Add(CreateMetricColumn("DURAÇÃO", valMetaDur, 2));
            metricsCard.Child = metricsGrid;
            leftStack.Children.Add(metricsCard);

            // Divisor
            leftStack.Children.Add(new Border { Height = 1, Background = new SolidColorBrush(ColBorderPrimary), Margin = new Thickness(0, 4, 0, 16) });

            // Seção 2: Destino e Arquivo
            leftStack.Children.Add(new TextBlock {
                Text = "2. Local de Salvamento Automático",
                FontSize = 15.5, FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(ColTextPrimary),
                Margin = new Thickness(0, 0, 0, 12)
            });

            leftStack.Children.Add(CreateLabel("Pasta onde o vídeo será salvo automaticamente"));
            Grid folderRow = new Grid { Margin = new Thickness(0, 0, 0, 8) };
            folderRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            folderRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(8) });
            folderRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            txtFolder = CreateTextBox(defaultExportsDir);
            Grid.SetColumn(txtFolder, 0);
            folderRow.Children.Add(txtFolder);

            Button btnBrowse = CreateSecondaryButton("📂 Escolher...", 105);
            btnBrowse.Click += (s, e) => {
                using (var fbd = new WinForms.FolderBrowserDialog()) {
                    fbd.Description = "Selecione a pasta onde o vídeo MP4 será salvo:";
                    if (Directory.Exists(txtFolder.Text)) fbd.SelectedPath = txtFolder.Text;
                    if (fbd.ShowDialog() == WinForms.DialogResult.OK) {
                        txtFolder.Text = fbd.SelectedPath;
                    }
                }
            };
            Grid.SetColumn(btnBrowse, 2);
            folderRow.Children.Add(btnBrowse);
            leftStack.Children.Add(folderRow);

            // Chips rápidos de pasta
            WrapPanel quickFolders = new WrapPanel { Margin = new Thickness(0, 0, 0, 14) };
            Button chipExports = CreateChipButton("📁 Pasta exports/");
            chipExports.Click += (s, e) => txtFolder.Text = defaultExportsDir;
            Button chipDesktop = CreateChipButton("🖥️ Área de Trabalho");
            chipDesktop.Click += (s, e) => txtFolder.Text = Environment.GetFolderPath(Environment.SpecialFolder.Desktop);
            Button chipDownloads = CreateChipButton("📥 Downloads");
            chipDownloads.Click += (s, e) => {
                string dl = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
                if (Directory.Exists(dl)) txtFolder.Text = dl;
            };
            quickFolders.Children.Add(chipExports);
            quickFolders.Children.Add(chipDesktop);
            quickFolders.Children.Add(chipDownloads);
            leftStack.Children.Add(quickFolders);

            // Nome do arquivo
            leftStack.Children.Add(CreateLabel("Nome do Arquivo Final (.mp4)"));
            txtFilename = CreateTextBox(savedLottieFilename);
            txtFilename.Margin = new Thickness(0, 0, 0, 14);
            leftStack.Children.Add(txtFilename);

            // Linha de FPS e Qualidade
            Grid settingsRow = new Grid { Margin = new Thickness(0, 0, 0, 14) };
            settingsRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            settingsRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(12) });
            settingsRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });

            StackPanel fpsCol = new StackPanel();
            fpsCol.Children.Add(CreateLabel("Taxa de Quadros (FPS)"));
            cmbFps = CreateComboBox(new string[] { "30 FPS — Padrão", "60 FPS — Super Fluido", "120 FPS — Ultra Motion" }, 1);
            fpsCol.Children.Add(cmbFps);
            Grid.SetColumn(fpsCol, 0);
            settingsRow.Children.Add(fpsCol);

            StackPanel crfCol = new StackPanel();
            crfCol.Children.Add(CreateLabel("Qualidade H.264 (CRF)"));
            cmbQuality = CreateComboBox(new string[] { "CRF 14 — Lossless Studio", "CRF 16 — Alta Fidelidade", "CRF 20 — Compacto" }, 1);
            crfCol.Children.Add(cmbQuality);
            Grid.SetColumn(crfCol, 2);
            settingsRow.Children.Add(crfCol);

            leftStack.Children.Add(settingsRow);

            // Checkbox
            chkSaveJson = new CheckBox {
                Content = "Remover marca d'água e salvar cópia .json vetorial limpa",
                IsChecked = true,
                Foreground = new SolidColorBrush(ColTextSecondary),
                FontSize = 12.5,
                Margin = new Thickness(0, 0, 0, 18)
            };
            leftStack.Children.Add(chkSaveJson);

            // Botão Principal de Extração
            btnExtract = new Button {
                Content = "▶   Renderizar e Salvar MP4 no Destino",
                Height = 44,
                FontSize = 14,
                FontWeight = FontWeights.SemiBold,
                Foreground = Brushes.White,
                Background = new SolidColorBrush(ColBrand600),
                BorderBrush = new SolidColorBrush(ColBrand500),
                BorderThickness = new Thickness(1),
                Cursor = Cursors.Hand
            };
            ApplyRoundedButtonTemplate(btnExtract, 8);
            btnExtract.Click += (s, e) => StartFullExtraction();
            leftStack.Children.Add(btnExtract);

            // Card de Progresso
            progressCard = new Border {
                Background = new SolidColorBrush(ColBgPrimary),
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(8),
                Padding = new Thickness(14, 12, 14, 12),
                Margin = new Thickness(0, 14, 0, 0),
                Visibility = Visibility.Collapsed
            };
            StackPanel progStack = new StackPanel();
            Grid progHeader = new Grid { Margin = new Thickness(0, 0, 0, 8) };
            progHeader.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            progHeader.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            lblProgressStep = new TextBlock {
                Text = "Preparando...", FontSize = 12.5, FontWeight = FontWeights.Medium,
                Foreground = new SolidColorBrush(ColTextSecondary), TextTrimming = TextTrimming.CharacterEllipsis
            };
            lblProgressPct = new TextBlock {
                Text = "0%", FontSize = 12.5, FontWeight = FontWeights.Bold,
                Foreground = new SolidColorBrush(ColTextPrimary), FontFamily = new FontFamily("Consolas")
            };
            Grid.SetColumn(lblProgressStep, 0);
            Grid.SetColumn(lblProgressPct, 1);
            progHeader.Children.Add(lblProgressStep);
            progHeader.Children.Add(lblProgressPct);

            progressBar = new ProgressBar {
                Height = 8, Minimum = 0, Maximum = 100, Value = 0,
                Background = new SolidColorBrush(ColBgTertiary),
                Foreground = new SolidColorBrush(ColBrand500),
                BorderThickness = new Thickness(0)
            };
            progStack.Children.Add(progHeader);
            progStack.Children.Add(progressBar);
            progressCard.Child = progStack;
            leftStack.Children.Add(progressCard);

            leftScroll.Content = leftStack;
            leftCard.Child = leftScroll;
            Grid.SetColumn(leftCard, 0);
            contentGrid.Children.Add(leftCard);

            // ─── COLUNA DIREITA: MONITOR DE VÍDEO EM TEMPO REAL ───
            Border rightCard = new Border {
                Background = new SolidColorBrush(ColBgSecondary),
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(12)
            };

            Grid rightGrid = new Grid();
            rightGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); // Topbar
            rightGrid.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) }); // Viewport
            rightGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); // Result bar

            // Topbar do Monitor
            Border monitorTopbar = new Border {
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(0, 0, 0, 1),
                Padding = new Thickness(20, 14, 20, 14)
            };
            Grid monitorTopGrid = new Grid();
            monitorTopGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            monitorTopGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            StackPanel monTitleStack = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            lblMonitorTitle = new TextBlock {
                Text = "Monitor de Visualização em Tempo Real",
                FontSize = 14.5, FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(ColTextPrimary),
                Margin = new Thickness(0, 0, 12, 0),
                VerticalAlignment = VerticalAlignment.Center
            };
            badgeMonitorTag = new Border {
                Background = new SolidColorBrush(ColorFromHex("#261942")),
                BorderBrush = new SolidColorBrush(ColorFromHex("#53389E")),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Padding = new Thickness(10, 2, 10, 3),
                VerticalAlignment = VerticalAlignment.Center
            };
            lblMonitorTagText = new TextBlock {
                Text = "Auto-Preview Ativo", FontSize = 11.5, FontWeight = FontWeights.Medium,
                Foreground = new SolidColorBrush(ColorFromHex("#D6BBFB"))
            };
            badgeMonitorTag.Child = lblMonitorTagText;
            monTitleStack.Children.Add(lblMonitorTitle);
            monTitleStack.Children.Add(badgeMonitorTag);
            Grid.SetColumn(monTitleStack, 0);
            monitorTopGrid.Children.Add(monTitleStack);

            monitorTopbar.Child = monitorTopGrid;
            Grid.SetRow(monitorTopbar, 0);
            rightGrid.Children.Add(monitorTopbar);

            // Stage / Viewport do Monitor
            Border stageBorder = new Border {
                Margin = new Thickness(18),
                Background = new SolidColorBrush(ColBgPrimary),
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                ClipToBounds = true
            };

            Grid stageGrid = new Grid();

            // Empty / Loading State
            emptyStatePanel = new StackPanel {
                VerticalAlignment = VerticalAlignment.Center,
                HorizontalAlignment = HorizontalAlignment.Center,
                MaxWidth = 380
            };
            Border iconBox = new Border {
                Width = 52, Height = 52,
                CornerRadius = new CornerRadius(12),
                Background = new SolidColorBrush(ColBgSecondary),
                BorderBrush = new SolidColorBrush(ColBorderSecondary),
                BorderThickness = new Thickness(1),
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 0, 0, 14),
                Child = new TextBlock {
                    Text = "🎬", FontSize = 22,
                    HorizontalAlignment = HorizontalAlignment.Center,
                    VerticalAlignment = VerticalAlignment.Center
                }
            };
            lblEmptyTitle = new TextBlock {
                Text = "Gerando prévia real do vídeo...",
                FontSize = 15, FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(ColTextPrimary),
                TextAlignment = TextAlignment.Center,
                Margin = new Thickness(0, 0, 0, 6)
            };
            lblEmptyDesc = new TextBlock {
                Text = "Assim que você cola um link na barra ao lado, o MotionStudio captura o Scene real e exibe o vídeo aqui automaticamente.",
                FontSize = 12.5, Foreground = new SolidColorBrush(ColTextTertiary),
                TextAlignment = TextAlignment.Center,
                TextWrapping = TextWrapping.Wrap
            };
            emptyStatePanel.Children.Add(iconBox);
            emptyStatePanel.Children.Add(lblEmptyTitle);
            emptyStatePanel.Children.Add(lblEmptyDesc);
            stageGrid.Children.Add(emptyStatePanel);

            // Video Player Nativo (MediaElement)
            videoMonitor = new MediaElement {
                LoadedBehavior = MediaState.Manual,
                UnloadedBehavior = MediaState.Stop,
                Stretch = Stretch.Uniform,
                IsMuted = true,
                Visibility = Visibility.Collapsed
            };
            videoMonitor.MediaEnded += (s, e) => {
                videoMonitor.Position = TimeSpan.Zero;
                videoMonitor.Play();
            };
            stageGrid.Children.Add(videoMonitor);

            stageBorder.Child = stageGrid;
            Grid.SetRow(stageBorder, 1);
            rightGrid.Children.Add(stageBorder);

            // Barra de Conclusão e Ações Rápidas
            resultSuccessBar = new Border {
                Margin = new Thickness(18, 0, 18, 18),
                Padding = new Thickness(16, 12, 16, 12),
                Background = new SolidColorBrush(ColorFromHex("#0D231A")),
                BorderBrush = new SolidColorBrush(ColorFromHex("#17B26A")),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(10),
                Visibility = Visibility.Collapsed
            };
            Grid resGrid = new Grid();
            resGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            resGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            StackPanel resInfo = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            resInfo.Children.Add(new TextBlock {
                Text = "✅  Vídeo Salvo Automaticamente com Sucesso!",
                FontSize = 13.5, FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(ColorFromHex("#75E0A7"))
            });
            lblResultDetails = new TextBlock {
                Text = "-", FontSize = 11.5,
                Foreground = new SolidColorBrush(ColTextSecondary),
                FontFamily = new FontFamily("Consolas"),
                TextTrimming = TextTrimming.CharacterEllipsis,
                Margin = new Thickness(0, 2, 0, 0)
            };
            resInfo.Children.Add(lblResultDetails);
            Grid.SetColumn(resInfo, 0);
            resGrid.Children.Add(resInfo);

            StackPanel resBtns = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            btnOpenExplorer = CreateSecondaryButton("📂 Mostrar na Pasta", 145);
            btnOpenExplorer.Margin = new Thickness(0, 0, 8, 0);
            btnOpenExplorer.Click += (s, e) => {
                if (!string.IsNullOrEmpty(lastGeneratedVideoPath) && File.Exists(lastGeneratedVideoPath)) {
                    Process.Start("explorer.exe", "/select,\"" + lastGeneratedVideoPath + "\"");
                } else if (Directory.Exists(txtFolder.Text)) {
                    Process.Start("explorer.exe", txtFolder.Text);
                }
            };
            btnPlayExternal = CreateSecondaryButton("▶ Abrir Player", 120);
            btnPlayExternal.Click += (s, e) => {
                if (!string.IsNullOrEmpty(lastGeneratedVideoPath) && File.Exists(lastGeneratedVideoPath)) {
                    Process.Start(new ProcessStartInfo { FileName = lastGeneratedVideoPath, UseShellExecute = true });
                }
            };
            resBtns.Children.Add(btnOpenExplorer);
            resBtns.Children.Add(btnPlayExternal);
            Grid.SetColumn(resBtns, 1);
            resGrid.Children.Add(resBtns);

            resultSuccessBar.Child = resGrid;
            Grid.SetRow(resultSuccessBar, 2);
            rightGrid.Children.Add(resultSuccessBar);

            rightCard.Child = rightGrid;
            Grid.SetColumn(rightCard, 2);
            contentGrid.Children.Add(rightCard);

            Grid.SetRow(contentGrid, 1);
            rootGrid.Children.Add(contentGrid);

            this.Content = rootGrid;
        }

        // ─── Alternância de Abas (Lottielab <-> Jitter.video) ───
        private void SwitchTab(string mode) {
            if (mode == activeMode) return;

            // Salvar estado da aba atual
            if (activeMode == "lottie") {
                savedLottieUrl = txtUrl.Text.Trim();
                savedLottieFilename = txtFilename.Text.Trim();
            } else {
                savedJitterUrl = txtUrl.Text.Trim();
                savedJitterFilename = txtFilename.Text.Trim();
            }

            activeMode = mode;
            UpdateTabVisuals();

            suppressUrlTextChanged = true;
            if (activeMode == "lottie") {
                lblSectionTitle.Text = "1. Fonte do Projeto Lottielab";
                lblSectionDesc.Text = "Cole o link do Lottielab — o vídeo de prévia será renderizado automaticamente no monitor ao lado.";
                lblUrlFieldTitle.Text = "URL do Lottielab *";
                txtUrl.Text = savedLottieUrl;
                txtFilename.Text = savedLottieFilename;
                chkSaveJson.Visibility = Visibility.Visible;
            } else {
                lblSectionTitle.Text = "1. Fonte do Projeto Jitter.video (Scene 1:1)";
                lblSectionDesc.Text = "Cole o link do Jitter.video — captura apenas o Scene inteiro sem bordas do editor.";
                lblUrlFieldTitle.Text = "URL do Jitter.video *";
                txtUrl.Text = savedJitterUrl;
                txtFilename.Text = savedJitterFilename;
                chkSaveJson.Visibility = Visibility.Collapsed;
            }
            suppressUrlTextChanged = false;

            lastPreviewedUrl = "";
            urlDebounceTimer.Stop();
            urlDebounceTimer.Start();
        }

        private void UpdateTabVisuals() {
            bool isLottie = activeMode == "lottie";
            tabLottieBtn.Background = new SolidColorBrush(isLottie ? ColBrand600 : Colors.Transparent);
            tabLottieBtn.Foreground = new SolidColorBrush(isLottie ? Colors.White : ColTextTertiary);
            tabJitterBtn.Background = new SolidColorBrush(!isLottie ? ColBrand600 : Colors.Transparent);
            tabJitterBtn.Foreground = new SolidColorBrush(!isLottie ? Colors.White : ColTextTertiary);
        }

        // ─── Detecção Automática ao Colar/Digitar Link ───
        private void OnUrlTextChanged(object sender, TextChangedEventArgs e) {
            if (suppressUrlTextChanged) return;
            string url = txtUrl.Text.Trim();
            if (string.IsNullOrEmpty(url)) return;

            // Auto-detectar se o usuário colou link do Jitter estando na aba Lottie ou vice-versa
            if (url.Contains("jitter.video") && activeMode != "jitter") {
                savedJitterUrl = url;
                SwitchTab("jitter");
                return;
            } else if (url.Contains("lottielab.com") && activeMode != "lottie") {
                savedLottieUrl = url;
                SwitchTab("lottie");
                return;
            }

            urlDebounceTimer.Stop();
            urlDebounceTimer.Start();
        }

        // ─── Auto-Preview do Vídeo Atual no Monitor ───
        private void TriggerAutoPreview() {
            if (isExtractingFinal) return;
            string url = txtUrl.Text.Trim();
            if (string.IsNullOrEmpty(url) || url == lastPreviewedUrl) return;
            if (!url.StartsWith("http", StringComparison.OrdinalIgnoreCase)) return;

            lastPreviewedUrl = url;
            KillActiveProcess();

            string previewMp4 = System.IO.Path.Combine(
                System.IO.Path.GetTempPath(),
                "motionstudio-preview-" + activeMode + "-" + DateTime.Now.Ticks + ".mp4"
            );

            bool isJitter = url.Contains("jitter.video") || activeMode == "jitter";
            string scriptName = isJitter ? "extract-jitter.js" : "extract-lottie.js";
            string scriptPath = System.IO.Path.Combine(projectRoot, "scripts", scriptName);
            if (!File.Exists(scriptPath)) return;

            // Atualizar UI indicando que está gerando a prévia
            lblStatusBadge.Text = "Gerando Prévia...";
            dotStatus.Fill = new SolidColorBrush(ColBrand500);
            lblMonitorTagText.Text = "Renderizando Prévia Real...";
            progressCard.Visibility = Visibility.Visible;
            progressBar.Foreground = new SolidColorBrush(ColBrand500);
            progressBar.Value = 12;
            lblProgressStep.Text = "Carregando prévia real do Scene no monitor...";
            lblProgressPct.Text = "12%";

            videoMonitor.Stop();
            videoMonitor.Source = null;
            videoMonitor.Visibility = Visibility.Collapsed;
            emptyStatePanel.Visibility = Visibility.Visible;
            lblEmptyTitle.Text = "Renderizando prévia do Scene...";
            lblEmptyDesc.Text = "Aguarde alguns segundos enquanto o motor captura o vídeo atual do link colado.";

            string nodeExe = FindNode();
            string args = string.Format("\"{0}\" \"{1}\" \"{2}\" --preview", scriptPath, url, previewMp4);

            ThreadPool.QueueUserWorkItem(_ => {
                try {
                    ProcessStartInfo psi = new ProcessStartInfo {
                        FileName = nodeExe,
                        Arguments = args,
                        WorkingDirectory = projectRoot,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true
                    };

                    Process proc = new Process { StartInfo = psi };
                    activeProcess = proc;

                    proc.OutputDataReceived += (s, ev) => {
                        if (!string.IsNullOrEmpty(ev.Data)) {
                            Dispatcher.BeginInvoke(new Action(() => HandleProcessOutput(ev.Data, true)));
                        }
                    };

                    proc.Start();
                    proc.BeginOutputReadLine();
                    proc.BeginErrorReadLine();
                    proc.WaitForExit();

                    int code = proc.ExitCode;
                    Dispatcher.BeginInvoke(new Action(() => {
                        if (activeProcess == proc) activeProcess = null;
                        if (isExtractingFinal) return;

                        // Parar indicador de loading imediatamente
                        progressCard.Visibility = Visibility.Collapsed;
                        lblStatusBadge.Text = "Motor Pronto";
                        dotStatus.Fill = new SolidColorBrush(ColSuccess500);

                        if (code == 0 && File.Exists(previewMp4)) {
                            lblMonitorTagText.Text = "Prévia Real em Reprodução";
                            PlayVideoInMonitor(previewMp4);
                        } else {
                            lblMonitorTagText.Text = "Aguardando";
                            lblEmptyTitle.Text = "Não foi possível gerar a prévia";
                            lblEmptyDesc.Text = "Verifique se o link está correto e tente novamente.";
                        }
                    }));
                } catch {}
            });
        }

        // ─── Extração Final e Salvamento Automático no Destino ───
        private void StartFullExtraction() {
            string url = txtUrl.Text.Trim();
            if (string.IsNullOrEmpty(url)) {
                MessageBox.Show("Cole a URL do projeto antes de exportar.", "Aviso", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }

            string folder = txtFolder.Text.Trim();
            if (string.IsNullOrEmpty(folder)) folder = defaultExportsDir;
            try {
                if (!Directory.Exists(folder)) Directory.CreateDirectory(folder);
            } catch (Exception ex) {
                MessageBox.Show("Erro ao criar a pasta de destino:\n" + ex.Message, "Erro", MessageBoxButton.OK, MessageBoxImage.Error);
                return;
            }

            string file = txtFilename.Text.Trim();
            if (string.IsNullOrEmpty(file)) file = activeMode == "jitter" ? "jitter-scene.mp4" : "lottie-video.mp4";
            if (!file.EndsWith(".mp4", StringComparison.OrdinalIgnoreCase)) file += ".mp4";

            string fullOutputPath = System.IO.Path.GetFullPath(System.IO.Path.Combine(folder, file));

            bool isJitter = url.Contains("jitter.video") || activeMode == "jitter";
            string scriptName = isJitter ? "extract-jitter.js" : "extract-lottie.js";
            string scriptPath = System.IO.Path.Combine(projectRoot, "scripts", scriptName);

            string fpsStr = "60";
            if (cmbFps.SelectedIndex == 0) fpsStr = "30";
            else if (cmbFps.SelectedIndex == 2) fpsStr = "120";

            string crfStr = "16";
            if (cmbQuality.SelectedIndex == 0) crfStr = "14";
            else if (cmbQuality.SelectedIndex == 2) crfStr = "20";

            urlDebounceTimer.Stop();
            KillActiveProcess();
            isExtractingFinal = true;

            btnExtract.IsEnabled = false;
            btnExtract.Content = "⏳   Renderizando Scene em Alta Definição...";
            resultSuccessBar.Visibility = Visibility.Collapsed;

            progressCard.Visibility = Visibility.Visible;
            progressBar.Foreground = new SolidColorBrush(ColBrand500);
            progressBar.Value = 5;
            lblProgressStep.Text = "Iniciando motor headless Chrome + FFmpeg...";
            lblProgressPct.Text = "5%";
            lblStatusBadge.Text = "Exportando MP4...";
            dotStatus.Fill = new SolidColorBrush(ColBrand500);
            lblMonitorTagText.Text = "Renderizando MP4 Final...";

            string args = string.Format("\"{0}\" \"{1}\" \"{2}\" --fps {3} --crf {4}", scriptPath, url, fullOutputPath, fpsStr, crfStr);
            if (!isJitter && chkSaveJson.IsChecked == false) {
                args += " --no-json";
            }

            string nodeExe = FindNode();

            ThreadPool.QueueUserWorkItem(_ => {
                try {
                    ProcessStartInfo psi = new ProcessStartInfo {
                        FileName = nodeExe,
                        Arguments = args,
                        WorkingDirectory = projectRoot,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true
                    };

                    Process proc = new Process { StartInfo = psi };
                    activeProcess = proc;

                    proc.OutputDataReceived += (s, ev) => {
                        if (!string.IsNullOrEmpty(ev.Data)) {
                            Dispatcher.BeginInvoke(new Action(() => HandleProcessOutput(ev.Data, false)));
                        }
                    };

                    proc.Start();
                    proc.BeginOutputReadLine();
                    proc.BeginErrorReadLine();
                    proc.WaitForExit();

                    int exitCode = proc.ExitCode;

                    Dispatcher.BeginInvoke(new Action(() => {
                        isExtractingFinal = false;
                        if (activeProcess == proc) activeProcess = null;

                        btnExtract.IsEnabled = true;
                        btnExtract.Content = "▶   Renderizar e Salvar MP4 no Destino";
                        lblStatusBadge.Text = "Motor Pronto";
                        dotStatus.Fill = new SolidColorBrush(ColSuccess500);

                        if (exitCode == 0 && File.Exists(fullOutputPath)) {
                            // Parar carregamento e mostrar estado concluído
                            progressCard.Visibility = Visibility.Collapsed;
                            lastGeneratedVideoPath = fullOutputPath;

                            FileInfo fi = new FileInfo(fullOutputPath);
                            double mb = fi.Length / 1024.0 / 1024.0;

                            lblMonitorTagText.Text = "Vídeo Final Salvo";
                            resultSuccessBar.Visibility = Visibility.Visible;
                            lblResultDetails.Text = string.Format("{0} ({1:0.00} MB) — Salvo em: {2}", System.IO.Path.GetFileName(fullOutputPath), mb, fullOutputPath);

                            PlayVideoInMonitor(fullOutputPath);
                        } else {
                            progressBar.Value = 0;
                            lblProgressStep.Text = "Falha durante a exportação. Verifique a URL.";
                            lblProgressPct.Text = "Erro";
                            lblMonitorTagText.Text = "Erro na Exportação";
                            MessageBox.Show("Não foi possível concluir a exportação do vídeo (código " + exitCode + ").", "Erro", MessageBoxButton.OK, MessageBoxImage.Error);
                        }
                    }));
                } catch (Exception ex) {
                    Dispatcher.BeginInvoke(new Action(() => {
                        isExtractingFinal = false;
                        btnExtract.IsEnabled = true;
                        btnExtract.Content = "▶   Renderizar e Salvar MP4 no Destino";
                        progressCard.Visibility = Visibility.Collapsed;
                        MessageBox.Show("Erro ao executar extrator:\n" + ex.Message, "Erro", MessageBoxButton.OK, MessageBoxImage.Error);
                    }));
                }
            });
        }

        private void HandleProcessOutput(string line, bool isPreview) {
            // 1. Capturar linha [META] {"title":...,"width":...,"height":...,"duration":...}
            if (line.Contains("[META]")) {
                int idx = line.IndexOf("[META]") + 6;
                string json = line.Substring(idx).Trim();
                string title = ExtractJsonString(json, "title");
                string w = ExtractJsonNumber(json, "width");
                string h = ExtractJsonNumber(json, "height");
                string dur = ExtractJsonNumber(json, "duration");

                if (!string.IsNullOrEmpty(title)) {
                    valMetaTitle.Text = title;
                    string safe = Regex.Replace(title.ToLowerInvariant(), @"[^a-z0-9_-]+", "-").Trim('-');
                    if (!string.IsNullOrEmpty(safe) && isPreview) {
                        txtFilename.Text = safe + ".mp4";
                    }
                }
                if (!string.IsNullOrEmpty(w) && !string.IsNullOrEmpty(h)) {
                    valMetaRes.Text = w + " × " + h;
                }
                if (!string.IsNullOrEmpty(dur)) {
                    valMetaDur.Text = dur + "s";
                }
                return;
            }

            // 2. Atualizar barra de progresso
            var mJitter = Regex.Match(line, @"quadro\s+(\d+)\s+de\s+(\d+)");
            if (mJitter.Success) {
                int cur = int.Parse(mJitter.Groups[1].Value);
                int tot = Math.Max(1, int.Parse(mJitter.Groups[2].Value));
                int pct = Math.Min(92, 20 + (int)((cur / (double)tot) * 70));
                progressBar.Value = pct;
                lblProgressPct.Text = pct + "%";
                lblProgressStep.Text = (isPreview ? "Prévia: " : "") + string.Format("Renderizando Scene ({0}/{1} quadros)...", cur, tot);
                return;
            }

            var mLottie = Regex.Match(line, @"Progresso:\s*(\d+)/(\d+)\s*quadros\s*\((\d+)%\)");
            if (mLottie.Success) {
                int pct = Math.Min(92, 15 + (int)(int.Parse(mLottie.Groups[3].Value) * 0.75));
                progressBar.Value = pct;
                lblProgressPct.Text = pct + "%";
                lblProgressStep.Text = (isPreview ? "Prévia: " : "") + string.Format("Renderizando quadro {0} de {1}...", mLottie.Groups[1].Value, mLottie.Groups[2].Value);
                return;
            }

            if (line.Contains("[1/")) {
                progressBar.Value = 12; lblProgressPct.Text = "12%";
                lblProgressStep.Text = "Conectando e abrindo projeto...";
            } else if (line.Contains("[2/")) {
                progressBar.Value = 22; lblProgressPct.Text = "22%";
                lblProgressStep.Text = "Isolando Scene na resolução 1:1...";
            } else if (line.Contains("[4/4]") || line.Contains("[5/5]")) {
                progressBar.Value = 95; lblProgressPct.Text = "95%";
                lblProgressStep.Text = "Codificando MP4 H.264 com FFmpeg...";
            }
        }

        private void PlayVideoInMonitor(string videoPath) {
            try {
                emptyStatePanel.Visibility = Visibility.Collapsed;
                videoMonitor.Visibility = Visibility.Visible;
                videoMonitor.Stop();
                videoMonitor.Source = new Uri(videoPath, UriKind.Absolute);
                videoMonitor.Play();
            } catch {}
        }

        private void KillActiveProcess() {
            try {
                if (activeProcess != null && !activeProcess.HasExited) {
                    activeProcess.Kill();
                }
            } catch {}
            activeProcess = null;
        }

        // ─── Helpers Visuais Untitled UI ───
        private Button CreateTabButton(string text, bool isActive) {
            Button b = new Button {
                Content = text,
                Padding = new Thickness(16, 7, 16, 7),
                FontSize = 13,
                FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(isActive ? Colors.White : ColTextTertiary),
                Background = new SolidColorBrush(isActive ? ColBrand600 : Colors.Transparent),
                BorderThickness = new Thickness(0),
                Cursor = Cursors.Hand
            };
            ApplyRoundedButtonTemplate(b, 7);
            return b;
        }

        private TextBlock CreateLabel(string text) {
            return new TextBlock {
                Text = text,
                FontSize = 12.5,
                FontWeight = FontWeights.Medium,
                Foreground = new SolidColorBrush(ColTextSecondary),
                Margin = new Thickness(0, 0, 0, 6)
            };
        }

        private TextBox CreateTextBox(string initialValue) {
            return new TextBox {
                Text = initialValue,
                Height = 36,
                VerticalContentAlignment = VerticalAlignment.Center,
                Padding = new Thickness(10, 0, 10, 0),
                Background = new SolidColorBrush(ColBgPrimary),
                Foreground = new SolidColorBrush(ColTextPrimary),
                CaretBrush = Brushes.White,
                BorderBrush = new SolidColorBrush(ColBorderSecondary),
                BorderThickness = new Thickness(1),
                FontSize = 13
            };
        }

        private Button CreateSecondaryButton(string text, double width) {
            Button b = new Button {
                Content = text,
                Width = width,
                Height = 36,
                FontSize = 12.5,
                FontWeight = FontWeights.SemiBold,
                Background = new SolidColorBrush(ColBgActive),
                Foreground = new SolidColorBrush(ColTextSecondary),
                BorderBrush = new SolidColorBrush(ColBorderSecondary),
                BorderThickness = new Thickness(1),
                Cursor = Cursors.Hand
            };
            ApplyRoundedButtonTemplate(b, 7);
            return b;
        }

        private Button CreateChipButton(string text) {
            Button b = new Button {
                Content = text,
                Padding = new Thickness(10, 4, 10, 4),
                Margin = new Thickness(0, 0, 6, 0),
                FontSize = 11.5,
                FontWeight = FontWeights.Medium,
                Background = new SolidColorBrush(ColBgPrimary),
                Foreground = new SolidColorBrush(ColTextTertiary),
                BorderBrush = new SolidColorBrush(ColBorderPrimary),
                BorderThickness = new Thickness(1),
                Cursor = Cursors.Hand
            };
            ApplyRoundedButtonTemplate(b, 6);
            return b;
        }

        private ComboBox CreateComboBox(string[] items, int selectedIdx) {
            ComboBox cb = new ComboBox {
                Height = 36,
                VerticalContentAlignment = VerticalAlignment.Center,
                Background = new SolidColorBrush(ColBgPrimary),
                Foreground = new SolidColorBrush(ColTextPrimary),
                BorderBrush = new SolidColorBrush(ColBorderSecondary),
                BorderThickness = new Thickness(1),
                FontSize = 12.5,
                Padding = new Thickness(10, 0, 10, 0)
            };
            foreach (var it in items) cb.Items.Add(it);
            cb.SelectedIndex = selectedIdx;
            return cb;
        }

        private StackPanel CreateMetricColumn(string label, TextBlock valueBlock, int col) {
            StackPanel sp = new StackPanel();
            sp.Children.Add(new TextBlock {
                Text = label, FontSize = 10.5, FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(ColTextTertiary), Margin = new Thickness(0, 0, 0, 2)
            });
            sp.Children.Add(valueBlock);
            Grid.SetColumn(sp, col);
            return sp;
        }

        private void ApplyRoundedButtonTemplate(Button btn, double radius) {
            FrameworkElementFactory border = new FrameworkElementFactory(typeof(Border));
            border.SetValue(Border.BackgroundProperty, new TemplateBindingExtension(Button.BackgroundProperty));
            border.SetValue(Border.BorderBrushProperty, new TemplateBindingExtension(Button.BorderBrushProperty));
            border.SetValue(Border.BorderThicknessProperty, new TemplateBindingExtension(Button.BorderThicknessProperty));
            border.SetValue(Border.CornerRadiusProperty, new CornerRadius(radius));
            border.SetValue(Border.PaddingProperty, new TemplateBindingExtension(Button.PaddingProperty));

            FrameworkElementFactory presenter = new FrameworkElementFactory(typeof(ContentPresenter));
            presenter.SetValue(ContentPresenter.HorizontalAlignmentProperty, HorizontalAlignment.Center);
            presenter.SetValue(ContentPresenter.VerticalAlignmentProperty, VerticalAlignment.Center);
            border.AppendChild(presenter);

            ControlTemplate template = new ControlTemplate(typeof(Button)) { VisualTree = border };
            btn.Template = template;
        }

        private static string ExtractJsonString(string json, string key) {
            var m = Regex.Match(json, "\"" + key + "\"\\s*:\\s*\"([^\"]*)\"");
            return m.Success ? m.Groups[1].Value : "";
        }

        private static string ExtractJsonNumber(string json, string key) {
            var m = Regex.Match(json, "\"" + key + "\"\\s*:\\s*([0-9.]+)");
            return m.Success ? m.Groups[1].Value : "";
        }

        private static Color ColorFromHex(string hex) {
            return (Color)ColorConverter.ConvertFromString(hex);
        }

        private string FindNode() {
            string[] directPaths = new string[] {
                @"C:\Program Files\nodejs\node.exe",
                @"C:\Program Files (x86)\nodejs\node.exe",
                System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Programs\nodejs\node.exe"),
                System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), @"nvm\current\node.exe")
            };
            foreach (var p in directPaths) {
                if (File.Exists(p)) return p;
            }
            return "node.exe";
        }

        [STAThread]
        public static void Main() {
            Application app = new Application();
            app.Run(new MainWindow());
        }
    }
}
