package com.example

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.example.ui.theme.DeepSlate
import com.unity3d.ads.IUnityAdsInitializationListener
import com.unity3d.ads.IUnityAdsLoadListener
import com.unity3d.ads.IUnityAdsShowListener
import com.unity3d.ads.UnityAds
import com.example.ui.theme.MyApplicationTheme

class MainActivity : ComponentActivity() {

  private var gameWebView: WebView? = null

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    UnityAds.initialize(applicationContext, "800561705", true, object : IUnityAdsInitializationListener {
          override fun onInitializationComplete() {
                    UnityAds.load("Rewarded_Android", object : IUnityAdsLoadListener {
                                  override fun onUnityAdsAdLoaded(placementId: String) {}
                                              override fun onUnityAdsFailedToLoad(placementId: String, error: UnityAds.UnityAdsLoadError, message: String) {}
                    })
          }
              override fun onInitializationFailed(error: UnityAds.UnityAdsInitializationError, message: String) {}
    })

                    
    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
      navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
    )

    // Immersive sticky system bars for clean fullscreen gameplay
    val insetsController = WindowCompat.getInsetsController(window, window.decorView)
    insetsController.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    insetsController.hide(WindowInsetsCompat.Type.systemBars())

    setContent {
      MyApplicationTheme {
        val context = this@MainActivity
        val webView = remember {
          WebView(context).apply {
            layoutParams = ViewGroup.LayoutParams(
              ViewGroup.LayoutParams.MATCH_PARENT,
              ViewGroup.LayoutParams.MATCH_PARENT,
            )
            setBackgroundColor(Color.parseColor("#071018"))
            overScrollMode = View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            isHapticFeedbackEnabled = true

            settings.apply {
              javaScriptEnabled = true
              domStorageEnabled = true
              databaseEnabled = true
              allowFileAccess = true
              allowContentAccess = true
              mediaPlaybackRequiresUserGesture = false
              cacheMode = WebSettings.LOAD_DEFAULT
              setSupportZoom(false)
              builtInZoomControls = false
              displayZoomControls = false
              useWideViewPort = true
              loadWithOverviewMode = true
              mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            }

            webChromeClient = WebChromeClient()
            webViewClient = WebViewClient()
            addJavascriptInterface(AndroidBridge(context), "AndroidBridge")
            loadUrl("file:///android_asset/game/index.html")
          }
        }

        DisposableEffect(webView) {
          gameWebView = webView
          onDispose {
            gameWebView = null
            webView.destroy()
          }
        }

        BackHandler {
          webView.evaluateJavascript(
            "(window.handleAndroidBack ? window.handleAndroidBack() : false)"
          ) { result ->
            if (result != "true") {
              finish()
            }
          }
        }

        Box(
          modifier = Modifier
            .fillMaxSize()
            .background(DeepSlate),
        ) {
          AndroidView(
            factory = { webView },
            modifier = Modifier.fillMaxSize(),
          )
        }
      }
    }
  }

  override fun onPause() {
    super.onPause()
    gameWebView?.onPause()
    gameWebView?.evaluateJavascript(
      "if(window.soundEngine) window.soundEngine.setMuted(true);",
      null,
    )
  }

  override fun onResume() {
    super.onResume()
    gameWebView?.onResume()
    val prefs = getSharedPreferences("daddy_revenge_prefs", Context.MODE_PRIVATE)
    val savedJson = prefs.getString("save_json", null)
    val muted = savedJson?.contains("\"muted\":true") == true
    if (!muted) {
      gameWebView?.evaluateJavascript(
        "if(window.soundEngine) window.soundEngine.setMuted(false);",
        null,
      )
    }
  }
}

private class AndroidBridge(private val context: Context) {
  private val prefs = context.getSharedPreferences("daddy_revenge_prefs", Context.MODE_PRIVATE)

  @JavascriptInterface
  fun vibrate(ms: Long) {
    val safeMs = ms.coerceIn(10L, 250L)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val manager = context.getSystemService(VibratorManager::class.java)
      manager?.defaultVibrator?.vibrate(
        VibrationEffect.createOneShot(safeMs, VibrationEffect.DEFAULT_AMPLITUDE)
      )
    } else {
      @Suppress("DEPRECATION")
      val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        vibrator?.vibrate(
          VibrationEffect.createOneShot(safeMs, VibrationEffect.DEFAULT_AMPLITUDE)
        )
      } else {
        @Suppress("DEPRECATION")
        vibrator?.vibrate(safeMs)
      }
    }
  }

  @JavascriptInterface
  fun saveProgress(json: String) {
    if (json.length <= 4096) {
      prefs.edit().putString("save_json", json).apply()
    }  }
        @JavascriptInterface
            fun showRewardedAd() {
                      val activity = context as? MainActivity ?: return
                              activity.runOnUiThread {
                                            UnityAds.show(activity, "Rewarded_Android", object : IUnityAdsShowListener {
                                                              override fun onUnityAdsShowFailure(placementId: String, error: UnityAds.UnityAdsShowError, message: String) {
                                                                                    UnityAds.load("Rewarded_Android", object : IUnityAdsLoadListener {
                                                                                                              override fun onUnityAdsAdLoaded(id: String) {}
                                                                                                                                      override fun onUnityAdsFailedToLoad(id: String, err: UnityAds.UnityAdsLoadError, msg: String) {}
                                                                                    })
                                                              }
                                                                              override fun onUnityAdsShowStart(placementId: String) {}
                                                                                              override fun onUnityAdsShowClick(placementId: String) {}
                                                                                                              override fun onUnityAdsShowComplete(placementId: String, state: UnityAds.UnityAdsShowCompletionState) {
                                                                                                                                    if (state == UnityAds.UnityAdsShowCompletionState.COMPLETED) {
                                                                                                                                                              activity.gameWebView?.evaluateJavascript(
                                                                                                                                                                                            "if(window.onRewardedAdComplete) window.onRewardedAdComplete();",
                                                                                                                                                                                                                        null
                                                                                                                                                              )
                                                                                                                                    }
                                                                                                                                                        UnityAds.load("Rewarded_Android", object : IUnityAdsLoadListener {
                                                                                                                                                                                  override fun onUnityAdsAdLoaded(id: String) {}
                                                                                                                                                                                                          override fun onUnityAdsFailedToLoad(id: String, err: UnityAds.UnityAdsLoadError, msg: String) {}
                                                                                                                                                        })
                                                                                                              }
                                            })
                              }
            }

                                                                                    })
                                                            }
                                            
                              
            }
}
