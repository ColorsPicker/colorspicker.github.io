package io.github.colorspicker.app;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.WebView;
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
