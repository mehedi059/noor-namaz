package com.mehedi.noornamaz;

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
    }

    @Override
    public void onResume() {
        super.onResume();
        if (backCb != null) backCb.setEnabled(true);
    }
}
