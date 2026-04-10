package com.imugiai.studio;

import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(PaymentPlugin.class);
        super.onCreate(savedInstanceState);

        // Désactiver le zoom de texte Android (accessibilité / zoom système)
        // Cela empêche que les paramètres de zoom d'Android affectent l'interface
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebSettings settings = getBridge().getWebView().getSettings();
            settings.setTextZoom(100);
            settings.setSupportZoom(false);
            settings.setBuiltInZoomControls(false);
            settings.setDisplayZoomControls(false);
        }
    }
}
