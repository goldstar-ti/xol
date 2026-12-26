package com.goldstarti.wmstudio;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The shell round the page in assets/index.html: file pickers, the hand-over to WM Keyboard, and where the real keyboard is.
 * No lambdas in this file. The dex tool used by build.sh does not rewrite them, and Android cannot run them as they are.
 */
public final class MainActivity extends Activity {
    private static final String KEYBOARD = "com.wasimaster.wmkeyboard", CLAUDE = "com.anthropic.claude", EXPORT = "wm-keyboard-export.json";
    private static final int OPEN = 1, FOLDER = 2, SAVE = 3, PICTURE = 4, SIDE = 1600, LIMIT = 64 * 1024 * 1024;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Map<String, String> texts = new ConcurrentHashMap<>();
    private final AtomicInteger ids = new AtomicInteger();
    private final List<String> waiting = new ArrayList<>();
    private WebView web;
    private boolean ready;
    private float density = 1;
    private volatile int top, bottom;
    private volatile String toSave;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        density = getResources().getDisplayMetrics().density;
        getWindow().setDecorFitsSystemWindows(false);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);   // the drawn keyboard must stay the size of the real one
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }   // one page, no way off it
        });
        web.addJavascriptInterface(new Page(), "Android");
        FrameLayout root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                Insets bars = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()), ime = in.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, 0, bars.right, 0);   // held sideways, the camera and the buttons are at the ends
                top = Math.round(bars.top / density);
                bottom = Math.round(bars.bottom / density);
                tell("bars", top + "," + bottom);
                tell("ime", String.valueOf(Math.round(ime.bottom / density)));
                return WindowInsets.CONSUMED;   // the page moves itself, so the web view must not shrink as well
            }
        });
        setContentView(root);
        WindowInsetsController c = getWindow().getInsetsController();
        int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        if (c != null) c.setSystemBarsAppearance(light, light);
        web.loadUrl("file:///android_asset/index.html");
        if (state == null) take(getIntent());
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); take(i); }
    @Override protected void onDestroy() { if (web != null) web.destroy(); super.onDestroy(); }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.studio.back()", new ValueCallback<String>() {
            @Override public void onReceiveValue(String used) { if (!"true".equals(used)) moveTaskToBack(true); }
        });
    }

    /** A file another app opened with, or shared to, this one. */
    @SuppressWarnings("deprecation")
    private void take(Intent i) {
        if (i == null) return;
        Uri u = Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData() : Intent.ACTION_SEND.equals(i.getAction()) ? (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM) : null;
        if (u != null && "content".equals(u.getScheme())) read(u, nameOf(u));
    }

    /** Runs window.studio.on(event, arg) in the page, or keeps it until the page says it is up. */
    private void tell(final String event, final String arg) {
        main.post(new Runnable() { @Override public void run() {
            String js = "window.studio.on(" + JSONObject.quote(event) + "," + JSONObject.quote(arg) + ")";
            if (ready) web.evaluateJavascript(js, null); else waiting.add(js);
        } });
    }

    private void read(final Uri u, final String name) {
        new Thread() { @Override public void run() {
            try (InputStream in = getContentResolver().openInputStream(u)) { hand(name, text(in)); }
            catch (IOException | RuntimeException e) { tell("error", "That file could not be read."); }
        } }.start();
    }
    private void picture(final Uri u) {
        new Thread() { @Override public void run() {
            try {
                Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), u), new ImageDecoder.OnHeaderDecodedListener() {
                    @Override public void onHeaderDecoded(ImageDecoder d, ImageDecoder.ImageInfo i, ImageDecoder.Source s) {
                        int w = i.getSize().getWidth(), h = i.getSize().getHeight(); float k = Math.min(1f, (float) SIDE / Math.max(w, h));
                        d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE); d.setTargetSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
                    }
                });
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                b.compress(Bitmap.CompressFormat.JPEG, 90, out); b.recycle();
                String id = String.valueOf(ids.incrementAndGet());
                texts.put(id, "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
                tell("picture", id);
            } catch (IOException | RuntimeException e) { tell("error", "That picture could not be read. Try another."); }
        } }.start();
    }
    private void hand(String name, String text) {
        String id = String.valueOf(ids.incrementAndGet());
        texts.put(id, text);
        try { tell("file", new JSONObject().put("id", id).put("name", name).toString()); } catch (JSONException e) { texts.remove(id); }
    }
    private static String text(InputStream in) throws IOException {
        if (in == null) throw new IOException("no stream");
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[65536];
        for (int n; (n = in.read(b)) > 0; ) { out.write(b, 0, n); if (out.size() > LIMIT) throw new IOException("too big"); }
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }
    private static void write(File f, String text) throws IOException {
        File tmp = new File(f.getPath() + ".tmp");
        try (OutputStream o = new FileOutputStream(tmp)) { o.write(text.getBytes(StandardCharsets.UTF_8)); }
        if (!tmp.renameTo(f)) throw new IOException("rename");
    }
    private String nameOf(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (RuntimeException e) { /* some apps answer no questions about their files */ }
        return "file.json";
    }

    private void request(Intent i, int code) {
        try { startActivityForResult(i, code); } catch (RuntimeException e) { tell("error", "This phone has no file picker for that."); }
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        final Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        if (u == null) return;
        if (code == OPEN) read(u, nameOf(u));
        if (code == PICTURE) picture(u);
        if (code == FOLDER) {
            getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getPreferences(MODE_PRIVATE).edit().putString("folder", u.toString()).apply();
            tell("folder", "");
        }
        if (code == SAVE) {
            final String text = toSave;
            if (text == null) return;
            new Thread() { @Override public void run() {
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(text.getBytes(StandardCharsets.UTF_8)); tell("error", "Saved"); }
                catch (IOException | RuntimeException e) { tell("error", "The file could not be saved."); }
            } }.start();
        }
    }

    // ---- one-tap refresh: ask WM Keyboard to export, then read the file it writes in the shared folder
    private Uri folder() { String s = getPreferences(MODE_PRIVATE).getString("folder", null); return s == null ? null : Uri.parse(s); }
    private static final class Found { Uri uri; long at; long size; }
    private Found export() {
        Uri tree = folder();
        if (tree == null) return null;
        Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
        String[] cols = { DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_LAST_MODIFIED, DocumentsContract.Document.COLUMN_SIZE };
        Found best = null;
        try (Cursor c = getContentResolver().query(kids, cols, null, null, null)) {
            while (c != null && c.moveToNext()) {
                if (!EXPORT.equals(c.getString(1)) || (best != null && best.at >= c.getLong(2))) continue;
                best = new Found();
                best.uri = DocumentsContract.buildDocumentUriUsingTree(tree, c.getString(0));
                best.at = c.getLong(2);
                best.size = c.getLong(3);
            }
        }
        return best;
    }
    private void refresh() {
        final Found before;
        try { before = export(); } catch (RuntimeException e) { tell("error", "That folder is gone. Choose it again."); return; }
        Intent i = new Intent(KEYBOARD + ".action.EXPORT_DATA").setPackage(KEYBOARD).putExtra("sections", "settings");
        sendOrderedBroadcast(i, null, new BroadcastReceiver() {
            @Override public void onReceive(Context x, Intent y) {
                if (getResultCode() != RESULT_OK) { String why = getResultData(); tell("error", why == null ? "WM Keyboard did not answer. Check that it is installed." : "WM Keyboard says: " + why); return; }
                new Thread() { @Override public void run() { waitFor(before); } }.start();
            }
        }, main, RESULT_CANCELED, null, null);
    }
    private void waitFor(Found before) {
        try {
            long size = -1;
            for (int n = 0; n < 40; n++) {
                Thread.sleep(300);
                Found f = export();
                boolean fresh = f != null && (before == null || f.at > before.at || !f.uri.equals(before.uri) || f.size != before.size);
                if (fresh && f.size > 0 && f.size == size) {   // two looks alike, so it has finished writing
                    try (InputStream in = getContentResolver().openInputStream(f.uri)) { hand(EXPORT, text(in)); }
                    return;
                }
                size = fresh ? f.size : -1;
            }
            tell("error", "No export arrived. In WM Keyboard, check that the export folder is the one you chose here.");
        } catch (IOException | RuntimeException e) { tell("error", "The export could not be read."); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    /** What the page may ask for. Only the page packed in this app is ever loaded, so nothing else can call it. */
    private final class Page {
        @JavascriptInterface public String info() throws JSONException {
            JSONObject o = new JSONObject().put("keyboard", "").put("version", "").put("folder", "").put("top", top).put("bottom", bottom)
                .put("still", android.provider.Settings.Global.getFloat(getContentResolver(), android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f);
            try { PackageInfo p = getPackageManager().getPackageInfo(KEYBOARD, 0); o.put("keyboard", KEYBOARD).put("version", p.versionName); } catch (PackageManager.NameNotFoundException e) { /* not installed */ }
            Uri f = folder();
            if (f != null) { String id = DocumentsContract.getTreeDocumentId(f); o.put("folder", id.substring(id.indexOf(':') + 1).isEmpty() ? "the folder you chose" : id.substring(id.indexOf(':') + 1)); }
            return o.toString();
        }
        @JavascriptInterface public void ready() {
            main.post(new Runnable() { @Override public void run() { ready = true; for (String js : waiting) web.evaluateJavascript(js, null); waiting.clear(); } });
        }
        @JavascriptInterface public String take(String id) { String t = texts.remove(id); return t == null ? "" : t; }
        @JavascriptInterface public void open() { request(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN); }
        /** A picture for a theme. It is made smaller here and handed to the page, and goes nowhere else. */
        @JavascriptInterface public void picture() { request(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PICTURE); }
        @JavascriptInterface public void pickFolder() { request(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), FOLDER); }
        @JavascriptInterface public void refresh() { MainActivity.this.refresh(); }
        @JavascriptInterface public void save(String name, String text) {
            toSave = text;
            request(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE);
        }
        /** Opens WM Keyboard's own import screen on the file. Returns why not, or nothing. */
        @JavascriptInterface public String send(String name, String text) {
            try {
                File dir = OutProvider.folder(MainActivity.this);
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) if (f.lastModified() < System.currentTimeMillis() - 86400000L) f.delete();
                if (!dir.isDirectory() && !dir.mkdirs()) return "The file could not be made.";
                String safe = name.replaceAll("[/\\\\:*?\"<>|]", "-");
                write(new File(dir, safe), text);
                Uri u = new Uri.Builder().scheme("content").authority(OutProvider.AUTHORITY).appendPath(safe).build();
                startActivity(importIntent(u));
                return "";
            } catch (IOException e) { return "The file could not be made."; }
            catch (RuntimeException e) { return "WM Keyboard did not open. Check that it is installed, or use Save file and open that in WM Keyboard."; }
        }
        /** Copies a question and hands it to the Claude app, or to the share list when that is not installed. Returns why not, or nothing. */
        @JavascriptInterface public String ask(String text) {
            try {
                getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Question for Claude", text));
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
                Intent c = new Intent(i).setPackage(CLAUDE);
                startActivity(c.resolveActivity(getPackageManager()) != null ? c : Intent.createChooser(i, "Ask Claude"));
                return "";
            } catch (RuntimeException e) { return "Claude did not open. Your question is copied, so you can paste it there."; }
        }
        /** The text last copied. Read only when the paste button is pressed. */
        @JavascriptInterface public String clip() {
            try {
                ClipData d = getSystemService(ClipboardManager.class).getPrimaryClip();
                CharSequence t = d == null || d.getItemCount() == 0 ? null : d.getItemAt(0).coerceToText(MainActivity.this);
                return t == null || t.length() > 200000 ? "" : t.toString();
            } catch (RuntimeException e) { return ""; }
        }
        @JavascriptInterface public String link(String route) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("wmkeyboard://settings/" + route)).setPackage(KEYBOARD)); return ""; }
            catch (RuntimeException e) { return "WM Keyboard did not open. Check that it is installed."; }
        }
        @JavascriptInterface public void put(String text) { synchronized (texts) { try { write(new File(getFilesDir(), "state.json"), text); } catch (IOException e) { /* kept in memory; the next edit tries again */ } } }
        @JavascriptInterface public String get() {
            File f = new File(getFilesDir(), "state.json");
            if (!f.isFile()) return "";
            try (InputStream in = new FileInputStream(f)) { return text(in); } catch (IOException e) { return ""; }
        }
        @JavascriptInterface public void buzz() { main.post(new Runnable() { @Override public void run() { web.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); } }); }
    }
    static Intent importIntent(Uri u) {
        return new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/json").setPackage(KEYBOARD).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    }
}
