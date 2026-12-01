package com.ander1705.faro.taskalarms

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

// Representa los datos que JavaScript envía al programar una alarma.
class AlarmRequest : Record {
  @Field val id: String = ""
  @Field val fireAt: Double = 0.0
  @Field val title: String = ""
  @Field val body: String = ""
  @Field val dueLabel: String = ""
  @Field val taskId: String = ""
}

// Expone al código JavaScript las acciones nativas de alarmas.
class TaskAlarmsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  companion object {
    var current: TaskAlarmsModule? = null

    fun emitActionsAvailable() {
      current?.sendEvent("onActionsAvailable", mapOf<String, Any>())
    }
  }

  override fun definition() = ModuleDefinition {
    Name("TaskAlarms")
    Events("onActionsAvailable")
    OnCreate { current = this@TaskAlarmsModule }
    OnDestroy {
      if (current === this@TaskAlarmsModule) {
        current = null
      }
    }

    AsyncFunction("schedule") { request: AlarmRequest ->
      AlarmScheduler.schedule(
        context,
        StoredAlarm(
          request.id,
          request.taskId,
          request.fireAt.toLong(),
          request.title,
          request.body,
          request.dueLabel,
        ),
      )
    }
    AsyncFunction("cancel") { id: String ->
      AlarmScheduler.cancel(context, id)
    }
    AsyncFunction("cancelAll") {
      AlarmScheduler.cancelAll(context)
    }
    Function("consumeActions") {
      val actions: List<Map<String, Any>> =
        AlarmStore.consumeActions(context).map {
          mapOf("action" to it.action, "taskId" to it.taskId, "at" to it.at.toDouble())
        }
      actions
    }
    Function("canUseFullScreenIntent") {
      Build.VERSION.SDK_INT < 34 ||
        (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager)
          .canUseFullScreenIntent()
    }
    Function("openFullScreenIntentSettings") {
      val intent =
        if (Build.VERSION.SDK_INT >= 34) {
          Intent(
            Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
            Uri.parse("package:${context.packageName}"),
          )
        } else {
          Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
        }
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
  }
}
