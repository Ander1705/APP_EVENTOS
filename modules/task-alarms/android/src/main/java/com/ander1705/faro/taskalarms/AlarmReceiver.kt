package com.ander1705.faro.taskalarms

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

// Recibe la señal que inicia una alarma programada.
class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != AlarmScheduler.FIRE) return
    val id = intent.getStringExtra("id") ?: return
    val alarm = AlarmStore.get(context, id) ?: return
    AlarmStore.remove(context, id)
    AlarmNotifier.showRinging(context, alarm)
    AlarmScheduler.scheduleTimeout(context, id, System.currentTimeMillis() + 10 * 60 * 1000)
  }
}

// Recibe las acciones de completar, posponer y cerrar una alarma.
class ActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.getStringExtra("id") ?: return
    when (intent.action) {
      AlarmScheduler.DONE -> AlarmActions.done(context, id)
      AlarmScheduler.SNOOZE -> AlarmActions.snooze(context, id)
      AlarmScheduler.TIMEOUT -> AlarmActions.timeout(context, id)
    }
  }
}

// Restaura las alarmas pendientes al reiniciar o actualizar la aplicación.
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (
      intent.action == Intent.ACTION_LOCKED_BOOT_COMPLETED ||
        intent.action == Intent.ACTION_BOOT_COMPLETED ||
        intent.action == Intent.ACTION_MY_PACKAGE_REPLACED
    ) {
      AlarmScheduler.rearmAll(context, System.currentTimeMillis())
    }
  }
}
