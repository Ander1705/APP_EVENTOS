package com.ander1705.faro.taskalarms

import android.app.NotificationManager
import android.media.AudioManager
import android.content.Context
import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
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
    Function("isIgnoringBatteryOptimizations") {
      val manager = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      manager.isIgnoringBatteryOptimizations(context.packageName)
    }
    Function("requestIgnoreBatteryOptimizations") {
      try {
        val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${context.packageName}"))
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      } catch (_: Exception) {
        val intent = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }
    Function("updateWidget") { json: String ->
      TodayWidget.save(context, json)
    }
    Function("getBrand") {
      mapOf("brand" to Build.BRAND, "manufacturer" to Build.MANUFACTURER)
    }
    // Pantallas propias de cada fabricante (pueden cambiar entre versiones): se prueba una por una
    // y, si ninguna existe en este celular, se abre la información de la app.
    Function("openBrandSettings") { kind: String ->
      val candidates = if (kind == "autostart") AUTOSTART_SCREENS else BACKGROUND_SCREENS
      for ((pkg, cls) in candidates) {
        try {
          val intent = Intent().setComponent(ComponentName(pkg, cls))
          context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
          return@Function
        } catch (_: Exception) {
        }
      }
      val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    Function("getAlarmVolume") {
      val manager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      mapOf("current" to manager.getStreamVolume(AudioManager.STREAM_ALARM), "max" to manager.getStreamMaxVolume(AudioManager.STREAM_ALARM))
    }
    Function("raiseAlarmVolume") {
      try {
        val manager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val target = kotlin.math.ceil(manager.getStreamMaxVolume(AudioManager.STREAM_ALARM) * 0.8).toInt()
        manager.setStreamVolume(AudioManager.STREAM_ALARM, target, AudioManager.FLAG_SHOW_UI)
      } catch (_: Exception) {
      }
    }
  }
}

private val AUTOSTART_SCREENS = listOf(
  "com.miui.securitycenter" to "com.miui.permcenter.autostart.AutoStartManagementActivity",
  "com.coloros.safecenter" to "com.coloros.safecenter.permission.startup.StartupAppListActivity",
  "com.coloros.safecenter" to "com.coloros.safecenter.startupapp.StartupAppListActivity",
  "com.oppo.safe" to "com.oppo.safe.permission.startup.StartupAppListActivity",
  "com.oneplus.security" to "com.oneplus.security.chainlaunch.view.ChainLaunchAppListActivity",
  "com.vivo.permissionmanager" to "com.vivo.permissionmanager.activity.BgStartUpManagerActivity",
  "com.iqoo.secure" to "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager",
  "com.huawei.systemmanager" to "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity",
  "com.hihonor.systemmanager" to "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity",
)

private val BACKGROUND_SCREENS = listOf(
  "com.samsung.android.lool" to "com.samsung.android.sm.battery.ui.BatteryActivity",
  "com.samsung.android.lool" to "com.samsung.android.sm.ui.battery.BatteryActivity",
  "com.huawei.systemmanager" to "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity",
  "com.hihonor.systemmanager" to "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity",
  "com.vivo.abe" to "com.vivo.applicationbehaviorengine.ui.ExcessivePowerManagerActivity",
)
