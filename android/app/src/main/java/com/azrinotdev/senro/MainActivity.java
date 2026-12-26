package com.azrinotdev.senro;
import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.*;

public class MainActivity extends Activity {
  private WebView web;
  private ValueCallback<android.net.Uri[]> pending;
  @Override protected void onActivityResult(int req, int res, Intent data) {
    if (req == 2 && data != null) {
      java.util.ArrayList<String> r = data.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS);
      if (r != null && !r.isEmpty()) web.evaluateJavascript("heard(" + org.json.JSONObject.quote(r.get(0)) + ")", null);
    }
    if (req == 1 && pending != null) {
      pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
      pending = null;
    }
  }
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    WebView w = new WebView(this);
    web = w;
    w.setFitsSystemWindows(true);
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(true);
    s.setAllowUniversalAccessFromFileURLs(true);
    w.addJavascriptInterface(this, "Android");
    w.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<android.net.Uri[]> cb, FileChooserParams p) {
        if (pending != null) pending.onReceiveValue(null);
        pending = cb;
        startActivityForResult(p.createIntent(), 1);
        return true;
      }
    });
    w.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
        return true;
      }
    });
    setContentView(w);
    w.loadUrl("file:///android_asset/index.html");
  }

  private android.speech.tts.TextToSpeech tts;
  @JavascriptInterface public void speak(String text) {
    if (tts != null) { tts.stop(); tts.shutdown(); }
    tts = new android.speech.tts.TextToSpeech(this, status -> {
      if (status == android.speech.tts.TextToSpeech.SUCCESS) {
        tts.setLanguage(new java.util.Locale("id", "ID"));
        tts.speak(text.substring(0, Math.min(text.length(), 3900)), 0, null, "senro");
      }
    });
  }
  @JavascriptInterface public void listen() {
    runOnUiThread(() -> {
      try {
        startActivityForResult(new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
          .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, "free_form")
          .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "id-ID"), 2);
      } catch (Exception e) {
        android.widget.Toast.makeText(this, "Input suara tidak tersedia", 0).show();
      }
    });
  }
  @JavascriptInterface public void share(String text) {
    startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Bagikan"));
  }
  @Override public void onBackPressed() {
    web.evaluateJavascript("window.back()", r -> { if (!"true".equals(r)) finish(); });
  }
  @JavascriptInterface public String save(String name, String base64) {
    try {
      byte[] data = android.util.Base64.decode(base64, android.util.Base64.DEFAULT);
      java.io.OutputStream out;
      String where = "folder Download";
      if (android.os.Build.VERSION.SDK_INT >= 29) {
        android.content.ContentValues v = new android.content.ContentValues();
        v.put("_display_name", name);
        v.put("mime_type", "application/zip");
        out = getContentResolver().openOutputStream(getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v));
      } else {
        java.io.File f = new java.io.File(getExternalFilesDir(null), name);
        out = new java.io.FileOutputStream(f);
        where = f.getPath();
      }
      try (java.io.OutputStream o = out) { o.write(data); }
      return "Tersimpan di " + where;
    } catch (Exception e) {
      return "Gagal menyimpan ZIP";
    }
  }
}
