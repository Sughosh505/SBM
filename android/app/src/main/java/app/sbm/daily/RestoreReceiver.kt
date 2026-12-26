package app.sbm.daily

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.UserManager
import com.capacitorjs.plugins.localnotifications.LocalNotificationRestoreReceiver
import com.capacitorjs.plugins.localnotifications.NotificationStorage
import java.util.Date

/**
 * Android forgets every alarm when the phone restarts, and may do so when a new SBM is installed. The
 * plugin sets them again, and also shows each one that was missed meanwhile. After a night or a holiday
 * with the phone off that would be many at once, so those that are long past are dropped first.
 */
class RestoreReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (context.getSystemService(UserManager::class.java)?.isUserUnlocked != true) return
        val stored = NotificationStorage(context)
        val longPast = Date(System.currentTimeMillis() - STILL_USEFUL)
        for (id in stored.getSavedNotificationIds()) {
            val at = stored.getSavedNotification(id)?.schedule?.at ?: continue
            if (at.before(longPast)) stored.deleteNotification(id)
        }
        LocalNotificationRestoreReceiver().onReceive(context, intent)
    }

    private companion object {
        const val STILL_USEFUL = 60 * 60 * 1000L
    }
}
