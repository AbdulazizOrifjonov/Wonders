package uz.wonders.app;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** The app renews itself. The newest APK comes from the site, and Android puts it over this one, because both carry the same signature: words and results stay.
    Pressed by the visitor, Android's own window asks once more. After the first time nobody has to press anything: from Android 12 on it happens while the app is out of sight. */
final class Renewal {
  /** What the page is told (lib/renew.ts): "load" with the share that has come, "ask" while Android's window is open, "fail", "off". */
  interface Page { void tell(String state, int share); }
  static final String KIND = "application/vnd.android.package-archive";
  private static final String DONE = "uz.wonders.app.DONE", REFUSED = "quiet.refused";
  private static final int CALM = 40_000, MOST = 40_000_000; // out of sight for so long: the visitor does something else
  private final Activity at; private final Page page; private final String from; private final Handler later = new Handler(Looper.getMainLooper());
  private boolean busy, pressed, asking, quiet; private File ready; private BroadcastReceiver ear;

  Renewal(Activity at, String from, Page page) { this.at = at; this.from = from; this.page = page; }

  /** The visitor pressed the button. */
  void press() { pressed = true; if (ready != null) { install(); return; } page.tell("load", 0); bring(); }
  /** There is something newer: it is fetched ahead, and put in later if this phone lets the app do so without asking. True when nobody has to press anything. */
  boolean prepare() { boolean alone = alone(); at.runOnUiThread(() -> { quiet = alone; if (ready == null) bring(); }); return alone; }
  private boolean alone() { return Build.VERSION.SDK_INT >= 31 && at.getPackageManager().canRequestPackageInstalls() && !at.getPreferences(Context.MODE_PRIVATE).getBoolean(REFUSED, false); }

  private void bring() {
    if (busy) return; busy = true;
    new Thread(() -> { File got = null; try { got = fetch(); } catch (IOException | RuntimeException e) { /* told below */ } File file = got;
      later.post(() -> { busy = false; ready = file; if (!pressed) return; if (file == null) { pressed = false; page.tell("fail", 0); } else install(); }); }, "renewal").start();
  }
  /** The file, once it is whole and really a newer Wonders. */
  private File fetch() throws IOException {
    File file = Photo.app(at), part = new File(file.getParentFile(), "next.apk"); file.getParentFile().mkdirs(); file.delete();
    HttpURLConnection web = (HttpURLConnection) new URL(from).openConnection(); web.setConnectTimeout(15_000); web.setReadTimeout(20_000); web.setUseCaches(false);
    try {
      if (web.getResponseCode() != 200) return null; int all = web.getContentLength(), had = 0, told = 0;
      try (InputStream in = web.getInputStream(); OutputStream out = new FileOutputStream(part)) {
        byte[] some = new byte[16_384]; for (int n; (n = in.read(some)) > 0; ) { out.write(some, 0, n); had += n; if (had > MOST) return null; int share = all > 0 ? (int) (100L * had / all) : 0; if (share >= told + 5) { told = share; later.post(() -> { if (pressed) page.tell("load", share); }); } }
      }
      if (all > 0 && had != all) return null;
    } finally { web.disconnect(); }
    PackageInfo p = at.getPackageManager().getPackageArchiveInfo(part.getPath(), 0);
    if (p == null || !at.getPackageName().equals(p.packageName) || code(p) <= mine()) { part.delete(); return null; }
    return part.renameTo(file) ? file : null;
  }
  private static long code(PackageInfo p) { return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode; }
  private long mine() { try { return code(at.getPackageManager().getPackageInfo(at.getPackageName(), 0)); } catch (PackageManager.NameNotFoundException e) { return 0; } }

  /** Android's own window for a new version. It also asks for the permission to install, the first time, and ends with a button that opens the app. */
  private void install() {
    pressed = false; asking = true; page.tell("ask", 100); at.getPreferences(Context.MODE_PRIVATE).edit().remove(REFUSED).apply();
    try { at.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(Photo.address(at, ready), KIND).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); }
    catch (ActivityNotFoundException | SecurityException e) { asking = false; page.tell("fail", 0); }
  }
  void seen() { later.removeCallbacks(alone); if (asking) { asking = false; page.tell("off", 0); } } // back without the new version: the button may be pressed again
  /** `idle`: nobody is choosing a file or answering a question in another window of the phone. */
  void hidden(boolean idle) { later.removeCallbacks(alone); if (idle && quiet && !asking && ready != null) later.postDelayed(alone, CALM); }
  void end() { later.removeCallbacksAndMessages(null); if (ear != null) { at.unregisterReceiver(ear); ear = null; } }

  private final Runnable alone = this::silently;
  /** Android ends the app and puts the new one in its place; at the next opening it is there. */
  private void silently() {
    if (Build.VERSION.SDK_INT < 31 || ready == null) return; quiet = false; PackageInstaller all = at.getPackageManager().getPackageInstaller(); int id = -1;
    try {
      PackageInstaller.SessionParams how = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); how.setAppPackageName(at.getPackageName()); how.setSize(ready.length()); how.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
      id = all.createSession(how); int mine = id; listen(all, mine);
      try (PackageInstaller.Session s = all.openSession(id)) {
        try (InputStream in = new FileInputStream(ready); OutputStream out = s.openWrite("wonders", 0, ready.length())) { byte[] some = new byte[65_536]; for (int n; (n = in.read(some)) > 0; ) out.write(some, 0, n); s.fsync(out); }
        s.commit(PendingIntent.getBroadcast(at, id, new Intent(DONE).setPackage(at.getPackageName()), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE).getIntentSender());
      }
    } catch (IOException | RuntimeException e) { if (id >= 0) drop(all, id); }
  }
  /** Reached only when the app was not replaced: this phone wants to ask after all, so from now on the button is shown. */
  private void listen(PackageInstaller all, int id) {
    if (ear != null) at.unregisterReceiver(ear);
    ear = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { if (i.getIntExtra(PackageInstaller.EXTRA_STATUS, 0) == PackageInstaller.STATUS_SUCCESS) return; at.getPreferences(Context.MODE_PRIVATE).edit().putBoolean(REFUSED, true).apply(); drop(all, id); } };
    if (Build.VERSION.SDK_INT >= 33) at.registerReceiver(ear, new IntentFilter(DONE), Context.RECEIVER_NOT_EXPORTED); else at.registerReceiver(ear, new IntentFilter(DONE));
  }
  private static void drop(PackageInstaller all, int id) { try { all.abandonSession(id); } catch (RuntimeException e) { /* it is over already */ } }
}
