package uz.wonders.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.atomic.AtomicLong;

/** Lends single files of this app to others: a picture that the phone's camera writes and the page reads, and the new version that Android installs (Renewal.java). Nobody else gets in: each address is lent for one use.
    A picture from the gallery is copied here first, because the page cannot open every kind (the HEIC of newer phones, RAW) and not every gallery says rightly how large a file is. */
public final class Photo extends ContentProvider {
  private static final String APP = "Wonders.apk"; private static final int SIDE = 3_000; private static final long MANY = 40_000_000; // points: more than the memory of a page can take
  private static final AtomicLong last = new AtomicLong();
  private static File folder(Context c) { return new File(c.getCacheDir(), "photo"); }
  static File app(Context c) { return new File(new File(c.getCacheDir(), "app"), APP); }
  static Uri address(Context c, File f) { return Uri.parse("content://" + c.getPackageName() + ".photo/" + f.getName()); }
  private static File next(Context c) { File f = new File(folder(c), last.updateAndGet(n -> Math.max(n + 1, System.currentTimeMillis())) + ".jpg"); f.getParentFile().mkdirs(); return f; }
  static Uri fresh(Context c) { return address(c, next(c)); }
  /** Pictures of the last time are not needed any more. */
  static void clear(Context c) { File[] old = folder(c).listFiles(); if (old != null) for (File f : old) f.delete(); }

  /** The picture as a file the page can surely open; the address as it came when nothing here can read it. Takes a while: not for the thread that draws. */
  static Uri plain(Context c, Uri u) {
    File f = next(c);
    try {
      BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; try (InputStream in = c.getContentResolver().openInputStream(u)) { BitmapFactory.decodeStream(in, null, o); }
      boolean known = o.outMimeType != null && o.outMimeType.matches("image/(jpeg|png|webp|gif)") && (long) o.outWidth * o.outHeight <= MANY;
      if (known || Build.VERSION.SDK_INT < 28) { copy(c, u, f); return address(c, f); }
      Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(c.getContentResolver(), u), (d, info, s) -> { int w = info.getSize().getWidth(), h = info.getSize().getHeight(), n = 1; while (Math.max(w, h) / n > SIDE) n++; d.setTargetSampleSize(n); d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE); });
      try (OutputStream out = new FileOutputStream(f)) { b.compress(Bitmap.CompressFormat.JPEG, 92, out); } b.recycle(); return address(c, f);
    } catch (IOException | RuntimeException | OutOfMemoryError e) { try { copy(c, u, f); return address(c, f); } catch (IOException | RuntimeException again) { return u; } }
  }
  private static void copy(Context c, Uri u, File f) throws IOException { try (InputStream in = c.getContentResolver().openInputStream(u); OutputStream out = new FileOutputStream(f)) { if (in == null) throw new FileNotFoundException(); byte[] some = new byte[65_536]; for (int n; (n = in.read(some)) > 0; ) out.write(some, 0, n); } }

  private File file(Uri u) throws FileNotFoundException { String n = u.getLastPathSegment(); if (APP.equals(n)) return app(getContext()); if (n == null || !n.matches("\\d+\\.jpg")) throw new FileNotFoundException(); return new File(folder(getContext()), n); }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { File f = file(u); f.getParentFile().mkdirs(); return ParcelFileDescriptor.open(f, ParcelFileDescriptor.parseMode(APP.equals(f.getName()) ? "r" : mode)); }
  @Override public Cursor query(Uri u, String[] what, String where, String[] args, String order) {
    String[] names = what == null ? new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE } : what; Object[] row = new Object[names.length];
    try { File f = file(u); for (int i = 0; i < row.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(names[i]) ? f.getName() : OpenableColumns.SIZE.equals(names[i]) ? (Object) f.length() : null; } catch (FileNotFoundException e) { return null; }
    MatrixCursor c = new MatrixCursor(names); c.addRow(row); return c;
  }
  @Override public String getType(Uri u) { return APP.equals(u.getLastPathSegment()) ? Renewal.KIND : "image/jpeg"; }
  @Override public boolean onCreate() { return true; }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int update(Uri u, ContentValues v, String w, String[] a) { return 0; }
  @Override public int delete(Uri u, String w, String[] a) { return 0; }
}
