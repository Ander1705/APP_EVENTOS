package com.ander1705.faro.taskalarms

import android.content.Context
import android.content.SharedPreferences
import android.os.UserManager
import org.json.JSONArray
import org.json.JSONObject

// Guarda las alarmas y acciones nativas entre aperturas de la aplicación.
data class StoredAlarm(
  val id: String,
  val taskId: String,
  val fireAt: Long,
  val title: String,
  val body: String,
  val dueLabel: String,
)

// Representa una acción de alarma pendiente para JavaScript.
data class StoredAction(val action: String, val taskId: String, val at: Long)

// Persiste alarmas activas, en curso y acciones pendientes.
object AlarmStore {
  private const val PREFS = "faro_task_alarms"
  private const val SCHEDULED = "scheduled"
  private const val RINGING = "ringing"
  private const val ACTIONS = "actions"

  @Volatile private var migrated = false

  // Almacenamiento "protegido por dispositivo": se puede leer después de reiniciar aunque el
  // celular no se haya desbloqueado. Así las alarmas vuelven a programarse y suenan igual.
  private fun prefs(context: Context): SharedPreferences {
    val storage = context.createDeviceProtectedStorageContext()
    if (!migrated) {
      val users = context.getSystemService(Context.USER_SERVICE) as UserManager
      // Mueve una sola vez los datos guardados por versiones anteriores de Faro.
      if (users.isUserUnlocked) {
        storage.moveSharedPreferencesFrom(context, PREFS)
        migrated = true
      }
    }
    return storage.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
  }

  private fun encode(alarm: StoredAlarm) =
    JSONObject()
      .put("id", alarm.id)
      .put("taskId", alarm.taskId)
      .put("fireAt", alarm.fireAt)
      .put("title", alarm.title)
      .put("body", alarm.body)
      .put("dueLabel", alarm.dueLabel)

  private fun decode(value: JSONObject) =
    StoredAlarm(
      value.getString("id"),
      value.getString("taskId"),
      value.getLong("fireAt"),
      value.getString("title"),
      value.getString("body"),
      value.getString("dueLabel"),
    )

  private fun values(context: Context, key: String): JSONObject =
    try {
      JSONObject(prefs(context).getString(key, "{}") ?: "{}")
    } catch (_: Exception) {
      JSONObject()
    }

  private fun write(context: Context, key: String, value: JSONObject) {
    prefs(context).edit().putString(key, value.toString()).apply()
  }

  @Synchronized
  fun save(context: Context, alarm: StoredAlarm) {
    write(context, SCHEDULED, values(context, SCHEDULED).put(alarm.id, encode(alarm)))
  }

  @Synchronized
  fun get(context: Context, id: String): StoredAlarm? =
    values(context, SCHEDULED).optJSONObject(id)?.let(::decode)

  @Synchronized
  fun remove(context: Context, id: String) {
    val value = values(context, SCHEDULED)
    value.remove(id)
    write(context, SCHEDULED, value)
  }

  @Synchronized
  fun all(context: Context): List<StoredAlarm> {
    val value = values(context, SCHEDULED)
    return (0 until value.length()).mapNotNull { index ->
      value
        .optJSONObject(value.names()?.optString(index) ?: "")
        ?.let { alarm -> runCatching { decode(alarm) }.getOrNull() }
    }
  }

  @Synchronized
  fun clear(context: Context) {
    write(context, SCHEDULED, JSONObject())
  }

  @Synchronized
  fun setRinging(context: Context, alarm: StoredAlarm) {
    write(context, RINGING, values(context, RINGING).put(alarm.id, encode(alarm)))
  }

  @Synchronized
  fun getRinging(context: Context, id: String): StoredAlarm? =
    values(context, RINGING).optJSONObject(id)?.let(::decode)

  @Synchronized
  fun latestRinging(context: Context): StoredAlarm? {
    val value = values(context, RINGING)
    val names = value.names() ?: return null
    return (0 until names.length())
      .mapNotNull { index ->
        value
          .optJSONObject(names.optString(index))
          ?.let { alarm -> runCatching { decode(alarm) }.getOrNull() }
      }
      .maxByOrNull { it.fireAt }
  }

  @Synchronized
  fun removeRinging(context: Context, id: String) {
    val value = values(context, RINGING)
    value.remove(id)
    write(context, RINGING, value)
  }

  @Synchronized
  fun addAction(context: Context, action: String, taskId: String, at: Long) {
    val list =
      try {
        JSONArray(prefs(context).getString(ACTIONS, "[]") ?: "[]")
      } catch (_: Exception) {
        JSONArray()
      }
    list.put(JSONObject().put("action", action).put("taskId", taskId).put("at", at))
    prefs(context).edit().putString(ACTIONS, list.toString()).apply()
  }

  @Synchronized
  fun consumeActions(context: Context): List<StoredAction> {
    val preferences = prefs(context)
    val list =
      try {
        JSONArray(preferences.getString(ACTIONS, "[]") ?: "[]")
      } catch (_: Exception) {
        JSONArray()
      }
    preferences.edit().remove(ACTIONS).apply()
    return (0 until list.length()).mapNotNull { index ->
      list.optJSONObject(index)?.let {
        runCatching {
          StoredAction(it.getString("action"), it.getString("taskId"), it.getLong("at"))
        }.getOrNull()
      }
    }
  }
}
