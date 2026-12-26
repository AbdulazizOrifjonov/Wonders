// The site as a program for Windows: one file that installs itself and then shows the site in a window of its own with Microsoft's WebView2.
// Written for the C# compiler that every Windows carries (C# 5), see build.mjs.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Wonders")]
[assembly: AssemblyProduct("Wonders")]
[assembly: AssemblyDescription("Lug'at, mashqlar va AI ustoz")]
[assembly: AssemblyVersion("1.3.0.0")]

static class Texts {
  static readonly int I = Pick();
  static int Pick() {
    string ui = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName; if (ui == "ru") return 1; if (ui == "uz") return 0;
    try { return RegionInfo.CurrentRegion.TwoLetterISORegionName == "UZ" ? 0 : 2; } catch (ArgumentException) { return 2; }
  }
  static string T(params string[] all) { return all[I]; }
  public static readonly string Lead = T("Lug'at, mashqlar va AI ustoz kompyuteringizda, o'z oynasida.", "Словарь, упражнения и ИИ-учитель на вашем компьютере, в своём окне.", "The dictionary, the exercises and the AI teacher on your computer, in a window of their own."),
    Install = T("O'rnatish", "Установить", "Install"), JustOpen = T("O'rnatmasdan ochish", "Открыть без установки", "Open without installing"),
    Offline = T("Internet yo'q. Ulanishni tekshirib, qayta urinib ko'ring.", "Нет интернета. Проверьте соединение и попробуйте ещё раз.", "No internet. Check the connection and try again."), Again = T("Qayta urinish", "Повторить", "Try again"),
    NoEngine = T("Bu kompyuterda Microsoft WebView2 yo'q. Uni Microsoft saytidan o'rnatasizmi? «Yo'q» desangiz, Wonders brauzerda ochiladi.", "На этом компьютере нет Microsoft WebView2. Установить его с сайта Microsoft? Если нажать «Нет», Wonders откроется в браузере.", "Microsoft WebView2 is missing on this computer. Install it from Microsoft's site? With “No”, Wonders opens in the browser."),
    Remove = T("Wonders o'chirilsinmi?", "Удалить Wonders?", "Remove Wonders?"), RemoveData = T("Saqlangan so'zlar va natijalar ham o'chirilsinmi? «Yo'q» desangiz, ular qayta o'rnatganingizda joyida bo'ladi.", "Удалить и сохранённые слова и результаты? Если нажать «Нет», они останутся до следующей установки.", "Remove the saved words and results too? With “No”, they are still there when you install again."),
    Failed = T("O'rnatib bo'lmadi: ", "Не удалось установить: ", "Could not install: ");
}

static class Program {
  public const string Host = "wonders-sigma.vercel.app", Home = "https://" + Host + "/", Version = "1.3", Newest = Home + "app/Wonders-Setup.exe";
  static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
  public static readonly string Place = Path.Combine(Local, "Programs", "Wonders"), Data = Path.Combine(Local, "Wonders"), Installed = Path.Combine(Place, "Wonders.exe");
  static readonly string[] Links = { Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Wonders.lnk"), Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Wonders.lnk") };
  const string Key = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Wonders";
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr w);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int RegisterWindowMessage(string s);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr w, int m, IntPtr a, IntPtr b);
  [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int id);
  public static readonly int Show = RegisterWindowMessage("Wonders.Show");

  public static Stream Part(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(name); }
  static byte[] Bytes(string name) { using (Stream s = Part(name)) using (MemoryStream m = new MemoryStream()) { s.CopyTo(m); return m.ToArray(); } }

  [STAThread] static void Main(string[] args) {
    AppDomain.CurrentDomain.AssemblyResolve += delegate(object o, ResolveEventArgs e) { string n = new AssemblyName(e.Name).Name + ".dll"; return Array.IndexOf(Assembly.GetExecutingAssembly().GetManifestResourceNames(), n) < 0 ? null : Assembly.Load(Bytes(n)); };
    Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
    string first = args.Length > 0 ? args[0] : "";
    if (first == "--remove") { Remove(); return; }
    if (first == "--install") { try { Install(); } catch (Exception e) { Console.Error.WriteLine(e.Message); Environment.ExitCode = 1; } return; }
    if (first == "--update" && args.Length > 1) { Over(args[1], args.Length > 2); return; }
    bool here = string.Equals(Application.ExecutablePath, Installed, StringComparison.OrdinalIgnoreCase);
    if (!here && first != "--open") {
      using (Setup s = new Setup()) { DialogResult r = s.ShowDialog(); if (r == DialogResult.Yes) { AllowSetForegroundWindow(-1); Process.Start(Installed); return; } if (r != DialogResult.OK) return; }
    }
    bool alone; using (Mutex one = new Mutex(true, "Wonders.One", out alone)) {
      if (!alone) { AllowSetForegroundWindow(-1); PostMessage((IntPtr)0xffff, Show, IntPtr.Zero, IntPtr.Zero); return; } // it is open already: that window comes to the front
      Run();
    }
  }
  static void Run() {
    CoreWebView2Environment.SetLoaderDllFolderPath(Loader());
    string engine = null; try { engine = CoreWebView2Environment.GetAvailableBrowserVersionString(null); } catch (WebView2RuntimeNotFoundException) { }
    if (engine == null) { Process.Start(MessageBox.Show(Texts.NoEngine, "Wonders", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes ? "https://go.microsoft.com/fwlink/p/?LinkId=2124703" : Home); return; }
    Application.Run(new Window());
  }
  /** The part of WebView2 that is not .NET has to lie in a folder as a file. */
  static string Loader() {
    string kind = RuntimeKind(), dir = Path.Combine(Data, "lib", Version, kind), file = Path.Combine(dir, "WebView2Loader.dll"); byte[] want = Bytes("loader-" + kind + ".dll");
    if (!File.Exists(file) || new FileInfo(file).Length != want.Length) { Directory.CreateDirectory(dir); File.WriteAllBytes(file, want); }
    return dir;
  }
  static string RuntimeKind() { if (IntPtr.Size == 4) return "x86"; string a = Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE") ?? ""; return a.ToUpperInvariant() == "ARM64" ? "arm64" : "x64"; }

  public static void Install() {
    Directory.CreateDirectory(Place); File.Copy(Application.ExecutablePath, Installed, true); try { File.Delete(Installed + ":Zone.Identifier"); } catch (Exception) { /* nothing to delete */ }
    Type t = Type.GetTypeFromProgID("WScript.Shell"); dynamic shell = Activator.CreateInstance(t);
    foreach (string link in Links) { dynamic l = shell.CreateShortcut(link); l.TargetPath = Installed; l.WorkingDirectory = Place; l.IconLocation = Installed + ",0"; l.Description = "Wonders"; l.Save(); }
    using (RegistryKey k = Registry.CurrentUser.CreateSubKey(Key)) {
      k.SetValue("DisplayName", "Wonders"); k.SetValue("DisplayVersion", Version); k.SetValue("DisplayIcon", Installed); k.SetValue("Publisher", "Wonders"); k.SetValue("InstallLocation", Place); k.SetValue("URLInfoAbout", Home);
      k.SetValue("UninstallString", "\"" + Installed + "\" --remove"); k.SetValue("NoModify", 1); k.SetValue("NoRepair", 1); k.SetValue("EstimatedSize", (int)(new FileInfo(Installed).Length / 1024));
    }
  }
  /** A newer program puts itself in the place of the one that has just closed (Renewal). Windows lets go of its file a moment later than the window. */
  static void Over(string old, bool open) {
    try { using (Process p = Process.GetProcessById(int.Parse(old))) p.WaitForExit(20000); } catch (Exception) { /* it is gone already */ }
    for (int i = 0; ; i++) try { Install(); break; } catch (Exception) { if (i == 20) break; Thread.Sleep(500); }
    if (open && File.Exists(Installed)) { AllowSetForegroundWindow(-1); Process.Start(Installed); }
  }
  static void Remove() {
    if (MessageBox.Show(Texts.Remove, "Wonders", MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK) return;
    bool all = MessageBox.Show(Texts.RemoveData, "Wonders", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) == DialogResult.Yes;
    int me = Process.GetCurrentProcess().Id; foreach (Process p in Process.GetProcessesByName("Wonders")) try { if (p.Id != me && string.Equals(p.MainModule.FileName, Installed, StringComparison.OrdinalIgnoreCase)) { p.CloseMainWindow(); if (!p.WaitForExit(4000)) p.Kill(); } } catch (Exception) { /* it has closed by itself */ }
    foreach (string link in Links) try { File.Delete(link); } catch (IOException) { }
    Registry.CurrentUser.DeleteSubKeyTree(Key, false);
    string then = "rd /s /q \"" + Place + "\"" + (all ? " & rd /s /q \"" + Data + "\"" : ""); // a running program cannot delete its own file
    Process.Start(new ProcessStartInfo("cmd.exe", "/c ping -n 4 127.0.0.1 >nul & " + then) { CreateNoWindow = true, UseShellExecute = false, WorkingDirectory = Path.GetTempPath() });
  }
}

/** Shared looks: the sky of the site, its sign and its blue button. */
static class Look {
  public static readonly Icon Sign = new Icon(Program.Part("wonders.ico"));
  public static readonly Image Star = Image.FromStream(Program.Part("sign.png"));
  /** How far a movement has come after "at" seconds: the curves of the site, cubic-bezier(x1, y1, x2, y2). */
  public static float Ease(float[] c, float at) {
    if (at <= 0) return 0; if (at >= 1) return 1; float lo = 0, hi = 1, t = at;
    for (int i = 0; i < 18; i++) { t = (lo + hi) / 2; float x = 3 * (1 - t) * (1 - t) * t * c[0] + 3 * (1 - t) * t * t * c[2] + t * t * t; if (x < at) lo = t; else hi = t; }
    return 3 * (1 - t) * (1 - t) * t * c[1] + 3 * (1 - t) * t * t * c[3] + t * t * t;
  }
  static int Seen(float part) { return (int)(255 * Math.Max(0, Math.Min(1, part))); }
  static void Fill(Graphics g, PointF[] p, Color c, int seen, Color edge, float line) { if (seen == 0) return; using (SolidBrush b = new SolidBrush(Color.FromArgb(seen, c))) g.FillPolygon(b, p); if (line > 0) using (Pen pen = new Pen(Color.FromArgb(seen, edge), line)) { pen.LineJoin = LineJoin.Round; g.DrawPolygon(pen, p); } }
  /** The star "at" seconds after the opening began (lib/intro.ts), "n" pixels wide around the middle. */
  public static void Opening(Graphics g, float x, float y, float n, float at) {
    GraphicsState was = g.Save(); g.SmoothingMode = SmoothingMode.AntiAlias; g.PixelOffsetMode = PixelOffsetMode.HighQuality; g.TranslateTransform(x, y); g.ScaleTransform(n / 48, n / 48); GraphicsState mid = g.Save();
    float t = (at - Gem.RingAt) / Gem.RingLong, k = Ease(Gem.RingCurve, t), s = 0.55f + 0.45f * k; g.RotateTransform(-22.5f * (1 - k)); g.ScaleTransform(s, s); g.TranslateTransform(-24, -24); Fill(g, Gem.Rim, Gem.RimIn, Seen(t * 2), Gem.Edge, 0.9f); g.Restore(mid);
    for (int i = 0; i < Gem.Facets.Length; i++) {
      mid = g.Save(); t = (at - Gem.Wait[i]) / Gem.Fly; k = Ease(Gem.FlyCurve, t); s = 0.35f + 0.65f * k; float way = Gem.Way[i];
      g.RotateTransform(way - 110 * (1 - k)); g.TranslateTransform(0, -91 * (1 - k)); g.RotateTransform(40 * (1 - k) - way); g.ScaleTransform(s, s); g.TranslateTransform(-24, -24); Fill(g, Gem.Facets[i], Gem.Fill[i], Seen(t / 0.35f), Color.Empty, 0); g.Restore(mid);
    }
    t = (at - Gem.DiscAt) / Gem.DiscLong; k = Ease(Gem.TurnCurve, t); int seen = Seen(t / 0.4f); if (seen > 0) {
      s = 0.1f + 0.9f * k; g.RotateTransform(-200 * (1 - k)); g.ScaleTransform(s, s); g.TranslateTransform(-24, -24); RectangleF r = new RectangleF(24 - Gem.Radius, 24 - Gem.Radius, 2 * Gem.Radius, 2 * Gem.Radius);
      using (SolidBrush b = new SolidBrush(Color.FromArgb(seen, Gem.Disc))) g.FillEllipse(b, r); using (Pen p = new Pen(Color.FromArgb(seen, Gem.Ring), Gem.Line)) g.DrawEllipse(p, r); Fill(g, Gem.Letter, Gem.White, seen, Color.Empty, 0);
    }
    g.Restore(was);
  }
  public static void Sky(Graphics g, Rectangle r) { if (r.Width < 1 || r.Height < 1) return; using (LinearGradientBrush b = new LinearGradientBrush(r, Color.FromArgb(0xa4, 0xc3, 0xfb), Color.FromArgb(0xee, 0xf4, 0xff), 90f)) g.FillRectangle(b, r); }
}
class Blue : Button {
  bool over;
  public Blue(string text) { Text = text; FlatStyle = FlatStyle.Flat; FlatAppearance.BorderSize = 0; ForeColor = Color.White; Font = new Font("Segoe UI Semibold", 12.5f); Cursor = Cursors.Hand; SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.SupportsTransparentBackColor, true); BackColor = Color.Transparent; }
  protected override void OnMouseEnter(EventArgs e) { over = true; Invalidate(); base.OnMouseEnter(e); }
  protected override void OnMouseLeave(EventArgs e) { over = false; Invalidate(); base.OnMouseLeave(e); }
  static GraphicsPath Round(RectangleF r, float d) { GraphicsPath p = new GraphicsPath(); p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90); p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90); p.CloseFigure(); return p; }
  protected override void OnPaint(PaintEventArgs e) {
    base.OnPaintBackground(e); Graphics g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; float edge = Height * 0.08f, d = Height * 0.6f;
    using (GraphicsPath low = Round(new RectangleF(1, 1, Width - 2, Height - 2), d)) using (SolidBrush b = new SolidBrush(Color.FromArgb(0x0b, 0x3a, 0x9c))) g.FillPath(b, low);
    using (GraphicsPath top = Round(new RectangleF(1, 1, Width - 2, Height - 2 - edge), d)) using (SolidBrush b = new SolidBrush(over ? Color.FromArgb(0x24, 0x66, 0xe8) : Color.FromArgb(0x15, 0x54, 0xd1))) g.FillPath(b, top);
    if (Focused && ShowFocusCues) using (GraphicsPath ring = Round(new RectangleF(5, 5, Width - 10, Height - 10 - edge), d * 0.8f)) using (Pen p = new Pen(Color.White, 2)) g.DrawPath(p, ring);
    TextRenderer.DrawText(g, Text, Font, new Rectangle(0, 0, Width, (int)(Height - edge)), Color.White, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
  }
}

class Setup : Form {
  public Setup() {
    float z; using (Graphics g = CreateGraphics()) z = g.DpiX / 96f; Func<int, int> px = delegate(int n) { return (int)(n * z); };
    Text = "Wonders"; Icon = Look.Sign; ClientSize = new Size(px(440), px(500)); FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; StartPosition = FormStartPosition.CenterScreen; DoubleBuffered = true;
    PictureBox star = new PictureBox { Image = Look.Star, SizeMode = PictureBoxSizeMode.Zoom, BackColor = Color.Transparent, Bounds = new Rectangle(px(145), px(48), px(150), px(150)) };
    Label name = new Label { Text = "Wonders", Font = new Font("Segoe UI", 25f, FontStyle.Bold), ForeColor = Color.FromArgb(0x0a, 0x1b, 0x40), BackColor = Color.Transparent, TextAlign = ContentAlignment.MiddleCenter, Bounds = new Rectangle(0, px(212), px(440), px(54)) };
    Label lead = new Label { Text = Texts.Lead, Font = new Font("Segoe UI", 11.5f), ForeColor = Color.FromArgb(0x3f, 0x50, 0x78), BackColor = Color.Transparent, TextAlign = ContentAlignment.TopCenter, Bounds = new Rectangle(px(44), px(272), px(352), px(74)) };
    Blue go = new Blue(Texts.Install) { Bounds = new Rectangle(px(70), px(360), px(300), px(58)) };
    LinkLabel open = new LinkLabel { Text = Texts.JustOpen, Font = new Font("Segoe UI", 10.5f), LinkColor = Color.FromArgb(0x15, 0x54, 0xd1), BackColor = Color.Transparent, TextAlign = ContentAlignment.MiddleCenter, LinkBehavior = LinkBehavior.HoverUnderline, Bounds = new Rectangle(px(70), px(434), px(300), px(30)) };
    go.Click += delegate { go.Enabled = open.Enabled = false; Cursor = Cursors.WaitCursor; try { Program.Install(); DialogResult = DialogResult.Yes; } catch (Exception e) { Cursor = Cursors.Default; go.Enabled = open.Enabled = true; MessageBox.Show(Texts.Failed + e.Message, "Wonders", MessageBoxButtons.OK, MessageBoxIcon.Warning); } };
    open.LinkClicked += delegate { DialogResult = DialogResult.OK; };
    Controls.AddRange(new Control[] { go, open, star, name, lead }); AcceptButton = go;
  }
  protected override void OnPaintBackground(PaintEventArgs e) { Look.Sky(e.Graphics, ClientRectangle); }
}

class Window : Form {
  readonly WebView2 web = new WebView2(); readonly Cover cover = new Cover(); FormWindowState before; bool whole;
  static readonly string Memory = Path.Combine(Program.Data, "window.txt");
  readonly Renewal renewal;
  public Window() {
    renewal = new Renewal(this, delegate(string how, int share) { if (web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync("window.wondersRenew&&wondersRenew('" + how + "'," + share + ")"); }); FormClosed += delegate { renewal.Closed(); };
    Text = "Wonders"; Icon = Look.Sign; float z; using (Graphics g = CreateGraphics()) z = g.DpiX / 96f; Rectangle area = Screen.PrimaryScreen.WorkingArea;
    MinimumSize = new Size((int)(380 * z), (int)(520 * z)); Size = new Size(Math.Min((int)(1280 * z), area.Width), Math.Min((int)(820 * z), area.Height)); StartPosition = FormStartPosition.CenterScreen; Remembered();
    web.Dock = cover.Dock = DockStyle.Fill; web.DefaultBackgroundColor = Color.FromArgb(0xee, 0xf4, 0xff); Controls.Add(cover); Controls.Add(web); cover.BringToFront(); cover.Again += delegate { cover.Trouble(false); web.CoreWebView2.Navigate(Program.Home); };
    Load += async delegate { try { await Begin(); } catch (Exception e) { MessageBox.Show(e.Message, "Wonders", MessageBoxButtons.OK, MessageBoxIcon.Warning); Close(); } };
  }
  async Task Begin() {
    CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Data, "web"), new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required")); await web.EnsureCoreWebView2Async(env);
    CoreWebView2 core = web.CoreWebView2; CoreWebView2Settings s = core.Settings; s.UserAgent += " WondersApp/" + Program.Version; s.AreDevToolsEnabled = false; s.IsStatusBarEnabled = false; s.IsZoomControlEnabled = true; s.IsPasswordAutosaveEnabled = false; s.IsGeneralAutofillEnabled = false;
    core.PermissionRequested += delegate(object o, CoreWebView2PermissionRequestedEventArgs e) { bool sound = e.PermissionKind == CoreWebView2PermissionKind.Microphone || e.PermissionKind == CoreWebView2PermissionKind.Camera || e.PermissionKind == CoreWebView2PermissionKind.ClipboardRead; if (Ours(e.Uri) && sound) e.State = CoreWebView2PermissionState.Allow; }; // the page opens them only after a press
    core.NewWindowRequested += delegate(object o, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled = true; if (Ours(e.Uri)) core.Navigate(e.Uri); else Outside(e.Uri); };
    core.NavigationStarting += delegate(object o, CoreWebView2NavigationStartingEventArgs e) { if (Ours(e.Uri) || e.Uri.StartsWith("about:") || e.Uri.StartsWith("blob:" + Program.Home)) return; e.Cancel = true; Outside(e.Uri); };
    core.NavigationCompleted += delegate(object o, CoreWebView2NavigationCompletedEventArgs e) { if (e.IsSuccess || e.HttpStatusCode >= 400) cover.Finish(); else if (e.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled) cover.Trouble(true); };
    core.ContentLoading += delegate(object o, CoreWebView2ContentLoadingEventArgs e) { if (!e.IsErrorPage) cover.Finish(); };
    core.DocumentTitleChanged += delegate { Text = core.DocumentTitle.Contains("Wonders") ? core.DocumentTitle : "Wonders"; }; // the browser's own error page would show an address
    core.WebMessageReceived += delegate(object o, CoreWebView2WebMessageReceivedEventArgs e) { if (!Ours(e.Source)) return; string m; try { m = e.TryGetWebMessageAsString(); } catch (ArgumentException) { return; } if (m == "update") renewal.Press(); else if (m == "prepare") renewal.Prepare(); };
    core.ContainsFullScreenElementChanged += delegate { Whole(core.ContainsFullScreenElement); };
    core.ProcessFailed += delegate(object o, CoreWebView2ProcessFailedEventArgs e) { if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited || e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessUnresponsive) core.Reload(); else if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited) { Process.Start(Application.ExecutablePath, "--open"); Environment.Exit(0); } };
    core.Navigate(Program.Home);
  }
  static bool Ours(string s) { Uri u; return Uri.TryCreate(s, UriKind.Absolute, out u) && u.Scheme == "https" && u.Host == Program.Host; }
  /** Other sites, letters and Telegram open in their own programs. */
  static void Outside(string s) { Uri u; if (!Uri.TryCreate(s, UriKind.Absolute, out u) || Array.IndexOf(new[] { "https", "http", "mailto", "tel", "tg" }, u.Scheme) < 0) return; try { Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true }); } catch (Exception) { /* no program for it */ } }
  void Whole(bool on) { if (on == whole) return; whole = on; if (on) { before = WindowState; WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.None; WindowState = FormWindowState.Maximized; } else { FormBorderStyle = FormBorderStyle.Sizable; WindowState = before; } }
  void Remembered() {
    try { string[] n = File.ReadAllText(Memory).Split(' '); Rectangle r = new Rectangle(int.Parse(n[0]), int.Parse(n[1]), int.Parse(n[2]), int.Parse(n[3])); foreach (Screen s in Screen.AllScreens) if (Rectangle.Intersect(s.WorkingArea, r).Width > 200 && Rectangle.Intersect(s.WorkingArea, r).Height > 200) { StartPosition = FormStartPosition.Manual; Bounds = r; break; } if (n[4] == "1") WindowState = FormWindowState.Maximized; } catch (Exception) { /* the first time */ }
  }
  protected override void OnFormClosing(FormClosingEventArgs e) { if (!whole) try { Rectangle r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds; Directory.CreateDirectory(Program.Data); File.WriteAllText(Memory, string.Join(" ", r.X, r.Y, r.Width, r.Height, WindowState == FormWindowState.Maximized ? 1 : 0)); } catch (IOException) { } base.OnFormClosing(e); }
  protected override void WndProc(ref Message m) { if (m.Msg == Program.Show) { if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Activate(); } base.WndProc(ref m); }
}

/** The program renews itself: the newest one comes from the site and takes the place of this one when the window closes. Words and results lie in another folder and stay. */
class Renewal {
  readonly Window at; readonly Action<string, int> tell; bool busy, pressed; string ready;
  static readonly string File_ = Path.Combine(Program.Data, "next", "Wonders-Setup.exe");
  public Renewal(Window at, Action<string, int> tell) { this.at = at; this.tell = tell; }
  static bool Installed { get { return string.Equals(Application.ExecutablePath, Program.Installed, StringComparison.OrdinalIgnoreCase); } }
  /** The visitor pressed the button: the window closes and comes back new. */
  public void Press() { pressed = true; if (ready != null) { at.Close(); return; } tell("load", 0); Bring(); }
  /** There is something newer: it is fetched, and put in when the window is closed. */
  public void Prepare() { if (ready == null && Installed) Bring(); }
  async void Bring() {
    if (busy) return; busy = true; string got = null;
    try { ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12; Directory.CreateDirectory(Path.GetDirectoryName(File_)); using (WebClient web = new WebClient()) { web.DownloadProgressChanged += delegate(object o, DownloadProgressChangedEventArgs e) { if (pressed) tell("load", e.ProgressPercentage); }; await web.DownloadFileTaskAsync(Program.Newest, File_); } if (Newer(File_)) got = File_; }
    catch (Exception) { /* told below */ }
    busy = false; ready = got; if (!pressed) return; if (got == null) { pressed = false; tell("fail", 0); } else at.Close();
  }
  static bool Newer(string file) { FileVersionInfo v = FileVersionInfo.GetVersionInfo(file); Version new_, old; return v.ProductName == "Wonders" && Version.TryParse(v.FileVersion, out new_) && Version.TryParse(Program.Version, out old) && new_ > old; }
  /** The window has closed. */
  public void Closed() { if (ready == null) return; try { Process.Start(new ProcessStartInfo(ready, Installed ? "--update " + Process.GetCurrentProcess().Id + (pressed ? " open" : "") : "") { UseShellExecute = false }); } catch (Exception) { /* next time */ } }
}

/** What is seen until the page has come, and when it cannot come. */
class Cover : Panel {
  readonly Label text = new Label(); readonly Blue again = new Blue(Texts.Again); public event EventHandler Again; bool bad, ready;
  /** The opening: the star flies together and the name rises; then it breathes until the page is there. */
  readonly System.Windows.Forms.Timer tick = new System.Windows.Forms.Timer { Interval = 15 }; readonly Stopwatch since = new Stopwatch();
  public Cover() { DoubleBuffered = true; ResizeRedraw = true; text.Text = Texts.Offline; text.Font = new Font("Segoe UI", 13f); text.ForeColor = Color.FromArgb(0x0a, 0x1b, 0x40); text.BackColor = Color.Transparent; text.TextAlign = ContentAlignment.MiddleCenter; again.Click += delegate { if (Again != null) Again(this, EventArgs.Empty); }; Controls.Add(text); Controls.Add(again); Trouble(false); tick.Tick += delegate { if (ready && !bad && since.Elapsed.TotalSeconds >= Gem.Done) { tick.Stop(); Hide(); } else { if (bad && since.Elapsed.TotalSeconds > Gem.Done) tick.Stop(); Invalidate(false); } }; }
  /** Goes away as soon as the opening has been seen. */
  public void Finish() { if (bad) return; ready = true; if (!tick.Enabled) Hide(); }
  public void Trouble(bool on) { bad = on; ready = false; if (IsHandleCreated) tick.Start(); text.Visible = again.Visible = on; Show(); BringToFront(); PerformLayout(); Invalidate(); }
  protected override void OnLayout(LayoutEventArgs e) { base.OnLayout(e); int u = Font.Height, mid = Height / 2; text.Bounds = new Rectangle(u, mid + u * 3, Math.Max(1, Width - 2 * u), u * 4); again.Bounds = new Rectangle((Width - u * 15) / 2, mid + u * 8, u * 15, (int)(u * 3.4)); }
  protected override void OnPaintBackground(PaintEventArgs e) { Look.Sky(e.Graphics, ClientRectangle); int n = Font.Height * 10, y = Height / 2 - (bad ? n / 2 : n / 5); if (!since.IsRunning) { since.Start(); tick.Start(); }
    float at = (float)since.Elapsed.TotalSeconds, breath = at > Gem.Done ? 1 + 0.025f * (1 - (float)Math.Cos((at - Gem.Done) * 3.5)) : 1; Look.Opening(e.Graphics, Width / 2f, y, n * breath, at); if (bad) return;
    float rise = Look.Ease(Out, (at - 0.8f) / 0.42f); if (rise > 0) using (Font f = new Font("Segoe UI Black", Font.SizeInPoints * 3.2f)) using (SolidBrush b = new SolidBrush(Color.FromArgb((int)(255 * Math.Min(1, rise)), 0x0a, 0x1b, 0x40))) using (StringFormat s = new StringFormat { Alignment = StringAlignment.Center }) { e.Graphics.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAliasGridFit; e.Graphics.DrawString("Wonders", f, b, Width / 2f, y + n * 0.58f + n * 0.12f * (1 - rise), s); }
  }
  static readonly float[] Out = { 0.16f, 1f, 0.3f, 1f };
}
