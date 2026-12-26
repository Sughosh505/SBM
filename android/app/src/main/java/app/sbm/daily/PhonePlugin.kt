package app.sbm.daily

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin

/** What the page needs to know about the phone, and the settings it can open. */
@CapacitorPlugin(name = "Phone")
class PhonePlugin : Plugin() {
    private val app get() = Uri.parse("package:${context.packageName}")

    @PluginMethod
    fun info(call: PluginCall) {
        val power = context.getSystemService(PowerManager::class.java)
        call.resolve(
            JSObject()
                .put("level", config.getInt("level", 0))
                .put("maker", Build.MANUFACTURER.lowercase())
                .put("fontScale", context.resources.configuration.fontScale.toDouble())
                .put("batteryFree", power.isIgnoringBatteryOptimizations(context.packageName)),
        )
    }

    /** Android's own question whether SBM may keep running. Without it some phones hold reminders back. */
    @SuppressLint("BatteryLife")
    @PluginMethod
    fun freeBattery(call: PluginCall) =
        startActivityForResult(call, Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, app), "answered")

    @ActivityCallback
    private fun answered(call: PluginCall?, result: ActivityResult) {
        if (call != null) info(call)
    }

    /** Opens one of the phone's own pages about SBM. */
    @PluginMethod
    fun openSettings(call: PluginCall) {
        val intent = when (call.getString("page")) {
            "notifications" ->
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            else -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app)
        }
        try {
            activity.startActivity(intent)
            call.resolve()
        } catch (e: ActivityNotFoundException) {
            call.reject("This phone has no such page", "missing")
        }
    }
}
