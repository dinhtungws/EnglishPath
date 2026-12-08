package com.englishpath.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.util.Locale;

/**
 * Ứng dụng Android cho nền tảng học tiếng Anh EnglishPath (A1 -> B2):
 * - WebView tăng tốc phần cứng (hỗ trợ WebGL 3D Toon-Shading cho Đấu trường & nhạc nền Web Audio).
 * - Cầu nối phát âm bản địa AndroidTTS giúp đọc chuẩn giọng Mỹ/Anh trên mọi máy Android.
 * - Tự nhận diện máy ảo (10.0.2.2:3000) vs điện thoại cùng Wi-Fi (192.168.1.13:3000) và cho phép
 *   đổi sang link Cloudflare Tunnel / Vercel ngay trong app không cần build lại APK.
 */
public class MainActivity extends Activity implements TextToSpeech.OnInitListener {

    private static final String PREFS_NAME = "englishpath_prefs";
    private static final String KEY_SERVER_URL = "server_url_v2";
    private static final String DEFAULT_PROD_URL = "https://english-path-six.vercel.app";
    private static final String DEFAULT_LAN_URL = "http://192.168.1.13:3000";
    private static final String DEFAULT_EMU_URL = "http://10.0.2.2:3000";
    private static final int FILE_CHOOSER_REQUEST_CODE = 1001;

    private WebView webView;
    private ProgressBar progressBar;
    private LinearLayout errorPanel;
    private TextView errorDetailText;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private ValueCallback<Uri[]> fileUploadCallback;
    private long lastBackPressAt = 0L;
    private String currentServerUrl;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);

        currentServerUrl = loadSavedServerUrl();
        tts = new TextToSpeech(this, this);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#FAF6EE"));

        // 1. WebView toàn màn hình hỗ trợ WebGL + Audio + Upload ảnh
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#FAF6EE"));
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        // Loại bỏ đánh dấu "; wv" để tương thích tốt hơn với trình duyệt chuẩn
        String defaultUa = settings.getUserAgentString();
        if (defaultUa != null) {
            settings.setUserAgentString(defaultUa.replace("; wv", ""));
        }

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new AndroidTtsBridge(), "AndroidTTS");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                progressBar.setVisibility(View.VISIBLE);
                errorPanel.setVisibility(View.GONE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progressBar.setVisibility(View.GONE);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null) return false;
                String scheme = uri.getScheme();
                if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                    }
                    return true;
                }
                return false;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request != null && request.isForMainFrame()) {
                    String desc = error != null && error.getDescription() != null
                            ? error.getDescription().toString()
                            : "Không thể kết nối máy chủ";
                    showErrorPanel(desc);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progressBar.setProgress(newProgress);
                if (newProgress >= 100) {
                    progressBar.setVisibility(View.GONE);
                }
            }

            @Override
            public boolean onShowFileChooser(
                    WebView webView,
                    ValueCallback<Uri[]> filePathCallback,
                    FileChooserParams fileChooserParams
            ) {
                if (fileUploadCallback != null) {
                    fileUploadCallback.onReceiveValue(null);
                }
                fileUploadCallback = filePathCallback;
                try {
                    Intent intent = fileChooserParams.createIntent();
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST_CODE);
                    return true;
                } catch (Exception e) {
                    fileUploadCallback = null;
                    return false;
                }
            }
        });

        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        // 2. Thanh tiến trình tải trang mảnh màu hổ phách trên cùng
        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setProgressTintList(android.content.res.ColorStateList.valueOf(Color.parseColor("#D97706")));
        FrameLayout.LayoutParams barParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dp(3),
                Gravity.TOP
        );
        root.addView(progressBar, barParams);

        // 3. Màn hình báo lỗi & đổi máy chủ khi chưa kết nối được server
        errorPanel = buildErrorPanel();
        errorPanel.setVisibility(View.GONE);
        root.addView(errorPanel, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        // 4. Ẩn nút cài đặt server khỏi màn hình chính để giao diện sạch như app chuẩn cho bạn bè
        // (Khi mất kết nối, màn hình lỗi vẫn có nút đổi máy chủ nếu cần)
        setContentView(root);

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            loadUrl(currentServerUrl);
        }
    }

    private LinearLayout buildErrorPanel() {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setBackgroundColor(Color.parseColor("#FAF6EE"));
        panel.setPadding(dp(28), dp(28), dp(28), dp(28));

        TextView icon = new TextView(this);
        icon.setText("🐻");
        icon.setTextSize(54f);
        icon.setGravity(Gravity.CENTER);
        panel.addView(icon);

        TextView title = new TextView(this);
        title.setText("Chưa kết nối được máy chủ EnglishPath");
        title.setTextSize(20f);
        title.setTypeface(null, Typeface.BOLD);
        title.setTextColor(Color.parseColor("#18181B"));
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, dp(12), 0, dp(8));
        panel.addView(title);

        errorDetailText = new TextView(this);
        errorDetailText.setTextSize(13f);
        errorDetailText.setTextColor(Color.parseColor("#52525B"));
        errorDetailText.setGravity(Gravity.CENTER);
        errorDetailText.setPadding(0, 0, 0, dp(20));
        panel.addView(errorDetailText);

        Button retryBtn = makeStyledButton("🔄 Thử kết nối lại", "#F59E0B", "#18181B");
        retryBtn.setOnClickListener(v -> loadUrl(currentServerUrl));
        panel.addView(retryBtn);

        Button switchBtn = makeStyledButton("🌐 Đổi địa chỉ máy chủ (Cloudflare / Wi-Fi)", "#FFFFFF", "#18181B");
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        sp.topMargin = dp(10);
        switchBtn.setLayoutParams(sp);
        switchBtn.setOnClickListener(v -> showServerConfigDialog());
        panel.addView(switchBtn);

        return panel;
    }

    private Button makeStyledButton(String label, String bgHex, String textHex) {
        Button btn = new Button(this);
        btn.setText(label);
        btn.setAllCaps(false);
        btn.setTextSize(14f);
        btn.setTypeface(null, Typeface.BOLD);
        btn.setTextColor(Color.parseColor(textHex));
        btn.setPadding(dp(18), dp(12), dp(18), dp(12));
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(12));
        bg.setColor(Color.parseColor(bgHex));
        bg.setStroke(dp(2), Color.parseColor("#18181B"));
        btn.setBackground(bg);
        btn.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        ));
        return btn;
    }

    private void showErrorPanel(String reason) {
        errorDetailText.setText(
                "Không thể kết nối tới EnglishPath Online.\n"
                        + "Chi tiết: " + reason + "\n\n"
                        + "Vui lòng kiểm tra kết nối Wi-Fi hoặc 4G/5G rồi nhấn \"Thử kết nối lại\"."
        );
        errorPanel.setVisibility(View.VISIBLE);
    }

    private void showServerConfigDialog() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(20), dp(14), dp(20), dp(8));

        TextView hint = new TextView(this);
        hint.setText("Nhập link trang web EnglishPath (mặc định là EnglishPath Online trên Vercel):");
        hint.setTextSize(13f);
        hint.setTextColor(Color.parseColor("#3F3F46"));
        box.addView(hint);

        EditText urlInput = new EditText(this);
        urlInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        urlInput.setText(currentServerUrl);
        urlInput.setSelection(urlInput.getText().length());
        urlInput.setSingleLine(true);
        box.addView(urlInput);

        LinearLayout presets = new LinearLayout(this);
        presets.setOrientation(LinearLayout.HORIZONTAL);
        presets.setPadding(0, dp(8), 0, 0);

        Button prodBtn = new Button(this);
        prodBtn.setText("Online");
        prodBtn.setAllCaps(false);
        prodBtn.setOnClickListener(v -> urlInput.setText(DEFAULT_PROD_URL));
        presets.addView(prodBtn);

        Button lanBtn = new Button(this);
        lanBtn.setText("Wi-Fi PC");
        lanBtn.setAllCaps(false);
        lanBtn.setOnClickListener(v -> urlInput.setText(DEFAULT_LAN_URL));
        presets.addView(lanBtn);

        Button emuBtn = new Button(this);
        emuBtn.setText("Emulator");
        emuBtn.setAllCaps(false);
        emuBtn.setOnClickListener(v -> urlInput.setText(DEFAULT_EMU_URL));
        presets.addView(emuBtn);

        box.addView(presets);

        new AlertDialog.Builder(this)
                .setTitle("Cài đặt máy chủ EnglishPath")
                .setView(box)
                .setPositiveButton("Kết nối", (d, w) -> {
                    String entered = urlInput.getText().toString().trim();
                    if (!entered.startsWith("http://") && !entered.startsWith("https://")) {
                        entered = "https://" + entered;
                    }
                    saveServerUrl(entered);
                    loadUrl(entered);
                })
                .setNeutralButton("Tải lại", (d, w) -> webView.reload())
                .setNegativeButton("Đóng", null)
                .show();
    }

    private void loadUrl(String url) {
        currentServerUrl = url;
        errorPanel.setVisibility(View.GONE);
        webView.loadUrl(url);
    }

    private String loadSavedServerUrl() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String saved = prefs.getString(KEY_SERVER_URL, null);
        if (saved != null && !saved.trim().isEmpty()) {
            return saved.trim();
        }
        return DEFAULT_PROD_URL;
    }

    private void saveServerUrl(String url) {
        getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                .edit()
                .putString(KEY_SERVER_URL, url)
                .apply();
    }

    private boolean isEmulator() {
        return (Build.FINGERPRINT != null && (Build.FINGERPRINT.startsWith("generic") || Build.FINGERPRINT.contains("emulator")))
                || (Build.MODEL != null && (Build.MODEL.contains("Emulator") || Build.MODEL.contains("Android SDK built for")))
                || (Build.PRODUCT != null && Build.PRODUCT.contains("sdk"));
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS && tts != null) {
            tts.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build());
            int res = tts.setLanguage(Locale.US);
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                res = tts.setLanguage(Locale.UK);
            }
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                res = tts.setLanguage(Locale.ENGLISH);
            }
            ttsReady = (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED);
        }
    }

    /** Cầu nối JS gọi thẳng TextToSpeech bản địa của Android khi nhấn nút 🔊 trên web. */
    private class AndroidTtsBridge {
        @JavascriptInterface
        public boolean isReady() {
            return ttsReady && tts != null;
        }

        @JavascriptInterface
        public void speak(String text, String accent, float rate) {
            if (!ttsReady || tts == null || text == null || text.trim().isEmpty()) return;
            runOnUiThread(() -> {
                Locale loc = "en-GB".equalsIgnoreCase(accent) ? Locale.UK : Locale.US;
                int res = tts.setLanguage(loc);
                if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                    tts.setLanguage(Locale.US);
                }
                tts.setSpeechRate(Math.max(0.5f, Math.min(2.0f, rate)));
                Bundle params = new Bundle();
                params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
                params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f);
                tts.speak(text.trim(), TextToSpeech.QUEUE_FLUSH, params, "ep_tts_" + System.currentTimeMillis());
            });
        }

        @JavascriptInterface
        public void stop() {
            if (!ttsReady || tts == null) return;
            runOnUiThread(() -> tts.stop());
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST_CODE && fileUploadCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            fileUploadCallback.onReceiveValue(results);
            fileUploadCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastBackPressAt < 2000L) {
            super.onBackPressed();
        } else {
            lastBackPressAt = now;
            Toast.makeText(this, "Nhấn quay lại lần nữa để thoát EnglishPath", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
