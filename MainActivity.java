package com.mehedi.noornamaz;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.ValueCallback;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private OnBackPressedCallback backCb;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AdhanPlugin.class);
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        // Back button: let the web app go back first (close a screen, or return to Home); exit only from Home.
        backCb = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                final OnBackPressedCallback self = this;
                try {
                    getBridge().getWebView().evaluateJavascript(
                            "(function(){try{return window.__nnBack?window.__nnBack():false}catch(e){return false}})()",
                            new ValueCallback<String>() {
                                @Override
                                public void onReceiveValue(String value) {
                                    if (!"true".equals(value)) {
                                        self.setEnabled(false);
                                        MainActivity.this.getOnBackPressedDispatcher().onBackPressed();
                                    }
                                }
                            });
                } catch (Exception e) {
                    self.setEnabled(false);
                    MainActivity.this.getOnBackPressedDispatcher().onBackPressed();
                }
            }
        };
        getOnBackPressedDispatcher().addCallback(this, backCb);
        handleStopIntent(getIntent());
    }

    /** Tapping the adhan notification opens the app and stops the adhan. */
    private void handleStopIntent(Intent intent) {
        if (intent != null && intent.getBooleanExtra("stop_adhan", false)) {
            try {
                stopService(new Intent(this, AdhanService.class));
            } catch (Exception ignored) { }
            intent.removeExtra("stop_adhan");
        }
    }

    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == AdhanPlugin.REQ_AUTH) AdhanPlugin.onAuthResult(this, resultCode, data);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleStopIntent(intent);
    }

    @Override
    public void onResume() {
        super.onResume();
        if (backCb != null) backCb.setEnabled(true);
    }
}
