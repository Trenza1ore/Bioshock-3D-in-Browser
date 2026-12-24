package app.bs3d;
import android.app.Activity; import android.os.Bundle; import android.webkit.*; import android.view.*; import android.widget.Toast;
public class Main extends Activity {
  WebView w; long back;
  protected void onCreate(Bundle b){ super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    w=new WebView(this); w.setBackgroundColor(0xff000000);
    WebSettings s=w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100);
    w.setWebViewClient(new WebViewClient(){ public boolean shouldOverrideUrlLoading(WebView view,String url){return true;} }); w.setWebChromeClient(new WebChromeClient());
    setContentView(w); w.loadUrl("file:///android_asset/index.html"); }
  public void onWindowFocusChanged(boolean f){ super.onWindowFocusChanged(f); if(f) getWindow().getDecorView().setSystemUiVisibility(5894); }
  protected void onPause(){ super.onPause(); w.onPause(); w.pauseTimers(); }
  protected void onResume(){ super.onResume(); w.resumeTimers(); w.onResume(); }
  public void onBackPressed(){ long t=System.currentTimeMillis(); if(t-back<2000){ finish(); return; } back=t;
    w.evaluateJavascript("(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}))",null);
    Toast.makeText(this,"Press back again to exit",Toast.LENGTH_SHORT).show(); }
}
