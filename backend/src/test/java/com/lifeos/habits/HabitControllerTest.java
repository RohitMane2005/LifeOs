package com.lifeos.habits;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.lifeos.config.SecurityConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(HabitController.class)
@Import(SecurityConfig.class)
class HabitControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private HabitService habitService;

    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());
    }

    private Habit createTestHabit() {
        Habit habit = new Habit();
        habit.setId(1L);
        habit.setUserId(1L);
        habit.setName("Exercise");
        habit.setFrequency(Habit.Frequency.DAILY);
        habit.setTrackingType(Habit.TrackingType.BOOLEAN);
        habit.setStartDate(LocalDate.of(2026, 1, 1));
        habit.setStatus(Habit.HabitStatus.ACTIVE);
        return habit;
    }

    private HabitDto.HabitResponse createTestResponse() {
        return new HabitDto.HabitResponse(
            1L, "Exercise", "Daily workout", "Health",
            Habit.TrackingType.BOOLEAN, null, null,
            Habit.Frequency.DAILY, null,
            LocalDate.of(2026, 1, 1), null,
            Habit.HabitStatus.ACTIVE, 0,
            5, 10, 85.0, 50, true
        );
    }

    @Test
    @DisplayName("GET /api/v1/habits should return list of habits")
    void shouldGetHabits() throws Exception {
        Habit habit = createTestHabit();
        HabitDto.HabitResponse response = createTestResponse();

        when(habitService.getUserHabits(1L, true)).thenReturn(List.of(habit));
        when(habitService.toResponse(any(Habit.class))).thenReturn(response);

        mockMvc.perform(get("/api/v1/habits"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.data").isArray())
            .andExpect(jsonPath("$.data[0].name").value("Exercise"))
            .andExpect(jsonPath("$.data[0].currentStreak").value(5));
    }

    @Test
    @DisplayName("GET /api/v1/habits/{id} should return single habit")
    void shouldGetHabit() throws Exception {
        Habit habit = createTestHabit();
        HabitDto.HabitResponse response = createTestResponse();

        when(habitService.getHabit(1L, 1L)).thenReturn(habit);
        when(habitService.toResponse(habit)).thenReturn(response);

        mockMvc.perform(get("/api/v1/habits/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.name").value("Exercise"));
    }

    @Test
    @DisplayName("POST /api/v1/habits should create habit")
    void shouldCreateHabit() throws Exception {
        Habit habit = createTestHabit();
        HabitDto.HabitResponse response = createTestResponse();

        when(habitService.createHabit(eq(1L), any(HabitDto.CreateRequest.class))).thenReturn(habit);
        when(habitService.toResponse(habit)).thenReturn(response);

        String json = """
            {
                "name": "Exercise",
                "frequency": "DAILY"
            }
            """;

        mockMvc.perform(post("/api/v1/habits")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.name").value("Exercise"));
    }

    @Test
    @DisplayName("POST /api/v1/habits should reject blank name")
    void shouldRejectBlankName() throws Exception {
        String json = """
            {
                "name": "",
                "frequency": "DAILY"
            }
            """;

        mockMvc.perform(post("/api/v1/habits")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("POST /api/v1/habits should reject missing frequency")
    void shouldRejectMissingFrequency() throws Exception {
        String json = """
            {
                "name": "Exercise"
            }
            """;

        mockMvc.perform(post("/api/v1/habits")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("PATCH /api/v1/habits/{id} should update habit")
    void shouldUpdateHabit() throws Exception {
        Habit habit = createTestHabit();
        habit.setName("Morning Exercise");
        HabitDto.HabitResponse response = new HabitDto.HabitResponse(
            1L, "Morning Exercise", null, null,
            Habit.TrackingType.BOOLEAN, null, null,
            Habit.Frequency.DAILY, null,
            LocalDate.of(2026, 1, 1), null,
            Habit.HabitStatus.ACTIVE, 0,
            0, 0, 0.0, 0, false
        );

        when(habitService.updateHabit(eq(1L), eq(1L), any(HabitDto.UpdateRequest.class))).thenReturn(habit);
        when(habitService.toResponse(habit)).thenReturn(response);

        String json = """
            {
                "name": "Morning Exercise"
            }
            """;

        mockMvc.perform(patch("/api/v1/habits/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.name").value("Morning Exercise"));
    }

    @Test
    @DisplayName("POST /api/v1/habits/{id}/logs should create habit log")
    void shouldLogHabit() throws Exception {
        HabitLog log = new HabitLog();
        log.setId(1L);
        log.setHabitId(1L);
        log.setScheduledDate(LocalDate.of(2026, 10, 20));
        log.setCompleted(true);

        HabitDto.LogResponse logResponse = new HabitDto.LogResponse(
            1L, 1L, LocalDate.of(2026, 10, 20), null, true, null
        );

        when(habitService.logHabit(eq(1L), eq(1L), any(HabitDto.LogRequest.class))).thenReturn(log);
        when(habitService.toLogResponse(log)).thenReturn(logResponse);

        String json = """
            {
                "date": "2026-10-20",
                "completed": true
            }
            """;

        mockMvc.perform(post("/api/v1/habits/1/logs")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.completed").value(true));
    }

    @Test
    @DisplayName("GET /api/v1/habits/{id}/logs should return logs for date range")
    void shouldGetHabitLogs() throws Exception {
        HabitLog log = new HabitLog();
        log.setId(1L);
        log.setHabitId(1L);
        log.setScheduledDate(LocalDate.of(2026, 10, 20));
        log.setCompleted(true);

        HabitDto.LogResponse logResponse = new HabitDto.LogResponse(
            1L, 1L, LocalDate.of(2026, 10, 20), null, true, null
        );

        when(habitService.getHabitLogs(1L, 1L,
            LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 31)))
            .thenReturn(List.of(log));
        when(habitService.toLogResponse(log)).thenReturn(logResponse);

        mockMvc.perform(get("/api/v1/habits/1/logs")
                .param("start", "2026-10-01")
                .param("end", "2026-10-31"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data").isArray())
            .andExpect(jsonPath("$.data[0].completed").value(true));
    }
}
