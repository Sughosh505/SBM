package app.sbm.daily

import android.graphics.Color
import android.os.Bundle
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(PhonePlugin::class.java)
        registerPlugin(HealthPlugin::class.java)
        super.onCreate(savedInstanceState)
        // SBM is always dark, whatever the phone is set to.
        val clear = SystemBarStyle.dark(Color.TRANSPARENT)
        enableEdgeToEdge(clear, clear)
        // The page scales its own text from the phone's setting, so the web view must not do it again.
        bridge.webView.settings.textZoom = 100
    }
}
