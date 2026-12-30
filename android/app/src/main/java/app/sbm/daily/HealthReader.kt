package app.sbm.daily

import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import java.time.Instant
import java.time.LocalDate
import java.time.Period
import kotlin.reflect.KClass

/** Everything SBM asks Health Connect. It reads steps, sleep and workouts, and never writes. */
class HealthReader(private val client: HealthConnectClient) {
    data class DaySteps(val day: LocalDate, val steps: Long)

    data class Sleep(val start: Instant, val end: Instant)

    /** The kind is one of ExerciseSessionRecord.EXERCISE_TYPE_... The page knows what they mean. */
    data class Workout(val kind: Int, val start: Instant, val end: Instant)

    suspend fun granted(): Set<String> = client.permissionController.getGrantedPermissions()

    /**
     * Health Connect's own total for each day, which counts a walk once when phone and watch both saw
     * it. A day nobody recorded steps on is left out, which is not the same as zero.
     */
    suspend fun steps(first: LocalDate, last: LocalDate): List<DaySteps> =
        client.aggregateGroupByPeriod(
            AggregateGroupByPeriodRequest(
                metrics = setOf(StepsRecord.COUNT_TOTAL),
                timeRangeFilter = TimeRangeFilter.between(first.atStartOfDay(), last.plusDays(1).atStartOfDay()),
                timeRangeSlicer = Period.ofDays(1),
            ),
        ).mapNotNull { day -> day.result[StepsRecord.COUNT_TOTAL]?.let { DaySteps(day.startTime.toLocalDate(), it) } }

    /** Every sleep that touches these days. The page decides which day it belongs to. */
    suspend fun sleep(first: LocalDate, last: LocalDate): List<Sleep> =
        // Most sleep starts the evening before.
        all(SleepSessionRecord::class, first.minusDays(1), last).map { Sleep(it.startTime, it.endTime) }

    /** Every workout of these days, whatever kind it is. The page decides what counts as exercise. */
    suspend fun workouts(first: LocalDate, last: LocalDate): List<Workout> =
        all(ExerciseSessionRecord::class, first, last).map { Workout(it.exerciseType, it.startTime, it.endTime) }

    private suspend fun <T : Record> all(type: KClass<T>, first: LocalDate, last: LocalDate): List<T> {
        val found = mutableListOf<T>()
        var page: String? = null
        do {
            val answer = client.readRecords(
                ReadRecordsRequest(
                    recordType = type,
                    timeRangeFilter = TimeRangeFilter.between(first.atStartOfDay(), last.plusDays(1).atStartOfDay()),
                    pageToken = page,
                ),
            )
            found += answer.records
            page = answer.pageToken
        } while (!page.isNullOrEmpty())
        return found
    }

    companion object {
        val STEPS = HealthPermission.getReadPermission(StepsRecord::class)
        val SLEEP = HealthPermission.getReadPermission(SleepSessionRecord::class)
        val WORKOUTS = HealthPermission.getReadPermission(ExerciseSessionRecord::class)
    }
}
