package com.ander1705.faro.taskalarms

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat

// Construye las notificaciones para alarmas activas y perdidas.
object AlarmNotifier {
  private const val RINGING = "alarma_activa"
  private const val OLD_RINGING = "alarma_sonando"
  private const val MISSED = "alarma_perdida"

  private fun manager(context: Context) =
    context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun ensureChannels(context: Context) {
    if (Build.VERSION.SDK_INT < 26) return

    val notificationManager = manager(context)
    if (notificationManager.getNotificationChannel(OLD_RINGING) != null) {
      // Android no deja quitarle el sonido a un canal ya creado.
      notificationManager.deleteNotificationChannel(OLD_RINGING)
    }
    if (notificationManager.getNotificationChannel(RINGING) == null) {
      val channel =
        NotificationChannel(RINGING, "Alarma sonando", NotificationManager.IMPORTANCE_HIGH).apply {
          description = "Muestra la alarma mientras suena; el sonido lo pone Faro"
          // El canal es silencioso porque el servicio reproduce sonido y vibración.
          setSound(null, null)
          enableVibration(false)
          setBypassDnd(true)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
      // Android no deja cambiar el sonido de un canal ya creado.
      notificationManager.createNotificationChannel(channel)
    }
    if (notificationManager.getNotificationChannel(MISSED) == null) {
      notificationManager.createNotificationChannel(
        NotificationChannel(MISSED, "Alarmas perdidas", NotificationManager.IMPORTANCE_DEFAULT),
      )
    }
  }

  private fun icon(context: Context): Int =
    context.resources
      .getIdentifier("notification_icon", "drawable", context.packageName)
      .takeIf { it != 0 }
      ?: context.applicationInfo.icon

  private fun activityIntent(context: Context, alarm: StoredAlarm): PendingIntent {
    val intent =
      Intent(context, AlarmActivity::class.java)
        .putExtra("id", alarm.id)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    return PendingIntent.getActivity(
      context,
      alarm.id.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  fun showRinging(context: Context, alarm: StoredAlarm) {
    ensureChannels(context)
    AlarmStore.setRinging(context, alarm)
    manager(context).notify(alarm.id.hashCode(), buildRinging(context, alarm))
    AlarmSoundService.start(context, alarm.id)
  }

  fun buildRinging(context: Context, alarm: StoredAlarm): Notification {
    ensureChannels(context)
    val screen = activityIntent(context, alarm)
    val done =
      PendingIntent.getBroadcast(
        context,
        (alarm.id + "|hecho").hashCode(),
        Intent(context, ActionReceiver::class.java)
          .setAction(AlarmScheduler.DONE)
          .putExtra("id", alarm.id),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    val snooze =
      PendingIntent.getBroadcast(
        context,
        (alarm.id + "|posponer").hashCode(),
        Intent(context, ActionReceiver::class.java)
          .setAction(AlarmScheduler.SNOOZE)
          .putExtra("id", alarm.id),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    return NotificationCompat.Builder(context, RINGING)
      .setSmallIcon(icon(context))
      .setContentTitle(alarm.title)
      .setContentText(alarm.body)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setAutoCancel(false)
      .setFullScreenIntent(screen, true)
      .setContentIntent(screen)
      .addAction(0, "Hecho", done)
      .addAction(0, "Posponer 10 min", snooze)
      .build()
  }

  fun stopRinging(context: Context, id: String) {
    manager(context).cancel(id.hashCode())
    AlarmStore.removeRinging(context, id)
    if (AlarmStore.latestRinging(context) == null) {
      AlarmSoundService.stop(context)
    }
    AlarmScheduler.cancelTimeout(context, id)
    context.sendBroadcast(
      Intent("com.ander1705.faro.taskalarms.CLOSE")
        .setPackage(context.packageName)
        .putExtra("id", id),
    )
  }

  fun showMissed(context: Context, alarm: StoredAlarm) {
    ensureChannels(context)
    val launch =
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        PendingIntent.getActivity(
          context,
          (alarm.id + "|app").hashCode(),
          it,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
      }
    val notification =
      NotificationCompat.Builder(context, MISSED)
        .setSmallIcon(icon(context))
        .setContentTitle(alarm.title)
        .setContentText("Alarma perdida · era a las ${alarm.dueLabel}")
        .setContentIntent(launch)
        .setAutoCancel(true)
        .build()
    manager(context).notify((alarm.id + "|perdida").hashCode(), notification)
  }
}
