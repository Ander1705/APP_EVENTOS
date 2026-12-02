package com.ander1705.faro.taskalarms

import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.IBinder
import android.os.VibrationEffect
import android.os.VibrationAttributes
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.content.ContextCompat

// Mantiene el sonido y la vibración mientras haya alarmas activas.
class AlarmSoundService : Service() {
  private var player: MediaPlayer? = null
  private var vibrator: Vibrator? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val id = intent?.getStringExtra("id")
    val alarm = id?.let { AlarmStore.getRinging(this, it) }
    if (alarm == null) {
      stopSelf()
      return START_NOT_STICKY
    }

    val notification = AlarmNotifier.buildRinging(this, alarm)
    if (Build.VERSION.SDK_INT >= 29) {
      startForeground(
        alarm.id.hashCode(),
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK,
      )
    } else {
      startForeground(alarm.id.hashCode(), notification)
    }
    stopPlayback()
    startPlayback()
    return START_STICKY
  }

  private fun startPlayback() {
    val attributes =
      AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
    val candidates =
      listOf(
        RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM),
        RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM),
        RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE),
        RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
      ).filterNotNull()
    for (uri in candidates) {
      val next = MediaPlayer()
      try {
        next.setAudioAttributes(attributes)
        next.isLooping = true
        next.setDataSource(this, uri)
        next.prepare()
        next.start()
        player = next
        break
      } catch (_: Exception) {
        next.release()
      }
    }
    startVibration(attributes)
  }

  private fun startVibration(attributes: AudioAttributes) {
    vibrator =
      if (Build.VERSION.SDK_INT >= 31) {
        (getSystemService(VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        (getSystemService(VIBRATOR_SERVICE) as Vibrator)
      }
    val pattern = longArrayOf(0, 800, 400, 800, 1200)
    val target = vibrator ?: return
    if (Build.VERSION.SDK_INT >= 33) {
      val vibrationAttributes = VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM)
      if (target.hasAmplitudeControl()) {
        target.vibrate(VibrationEffect.createWaveform(pattern, intArrayOf(0, 255, 0, 255, 0), 0), vibrationAttributes)
      } else {
        target.vibrate(VibrationEffect.createWaveform(pattern, 0), vibrationAttributes)
      }
    } else if (Build.VERSION.SDK_INT >= 26) {
      // Antes de Android 13 la única forma de marcar la vibración como de alarma es con AudioAttributes.
      @Suppress("DEPRECATION")
      if (target.hasAmplitudeControl()) {
        target.vibrate(VibrationEffect.createWaveform(pattern, intArrayOf(0, 255, 0, 255, 0), 0), attributes)
      } else {
        target.vibrate(VibrationEffect.createWaveform(pattern, 0), attributes)
      }
    } else {
      @Suppress("DEPRECATION")
      target.vibrate(pattern, 0)
    }
  }

  private fun stopPlayback() {
    player?.stop()
    player?.release()
    player = null
    vibrator?.cancel()
    vibrator = null
  }

  override fun onDestroy() {
    stopPlayback()
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  companion object {
    fun start(context: android.content.Context, id: String) {
      try {
        val intent = Intent(context, AlarmSoundService::class.java).putExtra("id", id)
        ContextCompat.startForegroundService(context, intent)
      } catch (_: Exception) {
      }
    }

    fun stop(context: android.content.Context) {
      context.stopService(Intent(context, AlarmSoundService::class.java))
    }
  }
}
