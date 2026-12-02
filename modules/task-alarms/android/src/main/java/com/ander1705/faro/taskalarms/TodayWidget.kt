package com.ander1705.faro.taskalarms

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

// Widget "Lo que sigue". Faro guarda aquí las tareas pendientes de hoy y mañana (ya ordenadas);
// el widget las dibuja sin abrir JavaScript, así funciona con la app cerrada.
class TodayWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    TodayWidget.render(context, manager, ids)
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    if (intent.action == TodayWidget.ACTION_REFRESH) TodayWidget.refresh(context)
  }
}

object TodayWidget {
  const val ACTION_REFRESH = "com.ander1705.faro.WIDGET_REFRESH"
  private const val PREFS = "faro_widget"
  private const val KEY = "tasks"
  private val spanish = Locale.forLanguageTag("es")
  private val rows = listOf(
    Triple(R.id.faro_widget_row1, R.id.faro_widget_time1, R.id.faro_widget_title1),
    Triple(R.id.faro_widget_row2, R.id.faro_widget_time2, R.id.faro_widget_title2),
    Triple(R.id.faro_widget_row3, R.id.faro_widget_time3, R.id.faro_widget_title3),
  )

  private data class Item(val id: String, val title: String, val date: String, val time: String?, val alarm: Boolean)

  fun save(context: Context, json: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
    refresh(context)
  }

  /** Quita una tarea marcada "Hecho" en la alarma, sin esperar a que Faro se abra. */
  fun remove(context: Context, taskId: String) {
    val raw = try {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null)
    } catch (_: IllegalStateException) {
      null // Celular sin desbloquear tras reiniciar: Faro lo corrige al abrirse.
    } ?: return
    val kept = JSONArray()
    try {
      val array = JSONArray(raw)
      for (i in 0 until array.length()) {
        val item = array.getJSONObject(i)
        if (item.optString("id") != taskId) kept.put(item)
      }
    } catch (_: Exception) {
      return
    }
    save(context, kept.toString())
  }

  fun refresh(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    val ids = manager.getAppWidgetIds(ComponentName(context, TodayWidgetProvider::class.java))
    if (ids.isNotEmpty()) render(context, manager, ids)
  }

  fun render(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val views = build(context)
    for (id in ids) manager.updateAppWidget(id, views)
    scheduleMidnight(context)
  }

  private fun read(context: Context): List<Item> {
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null) ?: return emptyList()
    return try {
      val array = JSONArray(raw)
      (0 until array.length()).map { i ->
        val item: JSONObject = array.getJSONObject(i)
        Item(
          id = item.getString("id"),
          title = item.getString("title"),
          date = item.getString("date"),
          time = if (item.isNull("time")) null else item.getString("time"),
          alarm = item.optBoolean("alarm"),
        )
      }
    } catch (_: Exception) {
      emptyList()
    }
  }

  private fun day(offset: Int): String {
    val calendar = Calendar.getInstance()
    calendar.add(Calendar.DAY_OF_YEAR, offset)
    return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(calendar.time)
  }

  private fun build(context: Context): RemoteViews {
    val views = RemoteViews(context.packageName, R.layout.faro_widget)
    val items = read(context)
    val today = items.filter { it.date == day(0) }
    val next = today.firstOrNull()
    // Tocar cualquier parte del widget abre Faro; las filas y la tarea principal abren su detalle.
    views.setOnClickPendingIntent(R.id.faro_widget_root, launch(context))
    views.setOnClickPendingIntent(R.id.faro_widget_more, launch(context))
    views.setOnClickPendingIntent(R.id.faro_widget_add, open(context, "faro://nueva", 1))

    if (next == null) {
      val tomorrow = items.firstOrNull { it.date == day(1) }
      views.setViewVisibility(R.id.faro_widget_kicker_row, View.GONE)
      views.setViewVisibility(R.id.faro_widget_divider, View.GONE)
      views.setViewVisibility(R.id.faro_widget_more, View.GONE)
      for ((row, _, _) in rows) views.setViewVisibility(row, View.GONE)
      views.setTextViewText(R.id.faro_widget_title, "Hoy está libre")
      views.setTextViewText(
        R.id.faro_widget_meta,
        if (tomorrow == null) "Mañana también"
        else "Mañana: ${tomorrow.title}${tomorrow.time?.let { " · $it" } ?: ""}",
      )
      views.setOnClickPendingIntent(R.id.faro_widget_next, launch(context))
      return views
    }

    views.setViewVisibility(R.id.faro_widget_kicker_row, View.VISIBLE)
    views.setTextViewText(R.id.faro_widget_kicker, "SIGUE")
    views.setTextViewText(R.id.faro_widget_title, next.title)
    views.setTextViewText(
      R.id.faro_widget_meta,
      (next.time ?: "Todo el día") + if (next.alarm) " · Modo alarma" else "",
    )
    views.setOnClickPendingIntent(R.id.faro_widget_next, openTask(context, next.id, 3))

    val rest = today.drop(1)
    views.setViewVisibility(R.id.faro_widget_divider, if (rest.isEmpty()) View.GONE else View.VISIBLE)
    rows.forEachIndexed { index, (row, time, title) ->
      val item = rest.getOrNull(index)
      if (item == null) {
        views.setViewVisibility(row, View.GONE)
      } else {
        views.setViewVisibility(row, View.VISIBLE)
        views.setTextViewText(time, item.time ?: "Todo el día")
        views.setTextViewText(title, item.title)
        views.setOnClickPendingIntent(row, openTask(context, item.id, 10 + index))
      }
    }
    val hidden = rest.size - rows.size
    views.setViewVisibility(R.id.faro_widget_more, if (hidden > 0) View.VISIBLE else View.GONE)
    views.setTextViewText(R.id.faro_widget_more, "+$hidden más")
    return views
  }

  // La forma estándar de "abrir la app": funciona igual en desarrollo y en el APK final.
  private fun launch(context: Context): PendingIntent {
    val intent = (context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent())
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
    return PendingIntent.getActivity(
      context,
      2,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun openTask(context: Context, id: String, code: Int) =
    open(context, "faro://tarea/${Uri.encode(id)}", code)

  private fun open(context: Context, uri: String, code: Int): PendingIntent {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(uri))
      .setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(
      context,
      code,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  // Alarma inexacta (no necesita permisos): basta con cambiar de día unos minutos después de medianoche.
  private fun scheduleMidnight(context: Context) {
    val at = Calendar.getInstance().apply {
      add(Calendar.DAY_OF_YEAR, 1)
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 1)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    val intent = Intent(context, TodayWidgetProvider::class.java).setAction(ACTION_REFRESH)
    val pending = PendingIntent.getBroadcast(
      context,
      7001,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    manager.set(AlarmManager.RTC, at.timeInMillis, pending)
  }
}
