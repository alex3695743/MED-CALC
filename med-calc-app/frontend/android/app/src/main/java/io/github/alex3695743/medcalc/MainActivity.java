package io.github.alex3695743.medcalc;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MedCalcPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
