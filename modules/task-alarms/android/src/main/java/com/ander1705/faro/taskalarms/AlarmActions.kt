package com.ander1705.faro.taskalarms

import android.content.Context

// Ejecuta las acciones disponibles mientras una alarma está sonando.
object AlarmActions {
  fun done(context: Context, id: String) {
    val alarm = AlarmStore.getRinging(context, id) ?: return
    AlarmNotifier.stopRinging(context, id)
    AlarmStore.addAction(context, "hecho", alarm.taskId, System.currentTimeMillis())
    TodayWidget.remove(context, alarm.taskId)
    TaskAlarmsModule.emitActionsAvailable()
  }

  fun snooze(context: Context, id: String) {
    val alarm = AlarmStore.getRinging(context, id) ?: return
    AlarmNotifier.stopRinging(context, id)
    val at = System.currentTimeMillis()
    val until = at + 10 * 60 * 1000
    AlarmScheduler.schedule(
      context,
      alarm.copy(
        id = "${alarm.taskId}|pospuesto|$until",
        fireAt = until,
        body = "Sigue pendiente · era a las ${alarm.dueLabel}",
      ),
    )
    AlarmStore.addAction(context, "posponer", alarm.taskId, at)
    TaskAlarmsModule.emitActionsAvailable()
  }

  fun timeout(context: Context, id: String) {
    val alarm = AlarmStore.getRinging(context, id) ?: return
    AlarmNotifier.stopRinging(context, id)
    AlarmNotifier.showMissed(context, alarm)
  }
}
