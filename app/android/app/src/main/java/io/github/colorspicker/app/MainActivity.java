package io.github.colorspicker.app;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.BridgeWebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Hosts the bundled web tools. Photos shared to the app ("Share -> Colorpicker")
 * are downscaled here and handed to the page through window.cpShared(dataUrl).
 */
public class MainActivity extends BridgeActivity {

    private static final int MAX_SIDE = 2400;
    private String pendingImage;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        bridge.setWebViewClient(new PageClient());
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                deliver();
            }
        });
        readShare(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (readShare(intent)) deliver();
    }

    /**
     * The tools are static pages in folders (/ru/contrast-checker/index.html). Capacitor would answer
     * every extension-less URL with the root index.html, so folder URLs are mapped to their index.html here.
     * Pages that are not bundled (color pages, catalog) open on the live site.
     */
    private class PageClient extends BridgeWebViewClient {
        PageClient() { super(bridge); }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            String local = bridge.getLocalUrl();
            if (u.toString().startsWith(local)) {
                String path = u.getPath() == null || u.getPath().isEmpty() ? "/" : u.getPath();
                String last = u.getLastPathSegment();
                if (last == null || !last.contains(".")) {
                    if (!path.endsWith("/")) path += "/";
                    try {
                        InputStream in = getAssets().open("public" + path + "index.html");
                        return html(in);
                    } catch (IOException e) {
                        String site = getString(R.string.site_url);
                        String js = "<!doctype html><meta charset=utf-8><script>location.replace('" + site + path + "'+location.search+location.hash)</script>";
                        return html(new ByteArrayInputStream(js.getBytes(StandardCharsets.UTF_8)));
                    }
                }
            }
            return super.shouldInterceptRequest(view, req);
        }

        private WebResourceResponse html(InputStream in) {
            HashMap<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            return new WebResourceResponse("text/html", "utf-8", 200, "OK", h, in);
        }
    }

    private boolean readShare(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return false;
        String type = intent.getType();
        if (type == null || !type.startsWith("image/")) return false;
        Uri uri = Build.VERSION.SDK_INT >= 33
            ? intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class)
            : intent.getParcelableExtra(Intent.EXTRA_STREAM);
        if (uri == null) return false;
        try {
            pendingImage = toDataUrl(uri);
        } catch (Exception e) {
            pendingImage = null;
        }
        intent.setAction(Intent.ACTION_MAIN);
        return pendingImage != null;
    }

    private String toDataUrl(Uri uri) throws Exception {
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            BitmapFactory.decodeStream(in, null, bounds);
        }
        int sample = 1;
        while (Math.max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= MAX_SIDE) sample *= 2;
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sample;
        Bitmap bmp;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            bmp = BitmapFactory.decodeStream(in, null, opts);
        }
        if (bmp == null) return null;
        int side = Math.max(bmp.getWidth(), bmp.getHeight());
        if (side > MAX_SIDE) {
            float k = (float) MAX_SIDE / side;
            bmp = Bitmap.createScaledBitmap(bmp, Math.round(bmp.getWidth() * k), Math.round(bmp.getHeight() * k), true);
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        // PNG keeps every pixel exact (pickers must match the file); JPEG would shift colors.
        bmp.compress(Bitmap.CompressFormat.PNG, 100, out);
        return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
    }

    private void deliver() {
        if (pendingImage == null || bridge == null) return;
        final String data = pendingImage;
        runOnUiThread(() -> {
            WebView web = bridge.getWebView();
            String url = web.getUrl();
            if (url == null || !url.startsWith(bridge.getLocalUrl())) {
                // On a live-site page: go back to the bundled tools; delivered on load.
                web.loadUrl(bridge.getLocalUrl() + "/");
                return;
            }
            web.evaluateJavascript("window.cpShared ? window.cpShared('" + data + "') : false", (res) -> {
                if ("true".equals(res)) pendingImage = null;
            });
        });
    }
}
