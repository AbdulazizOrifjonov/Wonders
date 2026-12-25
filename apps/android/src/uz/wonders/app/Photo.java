package uz.wonders.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Lets the phone's camera write one picture into this app's own folder, and the page read it. Nobody else gets in: the address is lent for one picture. */
public final class Photo extends ContentProvider {
  private static File folder(Context c) { return new File(c.getCacheDir(), "photo"); }
  static Uri fresh(Context c) { return Uri.parse("content://" + c.getPackageName() + ".photo/" + System.currentTimeMillis() + ".jpg"); }
  /** Pictures of the last time are not needed any more. */
  static void clear(Context c) { File[] old = folder(c).listFiles(); if (old != null) for (File f : old) f.delete(); }
  private File file(Uri u) throws FileNotFoundException { String n = u.getLastPathSegment(); if (n == null || !n.matches("\\d+\\.jpg")) throw new FileNotFoundException(); return new File(folder(getContext()), n); }

  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { File f = file(u); f.getParentFile().mkdirs(); return ParcelFileDescriptor.open(f, ParcelFileDescriptor.parseMode(mode)); }
  @Override public Cursor query(Uri u, String[] what, String where, String[] args, String order) {
    String[] names = what == null ? new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE } : what; Object[] row = new Object[names.length];
    try { File f = file(u); for (int i = 0; i < row.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(names[i]) ? f.getName() : OpenableColumns.SIZE.equals(names[i]) ? (Object) f.length() : null; } catch (FileNotFoundException e) { return null; }
    MatrixCursor c = new MatrixCursor(names); c.addRow(row); return c;
  }
  @Override public String getType(Uri u) { return "image/jpeg"; }
  @Override public boolean onCreate() { return true; }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int update(Uri u, ContentValues v, String w, String[] a) { return 0; }
  @Override public int delete(Uri u, String w, String[] a) { return 0; }
}
