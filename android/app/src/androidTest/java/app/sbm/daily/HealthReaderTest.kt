package app.sbm.daily

import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.metadata.Device
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.BeforeClass
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Against the real Health Connect of an emulator. What it puts there stays, and the walk through the
 * whole app (e2e/android) reads it afterwards.
 */
@RunWith(AndroidJUnit4::class)
class HealthReaderTest {
    private val client = HealthConnectClient.getOrCreate(InstrumentationRegistry.getInstrumentation().targetContext)
    private val reader = HealthReader(client)
    private val today = LocalDate.now()
    private val watch = Metadata.autoRecorded(Device(type = Device.TYPE_WATCH))

    private fun moment(day: LocalDate, hour: Int, minute: Int): Instant =
        LocalDateTime.of(day, java.time.LocalTime.of(hour, minute)).atZone(ZoneId.systemDefault()).toInstant()

    private fun steps(day: LocalDate, hour: Int, count: Long) =
        StepsRecord(moment(day, hour, 0), null, moment(day, hour, 30), null, count, watch)

    private fun workout(kind: Int, from: Instant, to: Instant) = ExerciseSessionRecord(from, null, to, null, watch, kind)

    private fun sleep(from: Instant, to: Instant) = SleepSessionRecord(from, null, to, null, watch)

    @Before
    fun fill() = runBlocking {
        val all = TimeRangeFilter.after(Instant.EPOCH)
        client.deleteRecords(StepsRecord::class, all)
        client.deleteRecords(SleepSessionRecord::class, all)
        client.deleteRecords(ExerciseSessionRecord::class, all)
        val yesterday = today.minusDays(1)
        val before = today.minusDays(2)
        client.insertRecords(
            listOf<Record>(
                steps(yesterday, 8, 3000),
                steps(yesterday, 18, 5432),
                steps(before, 9, 7100),
                sleep(moment(before, 23, 0), moment(yesterday, 6, 30)),
                sleep(moment(yesterday, 14, 0), moment(yesterday, 14, 40)),
                workout(ExerciseSessionRecord.EXERCISE_TYPE_RUNNING, moment(yesterday, 18, 0), moment(yesterday, 18, 32)),
                workout(ExerciseSessionRecord.EXERCISE_TYPE_WALKING, moment(yesterday, 20, 0), moment(yesterday, 20, 15)),
                workout(ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING, moment(before, 7, 0), moment(before, 7, 45)),
            ),
        )
        Unit
    }

    @Test
    fun addsUpTheStepsOfEachDay() = runBlocking {
        val found = reader.steps(today.minusDays(29), today)
        assertEquals(
            listOf(HealthReader.DaySteps(today.minusDays(2), 7100), HealthReader.DaySteps(today.minusDays(1), 8432)),
            found,
        )
    }

    @Test
    fun findsEverySleep() = runBlocking {
        val found = reader.sleep(today.minusDays(29), today).sortedBy { it.start }
        val yesterday = today.minusDays(1)
        assertEquals(
            listOf(
                HealthReader.Sleep(moment(today.minusDays(2), 23, 0), moment(yesterday, 6, 30)),
                HealthReader.Sleep(moment(yesterday, 14, 0), moment(yesterday, 14, 40)),
            ),
            found,
        )
    }

    @Test
    fun findsTheNightBeforeTheFirstDay() = runBlocking {
        val yesterday = today.minusDays(1)
        assertEquals(2, reader.sleep(yesterday, today).size)
    }

    /** The numbers are those that src/domain/workouts.ts knows them by. */
    @Test
    fun findsEveryWorkoutOfTheDaysAskedFor() = runBlocking {
        val yesterday = today.minusDays(1)
        val run = HealthReader.Workout(56, moment(yesterday, 18, 0), moment(yesterday, 18, 32))
        val walk = HealthReader.Workout(79, moment(yesterday, 20, 0), moment(yesterday, 20, 15))
        val weights = HealthReader.Workout(81, moment(today.minusDays(2), 7, 0), moment(today.minusDays(2), 7, 45))
        assertEquals(listOf(run, walk), reader.workouts(yesterday, today).sortedBy { it.start })
        assertEquals(listOf(weights, run, walk), reader.workouts(today.minusDays(29), today).sortedBy { it.start })
    }

    @Test
    fun knowsWhatIsAllowed() = runBlocking {
        val granted = reader.granted()
        assertEquals(true, granted.containsAll(setOf(HealthReader.STEPS, HealthReader.SLEEP, HealthReader.WORKOUTS)))
    }

    companion object {
        /**
         * Allowed on Health Connect's own screen, as a person does it. Only that puts an app on the list
         * whose steps Health Connect adds up. Allowed by a command, its steps are stored but not counted.
         */
        @BeforeClass
        @JvmStatic
        fun allow() {
            val device = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
            fun tap(words: String) {
                val found = device.wait(Until.findObject(By.text(words)), 60_000)
                    ?: error("No \"$words\". On the screen: ${device.findObjects(By.textStartsWith("")).map { it.text }}")
                found.click()
            }
            ActivityScenario.launch(MainActivity::class.java).use { app ->
                app.onActivity {
                    it.requestPermissions(
                        arrayOf(
                            HealthReader.STEPS,
                            HealthReader.SLEEP,
                            HealthReader.WORKOUTS,
                            HealthPermission.getWritePermission(StepsRecord::class),
                            HealthPermission.getWritePermission(SleepSessionRecord::class),
                            HealthPermission.getWritePermission(ExerciseSessionRecord::class),
                        ),
                        1,
                    )
                }
                tap("Allow all")
                tap("Allow")
                device.wait(Until.hasObject(By.pkg("app.sbm.daily").depth(0)), 30_000)
            }
        }
    }
}
