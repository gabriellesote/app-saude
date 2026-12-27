// /home/user/app-saude/src/br/gabi/saude/ApkProvider.java
package br.gabi.saude;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/**
 * Entrega ao instalador do Android, e só a ele, o APK baixado na atualização.
 * Serve um único arquivo e apenas para leitura.
 */
public class ApkProvider extends ContentProvider {
    static final String AUTHORITY = "br.gabi.saude.atualizacao";
    static final String NAME = "jabu-saude.apk";

    static Uri uri() { return Uri.parse("content://" + AUTHORITY + "/" + NAME); }

    private File file() { return Updater.apkFile(getContext()); }

    @Override public boolean onCreate() { return true; }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!NAME.equals(uri.getLastPathSegment()) || !"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri uri) { return "application/vnd.android.package-archive"; }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] args, String sort) {
        MatrixCursor c = new MatrixCursor(new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE });
        File f = file();
        if (f.exists()) c.addRow(new Object[] { NAME, f.length() });
        return c;
    }

    @Override public Uri insert(Uri uri, ContentValues v) { return null; }
    @Override public int delete(Uri uri, String s, String[] a) { return 0; }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { return 0; }
}
