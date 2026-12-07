using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace LottielabStudioApp {
    static class Program {
        const int PORT = 45678;
        const string APP_URL = "http://127.0.0.1:45678";

        [STAThread]
        static void Main() {
            try {
                // 1. Localizar o arquivo server.js
                string serverScript = FindServerScript();
                if (string.IsNullOrEmpty(serverScript)) {
                    MessageBox.Show(
                        "Não foi possível localizar o arquivo 'server.js' da aplicação.\n\n" +
                        "Certifique-se de que a pasta 'tools\\lottie-app' está presente na pasta do projeto.",
                        "MotionStudio Pro - Arquivo Ausente",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return;
                }

                // 2. Localizar o executável do Node.js
                string nodeExe = FindNodeExecutable();
                if (string.IsNullOrEmpty(nodeExe)) {
                    MessageBox.Show(
                        "O Node.js não foi encontrado no seu computador.\n\n" +
                        "Por favor, instale o Node.js em: https://nodejs.org",
                        "MotionStudio Pro - Node.js Não Encontrado",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Warning
                    );
                    return;
                }

                string serverDir = Path.GetDirectoryName(serverScript);
                string logFile = Path.Combine(serverDir, "server.log");

                // Se já houver um servidor antigo escutando na porta, encerrá-lo para carregar a versão mais recente
                if (IsPortListening("127.0.0.1", PORT, 200)) {
                    try {
                        WebRequest req = WebRequest.Create(APP_URL + "/api/shutdown");
                        req.Method = "POST";
                        req.Timeout = 800;
                        using (req.GetResponse()) {}
                    } catch {}
                    Thread.Sleep(450);
                }

                Process serverProcess = null;

                // 3. Iniciar o servidor Node atualizado
                if (!IsPortListening("127.0.0.1", PORT, 200)) {
                    ProcessStartInfo serverPsi = new ProcessStartInfo {
                        FileName = nodeExe,
                        Arguments = "\"" + serverScript + "\"",
                        WorkingDirectory = serverDir,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true,
                        WindowStyle = ProcessWindowStyle.Hidden
                    };

                    serverProcess = new Process();
                    serverProcess.StartInfo = serverPsi;

                    try {
                        File.WriteAllText(logFile, string.Format("[{0}] Iniciando servidor MotionStudio Pro...\n", DateTime.Now));
                    } catch {}

                    serverProcess.OutputDataReceived += (s, e) => {
                        if (!string.IsNullOrEmpty(e.Data)) {
                            try { File.AppendAllText(logFile, "[OUT] " + e.Data + Environment.NewLine); } catch {}
                        }
                    };
                    serverProcess.ErrorDataReceived += (s, e) => {
                        if (!string.IsNullOrEmpty(e.Data)) {
                            try { File.AppendAllText(logFile, "[ERR] " + e.Data + Environment.NewLine); } catch {}
                        }
                    };

                    serverProcess.Start();
                    serverProcess.BeginOutputReadLine();
                    serverProcess.BeginErrorReadLine();

                    // Polling Ativo: aguarda a porta TCP aceitar conexões (até 12 segundos)
                    bool isReady = WaitForPortListening("127.0.0.1", PORT, 12000);
                    if (!isReady) {
                        try { if (!serverProcess.HasExited) serverProcess.Kill(); } catch {}
                        string logs = "";
                        try { if (File.Exists(logFile)) logs = "\n\nLogs do servidor:\n" + File.ReadAllText(logFile); } catch {}

                        MessageBox.Show(
                            "O servidor interno demorou para inicializar ou encontrou um erro." + logs,
                            "MotionStudio Pro - Erro de Inicialização",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return;
                    }

                    AppDomain.CurrentDomain.ProcessExit += (sender, e) => {
                        try {
                            if (serverProcess != null && !serverProcess.HasExited) {
                                serverProcess.Kill();
                            }
                        } catch {}
                    };
                }

                // 4. Abrir a janela do aplicativo em modo App nativo (Untitled UI)
                LaunchBrowserApp(APP_URL + "?v=" + DateTime.Now.Ticks);

                if (serverProcess != null) {
                    serverProcess.WaitForExit();
                }

            } catch (Exception ex) {
                MessageBox.Show(
                    "Ocorreu um erro ao inicializar o MotionStudio Pro:\n\n" + ex.Message,
                    "MotionStudio Pro",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        static string FindServerScript() {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string curDir = Directory.GetCurrentDirectory();

            string[] candidates = new string[] {
                Path.Combine(baseDir, "tools", "lottie-app", "server.js"),
                Path.Combine(curDir, "tools", "lottie-app", "server.js"),
                Path.Combine(baseDir, "server.js"),
                Path.Combine(curDir, "server.js")
            };

            foreach (var path in candidates) {
                if (File.Exists(path)) {
                    return Path.GetFullPath(path);
                }
            }
            return null;
        }

        static string FindNodeExecutable() {
            string[] directPaths = new string[] {
                @"C:\Program Files\nodejs\node.exe",
                @"C:\Program Files (x86)\nodejs\node.exe",
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Programs\nodejs\node.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), @"nvm\current\node.exe")
            };

            foreach (var p in directPaths) {
                if (File.Exists(p)) return p;
            }

            try {
                ProcessStartInfo psi = new ProcessStartInfo {
                    FileName = "where.exe",
                    Arguments = "node",
                    UseShellExecute = false,
                    RedirectStandardOutput = true,
                    CreateNoWindow = true
                };
                using (var proc = Process.Start(psi)) {
                    string output = proc.StandardOutput.ReadLine();
                    proc.WaitForExit();
                    if (!string.IsNullOrEmpty(output) && File.Exists(output.Trim())) {
                        return output.Trim();
                    }
                }
            } catch {}

            return "node.exe";
        }

        static bool IsPortListening(string host, int port, int timeoutMs) {
            try {
                using (var client = new TcpClient()) {
                    var result = client.BeginConnect(host, port, null, null);
                    bool success = result.AsyncWaitHandle.WaitOne(timeoutMs);
                    if (!success) return false;
                    client.EndConnect(result);
                    return true;
                }
            } catch {
                return false;
            }
        }

        static bool WaitForPortListening(string host, int port, int maxTimeoutMs) {
            int elapsed = 0;
            int step = 150;

            while (elapsed < maxTimeoutMs) {
                if (IsPortListening(host, port, 200)) {
                    Thread.Sleep(200);
                    return true;
                }
                Thread.Sleep(step);
                elapsed += step;
            }
            return false;
        }

        static void LaunchBrowserApp(string url) {
            string[] candidates = new string[] {
                @"C:\Program Files\Google\Chrome\Application\chrome.exe",
                @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Google\Chrome\Application\chrome.exe"),
                @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Microsoft\Edge\Application\msedge.exe"
            };

            string chosenBrowser = null;
            foreach (var b in candidates) {
                if (File.Exists(b)) {
                    chosenBrowser = b;
                    break;
                }
            }

            if (chosenBrowser != null) {
                ProcessStartInfo psi = new ProcessStartInfo {
                    FileName = chosenBrowser,
                    Arguments = "--app=" + url + " --window-size=1380,880",
                    UseShellExecute = false
                };
                try {
                    Process.Start(psi);
                    return;
                } catch {}
            }

            Process.Start(new ProcessStartInfo {
                FileName = url,
                UseShellExecute = true
            });
        }
    }
}
