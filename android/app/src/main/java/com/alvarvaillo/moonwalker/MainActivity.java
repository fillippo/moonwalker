package com.alvarvaillo.moonwalker;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MoonWalkerNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
