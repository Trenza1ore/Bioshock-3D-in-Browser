package app.bs3d;
import android.os.Build;
import android.app.Activity; import android.os.Bundle; import android.webkit.*; import android.view.*; import android.widget.Toast;
public class Main extends Activity {
  WebView w; long back;
  private volatile boolean immersive=true;

  // Only the bundled offline page controls this activity's window.
  public final class GameWindow {
    @JavascriptInterface public boolean isFullscreen(){ return immersive; }
    @JavascriptInterface public void toggleFullscreen(){
      runOnUiThread(new Runnable(){ public void run(){
        immersive=!immersive;
        applyWindowMode();
        w.evaluateJavascript("document.dispatchEvent(new Event('gamefullscreenchange'))",null);
      }});
    }
  }

  private void applyWindowMode(){
    Window window=getWindow();
    int sdk=Build.VERSION.SDK_INT;
    if(sdk>=28){
      WindowManager.LayoutParams params=window.getAttributes();
      params.layoutInDisplayCutoutMode=!immersive
          ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT
          : sdk>=30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                    : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      window.setAttributes(params);
    }
    if(sdk>=30){
      window.setDecorFitsSystemWindows(!immersive);
      WindowInsetsController bars=window.getInsetsController();
      if(bars==null)return;
      if(immersive){
        bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsets.Type.systemBars());
      }else bars.show(WindowInsets.Type.systemBars());
    }else{
      window.getDecorView().setSystemUiVisibility(immersive ?
          View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
          View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
          View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
          : View.SYSTEM_UI_FLAG_VISIBLE);
    }
  }

  protected void onCreate(Bundle b){ super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    w=new WebView(this); w.setBackgroundColor(0xff000000);
    WebSettings s=w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100);
    w.setWebViewClient(new WebViewClient(){ public boolean shouldOverrideUrlLoading(WebView view,String url){return true;} }); w.setWebChromeClient(new WebChromeClient());
    w.addJavascriptInterface(new GameWindow(),"GameWindow");
    getWindow().setStatusBarColor(0);
    getWindow().setNavigationBarColor(0);
    if(Build.VERSION.SDK_INT>=29)getWindow().setNavigationBarContrastEnforced(false);
    setContentView(w);
    applyWindowMode();
    w.loadUrl("file:///android_asset/index.html"); }
  public void onWindowFocusChanged(boolean f){ super.onWindowFocusChanged(f); if(f) applyWindowMode(); }
  protected void onPause(){ super.onPause(); w.onPause(); w.pauseTimers(); }
  protected void onResume(){ super.onResume(); w.resumeTimers(); w.onResume(); }
  public void onBackPressed(){ long t=System.currentTimeMillis(); if(t-back<2000){ finish(); return; } back=t;
    w.evaluateJavascript("(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}))",null);
    Toast.makeText(this,"Press back again to exit",Toast.LENGTH_SHORT).show(); }
}
