package uz.wonders.app;

import android.Manifest;
import android.animation.Keyframe;
import android.animation.ObjectAnimator;
import android.animation.PropertyValuesHolder;
import android.animation.ValueAnimator;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.Animatable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup.LayoutParams;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.animation.DecelerateInterpolator;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The site in a window of its own: the whole screen, the microphone, the camera, files, sharing, the "back" key and a friendly page without internet.
    What is new on the site is new here at once; the app itself changes only when something in this file does. */
public final class MainActivity extends Activity {
  private static final String HOST = "wonders-sigma.vercel.app", HOME = "https://" + HOST + "/";
  private static final int FILES = 1, ALLOW = 2, PHOTO = 3, SAVE = 4, OLDEST = 111; // the site's styles need Chromium 111
  private final Handler later = new Handler(Looper.getMainLooper());
  private FrameLayout root; private WebView web; private LinearLayout cover; private ImageView sign; private TextView name, title, more; private ObjectAnimator breath; private Button again;
  private ValueCallback<Uri[]> files; private boolean pictures; private Renewal renewal; private PermissionRequest asked; private Uri photo; private String saving; private boolean failed, begun; private long when, opened;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    root = new FrameLayout(this); setContentView(root); root.setBackgroundColor(Color.TRANSPARENT);
    Photo.clear(this); renewal = new Renewal(this, getString(R.string.newest), (how, share) -> { if (web != null) web.evaluateJavascript("window.wondersRenew&&wondersRenew('" + how + "'," + share + ")", null); }); wide(); cover();
    if (Build.VERSION.SDK_INT >= 31) { getSplashScreen().setOnExitAnimationListener(v -> { v.remove(); begin(); }); root.post(() -> later.postDelayed(this::begin, 900)); } else root.post(this::begin); // the star waits until the phone's own start screen is gone, or it would fly behind it; when there is none, nobody says so
    if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
  }
  /** First the star, then the page. Making a page keeps this thread busy for a while; the star flies on by itself, on the thread that draws, once two pictures of it have been handed over. */
  private void begin() {
    if (begun || isDestroyed()) return; begun = true; open();
    root.postOnAnimation(() -> root.postOnAnimation(() -> root.post(() -> { if (isDestroyed()) return; page(); tooOld(); web.loadUrl(wanted(getIntent())); })));
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); if (web != null && i.getData() != null) web.loadUrl(wanted(i)); }
  /** The address a link brought, but only one of this site. */
  private static String wanted(Intent i) { Uri u = i == null ? null : i.getData(); return ours(u) ? u.toString() : HOME; }
  private static boolean ours(Uri u) { return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()); }

  /** The whole screen. Bars called in with a swipe go away again by themselves, and the "back" gesture works while they are hidden. */
  private void wide() {
    if (Build.VERSION.SDK_INT < 30) return; // older phones keep their status bar, otherwise the keyboard would cover the text field
    WindowManager.LayoutParams look = getWindow().getAttributes(); look.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS; getWindow().setAttributes(look);
    getWindow().setDecorFitsSystemWindows(false); hideBars();
    root.setOnApplyWindowInsetsListener((v, in) -> {
      v.setPadding(0, 0, 0, in.getInsets(WindowInsets.Type.ime()).bottom); // the page gives way to the keyboard
      if (in.isVisible(WindowInsets.Type.systemBars()) && !in.isVisible(WindowInsets.Type.ime())) { later.removeCallbacks(this::hideBars); later.postDelayed(this::hideBars, 2500); }
      return in;
    });
  }
  private void hideBars() {
    if (Build.VERSION.SDK_INT < 30) return; WindowInsetsController c = getWindow().getInsetsController(); if (c == null) return;
    c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_DEFAULT); c.hide(WindowInsets.Type.systemBars());
  }
  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) hideBars(); }

  private int dp(float n) { return Math.round(n * getResources().getDisplayMetrics().density); }
  /** What is seen until the page has been drawn, and when it cannot come. */
  private void cover() {
    cover = new LinearLayout(this); cover.setOrientation(LinearLayout.VERTICAL); cover.setGravity(Gravity.CENTER); cover.setBackgroundResource(R.drawable.sky); cover.setPadding(dp(28), dp(28), dp(28), dp(28)); cover.setClickable(true);
    sign = new ImageView(this); sign.setImageResource(R.drawable.opening); LinearLayout.LayoutParams s = new LinearLayout.LayoutParams(dp(320), dp(320)); s.bottomMargin = dp(-48); cover.addView(sign, s); // the star has room around it, where its facets come flying
    name = text(40, 0xff0a1b40); name.setText(R.string.name); name.setTypeface(Typeface.create("sans-serif-black", Typeface.NORMAL)); name.setAlpha(0);
    title = text(22, 0xff0a1b40); more = text(16, 0xff4d5f88);
    again = new Button(this); again.setText(R.string.again); again.setTextColor(Color.WHITE); again.setTextSize(17); again.setAllCaps(false); again.setBackgroundResource(R.drawable.button); again.setPadding(dp(28), 0, dp(28), 0); again.setOnClickListener(v -> retry());
    LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(LayoutParams.WRAP_CONTENT, dp(54)); p.topMargin = dp(22); cover.addView(again, p);
    title.setText(R.string.offline); more.setText(R.string.offline_more); trouble(false); root.addView(cover, new FrameLayout.LayoutParams(-1, -1));
  }
  private TextView text(int size, int colour) { TextView t = new TextView(this); t.setTextSize(size); t.setTextColor(colour); t.setGravity(Gravity.CENTER); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2); p.topMargin = dp(8); cover.addView(t, p); return t; }
  private void trouble(boolean on) { failed = on; int show = on ? View.VISIBLE : View.GONE; name.setVisibility(on ? View.GONE : View.VISIBLE); title.setVisibility(show); more.setVisibility(show); again.setVisibility(show); if (on) uncover(false); }
  /** The opening: the facets of the star fly together, the letter turns in and the name rises. Afterwards the star beats until the page is there. */
  private void open() {
    int long_ = getResources().getInteger(R.integer.opening); opened = SystemClock.uptimeMillis() + long_; if (sign.getDrawable() instanceof Animatable) ((Animatable) sign.getDrawable()).start();
    name.setTranslationY(dp(26)); name.animate().alpha(1).translationY(0).setStartDelay(800).setDuration(420).setInterpolator(new DecelerateInterpolator(2));
    breath = ObjectAnimator.ofPropertyValuesHolder(sign, beat(View.SCALE_X), beat(View.SCALE_Y)); breath.setDuration(2000); breath.setStartDelay(long_ + 300); breath.setRepeatCount(ValueAnimator.INFINITE); breath.start();
  }
  /** One beat, then rest: a star that moves all the time takes the strength of a weak phone away from the page that is being made (it came 3 seconds later on a phone without a graphics chip). */
  private static PropertyValuesHolder beat(android.util.Property<View, Float> size) { return PropertyValuesHolder.ofKeyframe(size, Keyframe.ofFloat(0, 1), Keyframe.ofFloat(.16f, 1.06f), Keyframe.ofFloat(.36f, 1), Keyframe.ofFloat(1, 1)); }
  /** Lays the cover over the page again, or takes it away once the opening has been seen: the star comes nearer and the page is behind it. */
  private void uncover(boolean away) {
    later.removeCallbacks(leave); if (away) { later.postDelayed(leave, Math.max(0, opened - SystemClock.uptimeMillis())); return; }
    cover.animate().cancel(); sign.animate().cancel(); cover.setAlpha(1); sign.setScaleX(1); sign.setScaleY(1); cover.setVisibility(View.VISIBLE); if (breath != null && !breath.isStarted()) breath.start();
  }
  private final Runnable leave = () -> { if (failed) return; if (breath != null) breath.cancel(); sign.animate().scaleX(1.5f).scaleY(1.5f).setStartDelay(0).setDuration(300); cover.animate().alpha(0).setDuration(300).withEndAction(() -> { cover.setVisibility(View.GONE); reportFullyDrawn(); }); };
  private void retry() { trouble(false); String at = web.getUrl(); web.loadUrl(ours(at == null ? null : Uri.parse(at)) ? at : HOME); }

  private void page() {
    if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true); // only the copies for trying things out (build.mjs)
    web = new WebView(this); web.setBackgroundColor(Color.TRANSPARENT); web.setOverScrollMode(View.OVER_SCROLL_NEVER); root.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setSupportZoom(false);
    s.setUserAgentString(s.getUserAgentString() + " WondersApp/" + version());
    web.addJavascriptInterface(new Phone(), "WondersPhone");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { if (ours(r.getUrl())) return false; if (r.isForMainFrame()) outside(r.getUrl()); return r.isForMainFrame(); }
      @Override public void onPageCommitVisible(WebView v, String url) { awake(false); if (!failed) uncover(true); }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) trouble(true); }
      /** The phone ran out of memory and closed the page: it is opened again instead of the whole app falling. */
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { String at = v.getUrl(); root.removeView(v); v.destroy(); trouble(false); uncover(false); page(); web.loadUrl(ours(at == null ? null : Uri.parse(at)) ? at : HOME); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest r) { runOnUiThread(() -> allow(r)); }
      @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (r == asked) asked = null; }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams how) {
        if (files != null) files.onReceiveValue(null); files = done; pictures = false;
        if (how.isCaptureEnabled()) { if (may(Manifest.permission.CAMERA)) camera(); else ask(PHOTO, Manifest.permission.CAMERA); return true; }
        Intent i = how.createIntent(); pictures = i.getType() != null && i.getType().startsWith("image/"); if (!pictures) i.setType("*/*"); // phones do not agree on what a .json file is
        return open(i, FILES);
      }
    });
  }
  private String version() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return "1"; } }
  /** Another site, a letter or Telegram opens in its own app. */
  private void outside(Uri u) {
    String s = u.getScheme() == null ? "" : u.getScheme(); if (!s.matches("https?|mailto|tel|tg|geo")) return;
    try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException e) { /* nothing on this phone can open it */ }
  }

  private boolean may(String permission) { return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED; }
  /** Another app does a part of the work: false when this phone has none for it. */
  private boolean open(Intent i, int code) { try { startActivityForResult(i, code); return true; } catch (ActivityNotFoundException e) { give(null); return false; } }
  private void give(Uri[] got) { if (files != null) files.onReceiveValue(got); files = null; }
  /** "Take a picture" opens the phone's own camera, and its picture goes to the page. */
  private void camera() {
    photo = Photo.fresh(this); Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photo).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
    i.setClipData(ClipData.newRawUri("", photo)); open(i, PHOTO);
  }

  /** The page asks for the microphone or the camera: the phone's own question comes first. */
  private void allow(PermissionRequest r) {
    if (!ours(r.getOrigin())) { r.deny(); return; }
    List<String> need = new ArrayList<>(); for (String x : r.getResources()) { String p = permission(x); if (p == null) { r.deny(); return; } if (!may(p)) need.add(p); }
    if (need.isEmpty()) { r.grant(r.getResources()); return; }
    if (asked != null) asked.deny(); asked = r; ask(ALLOW, need.toArray(new String[0]));
  }
  private void ask(int code, String... need) { when = SystemClock.uptimeMillis(); requestPermissions(need, code); }
  private static String permission(String x) { return PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x) ? Manifest.permission.RECORD_AUDIO : PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x) ? Manifest.permission.CAMERA : null; }
  @Override public void onRequestPermissionsResult(int code, String[] names, int[] got) {
    boolean all = got.length > 0; for (int g : got) all &= g == PackageManager.PERMISSION_GRANTED;
    if (!all && SystemClock.uptimeMillis() - when < 600) /* the phone said no without asking anybody: only its settings help now */ Toast.makeText(this, R.string.denied, Toast.LENGTH_LONG).show();
    if (code == PHOTO) { if (all) camera(); else give(null); return; }
    PermissionRequest r = asked; asked = null; if (r == null) return; if (all) r.grant(r.getResources()); else r.deny();
  }
  @Override protected void onActivityResult(int code, int result, Intent data) {
    boolean ok = result == RESULT_OK;
    if (code == FILES) { Uri[] got = ok ? chosen(data) : null; if (got == null || !pictures) give(got); else readable(got); } else if (code == PHOTO) give(ok && photo != null ? new Uri[] { photo } : null);
    else if (code == SAVE) { String text = saving; saving = null; if (ok && text != null && data != null && data.getData() != null) write(data.getData(), text); }
  }
  private void write(Uri to, String text) { try (OutputStream o = getContentResolver().openOutputStream(to, "wt")) { if (o != null) o.write(text.getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { Toast.makeText(this, e.getMessage(), Toast.LENGTH_LONG).show(); } }
  /** Any picture the phone itself can open is good (Photo.java). */
  private void readable(Uri[] got) {
    ValueCallback<Uri[]> to = files; files = null; if (to == null) return;
    new Thread(() -> { for (int i = 0; i < got.length; i++) got[i] = Photo.plain(this, got[i]); runOnUiThread(() -> to.onReceiveValue(got)); }, "pictures").start();
  }
  private static Uri[] chosen(Intent d) {
    if (d == null) return null; if (d.getClipData() == null) return d.getData() == null ? null : new Uri[] { d.getData() };
    Uri[] all = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < all.length; i++) all[i] = d.getClipData().getItemAt(i).getUri(); return all;
  }

  private void awake(boolean on) { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }
  // The phone's own voices, for the time without internet: a page inside an app has no speech of its own. The engine starts when the page asks for the list.
  private TextToSpeech mouth; private volatile String voices = "";
  private void listVoices() {
    if (mouth != null) return;
    mouth = new TextToSpeech(this, ok -> runOnUiThread(() -> {
      if (mouth == null) return; if (ok != TextToSpeech.SUCCESS) { voices = "[]"; return; }
      mouth.setOnUtteranceProgressListener(new UtteranceProgressListener() {
        @Override public void onStart(String id) { spoke(id, "start", 0); }
        @Override public void onDone(String id) { spoke(id, "end", 0); }
        @Override public void onError(String id) { spoke(id, "error", 0); }
        @Override public void onRangeStart(String id, int from, int to, int frame) { spoke(id, "at", from); }
      });
      JSONArray list = new JSONArray(); Set<Voice> all = null; try { all = mouth.getVoices(); } catch (RuntimeException e) { /* some engines have no list */ }
      if (all != null) for (Voice v : all) if (v.getFeatures() == null || !v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) try { list.put(new JSONObject().put("name", v.getName()).put("lang", v.getLocale().toLanguageTag()).put("localService", !v.isNetworkConnectionRequired())); } catch (JSONException e) { /* a voice without a name */ }
      voices = list.toString();
    }));
  }
  private void spoke(String id, String what, int at) { if (id.matches("\\d+")) runOnUiThread(() -> web.evaluateJavascript("window.wondersSpoke&&wondersSpoke('" + id + "','" + what + "'," + at + ")", null)); }
  private void say(String id, String text, String voice, String lang, float rate, float pitch) {
    if (mouth == null) { spoke(id, "error", 0); return; } boolean found = false;
    try { Set<Voice> all = mouth.getVoices(); if (all != null) for (Voice v : all) if (v.getName().equals(voice)) { found = mouth.setVoice(v) == TextToSpeech.SUCCESS; break; } } catch (RuntimeException e) { /* the language alone, then */ }
    if (!found && mouth.setLanguage(Locale.forLanguageTag(lang)) < TextToSpeech.LANG_AVAILABLE) { spoke(id, "error", 0); return; }
    mouth.setSpeechRate(rate); mouth.setPitch(pitch); if (mouth.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) spoke(id, "error", 0);
  }

  /** What the page may ask of the phone: only these things (lib/phone.ts). */
  private final class Phone {
    @JavascriptInterface public void share(String text, String url) { runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, (text + " " + url).trim()), null))); }
    /** A copy of the visitor's words and results, put where they choose. */
    @JavascriptInterface public void save(String name, String text) { runOnUiThread(() -> { saving = text; open(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE); }); }
    /** The screen does not go dark in the middle of a talk. */
    @JavascriptInterface public void awake(boolean on) { runOnUiThread(() -> MainActivity.this.awake(on)); }
    /** The voices as a list, or nothing while the phone is still making them ready. */
    @JavascriptInterface public String voices() { runOnUiThread(MainActivity.this::listVoices); return voices; }
    @JavascriptInterface public void say(String id, String text, String voice, String lang, float rate, float pitch) { runOnUiThread(() -> MainActivity.this.say(id, text, voice, lang, rate, pitch)); }
    /** A newer version of this app: the first puts it in at once, the second as soon as nobody is looking, if this phone allows that (true). */
    @JavascriptInterface public void update() { runOnUiThread(() -> renewal.press()); }
    @JavascriptInterface public boolean prepare() { return renewal.prepare(); }
    @JavascriptInterface public void hush() { runOnUiThread(() -> { if (mouth != null) mouth.stop(); }); }
  }

  /** Android takes the version of the page's engine from a separate app, which some phones never update. */
  private void tooOld() {
    PackageInfo p = WebView.getCurrentWebViewPackage(); if (p == null || p.versionName == null) return;
    try { if (Integer.parseInt(p.versionName.split("\\.")[0]) >= OLDEST) return; } catch (NumberFormatException e) { return; }
    new AlertDialog.Builder(this).setMessage(R.string.old).setPositiveButton(R.string.update, (d, w) -> outside(Uri.parse("https://play.google.com/store/apps/details?id=" + p.packageName))).setNegativeButton(R.string.later, null).show();
  }

  /** The "back" of the phone first closes a window of the page, as it does in a browser, and only then leaves the page. */
  private void back() {
    if (web == null || failed) { leave(); return; }
    boolean[] told = { false }; Runnable slow = () -> { if (!told[0]) { told[0] = true; leave(); } }; later.postDelayed(slow, 500); // the page is busy: no answer
    web.evaluateJavascript("(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();if(!d)return 0;if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return 1})()", v -> { if (told[0]) return; told[0] = true; later.removeCallbacks(slow); if (!"1".equals(v)) leave(); });
  }
  private void leave() { if (web != null && web.canGoBack() && !failed) web.goBack(); else moveTaskToBack(true); }
  @Override public void onBackPressed() { back(); }
  @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); renewal.seen(); if (web != null) web.onResume(); }
  @Override protected void onStop() { renewal.hidden(files == null && saving == null && asked == null); super.onStop(); }
  @Override protected void onDestroy() { renewal.end(); if (mouth != null) { mouth.shutdown(); mouth = null; } later.removeCallbacksAndMessages(null); if (breath != null) breath.cancel(); if (web != null) { root.removeView(web); web.destroy(); } super.onDestroy(); }
}
