package io.github.alex3695743.medcalc;

import com.chaquo.python.PyObject;
import com.chaquo.python.Python;
import com.chaquo.python.android.AndroidPlatform;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MedCalc")
public class MedCalcPlugin extends Plugin {
    private Python python() {
        synchronized (Python.class) {
            if (!Python.isStarted()) {
                Python.start(new AndroidPlatform(getContext().getApplicationContext()));
            }
            return Python.getInstance();
        }
    }

    @PluginMethod
    public void getMetadata(PluginCall call) {
        try {
            Python python = python();
            PyObject snapshot = python.getModule("medcalc_snapshot").get("METADATA");
            respond(call, python.getModule("android_bridge").callAttr("encode", 200, snapshot));
        } catch (RuntimeException error) {
            call.reject("No se pudo cargar el motor de cálculo local.", "LOCAL_ENGINE");
        }
    }

    @PluginMethod
    public void calculate(PluginCall call) {
        try {
            Python python = python();
            PyObject snapshot = python.getModule("medcalc_snapshot").get("METADATA");
            respond(call, python.getModule("android_bridge").callAttr(
                    "calculate", call.getString("payload", "null"), snapshot));
        } catch (RuntimeException error) {
            call.reject("No se pudo ejecutar el cálculo local.", "LOCAL_ENGINE");
        }
    }

    private void respond(PluginCall call, PyObject response) {
        JSObject result = new JSObject();
        result.put("json", response.toJava(String.class));
        call.resolve(result);
    }
}
