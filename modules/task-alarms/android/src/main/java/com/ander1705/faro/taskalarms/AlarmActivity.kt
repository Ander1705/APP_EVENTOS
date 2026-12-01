package com.ander1705.faro.taskalarms

import android.animation.ValueAnimator
import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioAttributes
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.WindowManager
import android.widget.Button
import android.widget.ImageView
import android.widget.TextView
import java.util.Calendar

// Muestra la pantalla de alarma y controla su sonido, vibración y acciones.
class AlarmActivity : Activity() {
  private val handler = Handler(Looper.getMainLooper())
  private var alarm: StoredAlarm? = null
  private var vibrator: Vibrator? = null
  private var receiverRegistered = false
  private val closeReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      if (intent.getStringExtra("id") == alarm?.id) finish()
    }
  }
  private val clockUpdate = object : Runnable {
    override fun run() {
      updateClock()
      handler.postDelayed(this, 30_000)
    }
  }
  private var glowAnimator: ValueAnimator? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= 27) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      run {
        window.addFlags(
          WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON,
        )
      }
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    setContentView(R.layout.faro_alarm_activity)
    registerClose()
    loadAlarm(intent)
    startGlow()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    loadAlarm(intent)
  }

  private fun loadAlarm(intent: Intent?) {
    val id = intent?.getStringExtra("id")
    alarm = id?.let { AlarmStore.getRinging(this, it) } ?: AlarmStore.latestRinging(this)
    val current = alarm ?: run {
      finish()
      return
    }
    findViewById<TextView>(R.id.alarm_kicker).text = "MODO ALARMA"
    findViewById<TextView>(R.id.alarm_title).text = current.title
    findViewById<TextView>(R.id.alarm_body).text = current.body
    findViewById<TextView>(R.id.alarm_title).announceForAccessibility("Alarma: ${current.title}")
    findViewById<Button>(R.id.alarm_done).setOnClickListener {
      AlarmActions.done(this, current.id)
      finish()
    }
    findViewById<Button>(R.id.alarm_snooze).setOnClickListener {
      AlarmActions.snooze(this, current.id)
      finish()
    }
    updateClock()
  }

  private fun updateClock() {
    val calendar = Calendar.getInstance()
    val hour = calendar.get(Calendar.HOUR).let { if (it == 0) 12 else it }
    findViewById<TextView>(R.id.alarm_time).text =
      String.format(java.util.Locale.getDefault(), "%d:%02d", hour, calendar.get(Calendar.MINUTE))
    findViewById<TextView>(R.id.alarm_period).text =
      if (calendar.get(Calendar.AM_PM) == Calendar.AM) "a. m." else "p. m."
  }

  private fun startVibration() {
    vibrator =
      if (Build.VERSION.SDK_INT >= 31) {
        (getSystemService(VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        (getSystemService(VIBRATOR_SERVICE) as Vibrator)
      }
    val pattern = longArrayOf(0, 800, 400, 800, 1200)
    val attributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
    if (Build.VERSION.SDK_INT >= 26) {
      vibrator?.vibrate(VibrationEffect.createWaveform(pattern, 0), attributes)
    } else {
      @Suppress("DEPRECATION")
      vibrator?.vibrate(pattern, 0)
    }
  }

  private fun startGlow() {
    val view = findViewById<ImageView>(R.id.alarm_glow)
    if (Build.VERSION.SDK_INT >= 26 && !ValueAnimator.areAnimatorsEnabled()) {
      view.alpha = 1f
      return
    }
    glowAnimator =
      ValueAnimator.ofFloat(0.55f, 1f).apply {
        duration = 1600
        repeatMode = ValueAnimator.REVERSE
        repeatCount = ValueAnimator.INFINITE
        addUpdateListener { view.alpha = it.animatedValue as Float }
        start()
      }
  }

  private fun registerClose() {
    val filter = IntentFilter("com.ander1705.faro.taskalarms.CLOSE")
    if (Build.VERSION.SDK_INT >= 33) {
      registerReceiver(closeReceiver, filter, RECEIVER_NOT_EXPORTED)
    } else {
      @Suppress("DEPRECATION")
      registerReceiver(closeReceiver, filter)
    }
    receiverRegistered = true
  }

  override fun onResume() {
    super.onResume()
    startVibration()
    updateClock()
    handler.post(clockUpdate)
  }

  override fun onPause() {
    super.onPause()
    handler.removeCallbacks(clockUpdate)
    vibrator?.cancel()
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    glowAnimator?.cancel()
    vibrator?.cancel()
    if (receiverRegistered) unregisterReceiver(closeReceiver)
    super.onDestroy()
  }

  @Suppress("DEPRECATION")
  override fun onBackPressed() {}
}
