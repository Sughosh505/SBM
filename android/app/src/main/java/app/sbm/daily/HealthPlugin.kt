package app.sbm.daily

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.LocalDate
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/** Steps, sleep and workouts from the watch, by way of Health Connect. */
@CapacitorPlugin(name = "Health")
class HealthPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val question = PermissionController.createRequestPermissionResultContract()

    @PluginMethod
    fun status(call: PluginCall) = answer(call) { state() }

    /** Health Connect's own question. Answers with what is allowed afterwards. */
    @PluginMethod
    fun connect(call: PluginCall) {
        if (available() != "yes") return status(call)
        val all = setOf(HealthReader.STEPS, HealthReader.SLEEP, HealthReader.WORKOUTS)
        startActivityForResult(call, question.createIntent(context, all), "asked")
    }

    @ActivityCallback
    private fun asked(call: PluginCall?, result: ActivityResult) {
        if (call != null) status(call)
    }

    /** The last days, today included. Leaves out what is not allowed. */
    @PluginMethod
    fun read(call: PluginCall) = answer(call) {
        val reader = reader()
        val granted = reader.granted()
        val last = LocalDate.now()
        val first = last.minusDays((call.getInt("days") ?: 30) - 1L)
        val steps = JSArray()
        if (HealthReader.STEPS in granted) {
            for (day in reader.steps(first, last)) steps.put(JSObject().put("day", day.day.toString()).put("steps", day.steps))
        }
        val sleep = JSArray()
        if (HealthReader.SLEEP in granted) {
            for (one in reader.sleep(first, last)) {
                sleep.put(JSObject().put("start", one.start.toEpochMilli()).put("end", one.end.toEpochMilli()))
            }
        }
        val answer = JSObject().put("steps", steps).put("sleep", sleep)
        // Not being allowed to look is not the same as no workouts.
        if (HealthReader.WORKOUTS in granted) {
            val workouts = JSArray()
            for (one in reader.workouts(first, last)) {
                workouts.put(JSObject().put("kind", one.kind).put("start", one.start.toEpochMilli()).put("end", one.end.toEpochMilli()))
            }
            answer.put("workouts", workouts)
        }
        answer
    }

    /** Health Connect itself, or its page in the Play Store while it is missing. */
    @PluginMethod
    fun open(call: PluginCall) {
        val store = "com.google.android.apps.healthdata"
        val pages = if (available() == "yes") {
            listOf(HealthConnectClient.getHealthConnectManageDataIntent(context), Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS))
        } else {
            listOf("market://details?id=$store", "https://play.google.com/store/apps/details?id=$store").map { Intent(Intent.ACTION_VIEW, Uri.parse(it)) }
        }
        for (page in pages) {
            try {
                activity.startActivity(page)
                return call.resolve()
            } catch (e: ActivityNotFoundException) {
                continue
            }
        }
        call.reject("This phone has no such page", "missing")
    }

    override fun handleOnDestroy() = scope.cancel()

    private fun reader() = HealthReader(HealthConnectClient.getOrCreate(context))

    /** "install" is up to Android 13, where Health Connect comes from the Play Store. */
    private fun available() = when (HealthConnectClient.getSdkStatus(context)) {
        HealthConnectClient.SDK_AVAILABLE -> "yes"
        HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "install"
        else -> "no"
    }

    private suspend fun state(): JSObject {
        val available = available()
        val granted = if (available == "yes") reader().granted() else emptySet()
        return JSObject()
            .put("available", available)
            .put("steps", HealthReader.STEPS in granted)
            .put("sleep", HealthReader.SLEEP in granted)
            .put("workouts", HealthReader.WORKOUTS in granted)
    }

    private fun answer(call: PluginCall, work: suspend () -> JSObject) {
        scope.launch {
            try {
                call.resolve(work())
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                call.reject(e.message ?: e.javaClass.simpleName, e.javaClass.simpleName, e)
            }
        }
    }
}
