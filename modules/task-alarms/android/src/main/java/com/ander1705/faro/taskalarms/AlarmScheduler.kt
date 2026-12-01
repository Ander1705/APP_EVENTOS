package com.ander1705.faro.taskalarms

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

// Programa, cancela y restaura las alarmas del dispositivo.
object AlarmScheduler {
  const val FIRE = "com.ander1705.faro.taskalarms.FIRE"
  const val DONE = "com.ander1705.faro.taskalarms.DONE"
  const val SNOOZE = "com.ander1705.faro.taskalarms.SNOOZE"
  const val TIMEOUT = "com.ander1705.faro.taskalarms.TIMEOUT"

  fun schedule(context: Context, alarm: StoredAlarm) {
    if (alarm.fireAt <= System.currentTimeMillis()) return

    AlarmStore.save(context, alarm)
    val intent =
      Intent(context, AlarmReceiver::class.java)
        .setAction(FIRE)
        .putExtra("id", alarm.id)
    val fire =
      PendingIntent.getBroadcast(
        context,
        alarm.id.hashCode(),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    val launch =
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        PendingIntent.getActivity(
          context,
          0,
          it,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
      }
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val info = AlarmManager.AlarmClockInfo(alarm.fireAt, launch)

    if (Build.VERSION.SDK_INT >= 31 && !manager.canScheduleExactAlarms()) {
      // Sin permiso de alarmas exactas Android no deja setAlarmClock.
      manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, alarm.fireAt, fire)
    } else {
      manager.setAlarmClock(info, fire)
    }
  }

  fun cancel(context: Context, id: String) {
    val intent =
      Intent(context, AlarmReceiver::class.java)
        .setAction(FIRE)
        .putExtra("id", id)
    val pendingIntent =
      PendingIntent.getBroadcast(
        context,
        id.hashCode(),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(pendingIntent)
    AlarmStore.remove(context, id)
  }

  fun cancelAll(context: Context) {
    AlarmStore.all(context).forEach { cancel(context, it.id) }
    AlarmStore.clear(context)
  }

  fun rearmAll(context: Context, now: Long) {
    AlarmStore.all(context).forEach {
      if (it.fireAt > now) {
        schedule(context, it)
      } else {
        AlarmStore.remove(context, it.id)
        AlarmNotifier.showMissed(context, it)
      }
    }
  }

  fun scheduleTimeout(context: Context, id: String, at: Long) {
    val intent =
      Intent(context, ActionReceiver::class.java)
        .setAction(TIMEOUT)
        .putExtra("id", id)
    val pendingIntent =
      PendingIntent.getBroadcast(
        context,
        (id + "|corte").hashCode(),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    if (Build.VERSION.SDK_INT >= 31 && !manager.canScheduleExactAlarms()) {
      manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pendingIntent)
    } else {
      manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pendingIntent)
    }
  }

  fun cancelTimeout(context: Context, id: String) {
    val intent =
      Intent(context, ActionReceiver::class.java)
        .setAction(TIMEOUT)
        .putExtra("id", id)
    val pendingIntent =
      PendingIntent.getBroadcast(
        context,
        (id + "|corte").hashCode(),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(pendingIntent)
  }
}
