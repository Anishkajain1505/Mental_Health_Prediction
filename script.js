(() => {
    "use strict";

    // ==========================================
    // 1. API CONFIGURATION
    // ==========================================

    const API_BASE = "https://mental-health-prediction-1-zwhu.onrender.com";
    const PREDICT_URL = `${API_BASE}/predict`;

    // ==========================================
    // 2. HTML ELEMENTS
    // ==========================================

    const form = document.getElementById("predict-form");

    const submitBtn = document.getElementById("submit-btn");
    const clearBtn = document.getElementById("clear-btn");
    const resetBtn = document.getElementById("reset-btn");
    const errorRetryBtn = document.getElementById("error-retry-btn");

    const stateIdle = document.getElementById("state-idle");
    const stateLoading = document.getElementById("state-loading");
    const stateResult = document.getElementById("state-result");
    const stateError = document.getElementById("state-error");

    const scoreNumberEl = document.getElementById("score-number");
    const scoreBandEl = document.getElementById("score-band");
    const scoreContextEl = document.getElementById("score-context");

    const gaugeFill = document.getElementById("gauge-fill");

    const errorLabelEl = document.getElementById("error-label");
    const errorCopyEl = document.getElementById("error-copy");

    const stressGroup = document.getElementById("stress_level_group");
    const stressInput = document.getElementById("stress_level");

    const GAUGE_ARC_LENGTH = 314;

    // ==========================================
    // 3. DRAW GAUGE TICKS
    // ==========================================

    function drawTicks() {
        document.querySelectorAll(".gauge-ticks").forEach((group) => {

            group.innerHTML = "";

            const cx = 120;
            const cy = 140;
            const outerRadius = 100;
            const innerRadius = 91;

            for (let i = 0; i <= 10; i += 2) {

                const angle = Math.PI - (i / 10) * Math.PI;

                const x1 = cx + outerRadius * Math.cos(angle);
                const y1 = cy - outerRadius * Math.sin(angle);

                const x2 = cx + innerRadius * Math.cos(angle);
                const y2 = cy - innerRadius * Math.sin(angle);

                const line = document.createElementNS(
                    "http://www.w3.org/2000/svg",
                    "line"
                );

                line.setAttribute("x1", x1);
                line.setAttribute("y1", y1);
                line.setAttribute("x2", x2);
                line.setAttribute("y2", y2);

                group.appendChild(line);
            }
        });
    }

    drawTicks();

    // ==========================================
    // 4. UI STATE MANAGEMENT
    // ==========================================

    function showState(state) {

        const states = {
            idle: stateIdle,
            loading: stateLoading,
            result: stateResult,
            error: stateError
        };

        Object.values(states).forEach((element) => {
            element.hidden = true;
        });

        if (states[state]) {
            states[state].hidden = false;
        }
    }

    function setSubmitting(isSubmitting) {

        submitBtn.disabled = isSubmitting;

        submitBtn.classList.toggle(
            "loading",
            isSubmitting
        );
    }

    // ==========================================
    // 5. STRESS LEVEL SELECTION
    // ==========================================

    stressGroup.querySelectorAll(".seg-btn").forEach((button) => {

        button.addEventListener("click", () => {

            // Remove previous selection
            stressGroup.querySelectorAll(".seg-btn").forEach((btn) => {
                btn.classList.remove("active");
                btn.setAttribute("aria-pressed", "false");
            });

            // Activate selected button
            button.classList.add("active");
            button.setAttribute("aria-pressed", "true");

            // Store selected stress value
            stressInput.value = button.dataset.value;

            clearFieldError(stressInput);

            console.log(
                "Selected Stress Level:",
                stressInput.value
            );
        });

    });

    // ==========================================
    // 6. FIELD ERROR MANAGEMENT
    // ==========================================

    function getFieldWrapper(input) {
        return input.closest(".field");
    }

    function setFieldError(input, message) {

        const wrapper = getFieldWrapper(input);

        if (!wrapper) return;

        wrapper.classList.add("field-error");

        const errorMessage = wrapper.querySelector(".error-msg");

        if (errorMessage) {
            errorMessage.textContent = message;
        }
    }

    function clearFieldError(input) {

        const wrapper = getFieldWrapper(input);

        if (!wrapper) return;

        wrapper.classList.remove("field-error");

        const errorMessage = wrapper.querySelector(".error-msg");

        if (errorMessage) {
            errorMessage.textContent = "";
        }
    }

    function clearAllErrors() {

        form.querySelectorAll(".field").forEach((field) => {
            field.classList.remove("field-error");
        });

        form.querySelectorAll(".error-msg").forEach((message) => {
            message.textContent = "";
        });
    }

    // ==========================================
    // 7. COLLECT FORM DATA
    // ==========================================

    function collectPayload() {

        const formData = new FormData(form);

        // IMPORTANT:
        // These names match your FastAPI StudentData model.

        return {

            Age: formData.get("age") === "" ?
                null : Number(formData.get("age")),

            Gender: formData.get("gender"),

            Country: (formData.get("country") || "").trim(),

            Academic_Level: formData.get("academic_level"),

            Most_Used_Platform: formData.get("most_used_platform"),

            Purpose_Of_Use: formData.get("purpose_of_use"),

            Avg_Daily_Usage_Hours: formData.get("avg_daily_usage_hours") === "" ?
                null : Number(formData.get("avg_daily_usage_hours")),

            Daily_Unlocks: formData.get("daily_unlocks") === "" ?
                null : Number(formData.get("daily_unlocks")),

            Study_Hours: formData.get("study_hours") === "" ?
                null : Number(formData.get("study_hours")),

            Physical_Activity_Hours: formData.get("physical_activity_hours") === "" ?
                null : Number(formData.get("physical_activity_hours")),

            Sleep_Hours_Per_Night: formData.get("sleep_hours_per_night") === "" ?
                null : Number(formData.get("sleep_hours_per_night")),

            Stress_Level: stressInput.value || null
        };
    }

    // ==========================================
    // 8. CLIENT-SIDE VALIDATION
    // ==========================================

    function validate(payload) {

        const errors = [];

        const checks = [

            ["Age", "age", 10, 100],
            ["Avg_Daily_Usage_Hours", "avg_daily_usage_hours", 0, 24],
            ["Daily_Unlocks", "daily_unlocks", 0, Infinity],
            ["Study_Hours", "study_hours", 0, 24],
            ["Physical_Activity_Hours", "physical_activity_hours", 0, 24],
            ["Sleep_Hours_Per_Night", "sleep_hours_per_night", 0, 24]

        ];

        checks.forEach(([key, id, min, max]) => {

            const input = document.getElementById(id);
            const value = payload[key];

            if (
                value === null ||
                value === "" ||
                !Number.isFinite(value)
            ) {
                errors.push([input, "Please enter a valid number."]);
            } else if (value < min || value > max) {

                errors.push([
                    input,
                    `Value must be between ${min} and ${max === Infinity ? "a valid positive number" : max}.`
                ]);

            }

        });

        const requiredFields = [

            ["Gender", "gender"],
            ["Country", "country"],
            ["Academic_Level", "academic_level"],
            ["Most_Used_Platform", "most_used_platform"],
            ["Purpose_Of_Use", "purpose_of_use"]

        ];

        requiredFields.forEach(([key, id]) => {

            const input = document.getElementById(id);
            const value = payload[key];

            if (!value || String(value).trim() === "") {

                errors.push([
                    input,
                    "This field is required."
                ]);

            }

        });

        if (!payload.Stress_Level) {

            errors.push([
                stressInput,
                "Please select your stress level."
            ]);

        }

        return errors;
    }

    // ==========================================
    // 9. SCORE INTERPRETATION
    // ==========================================

    function bandFor(score) {

        if (score < 4) {

            return {
                label: "Signal: Strained",
                context: "The model predicts a lower score based on the submitted patterns. Consider reviewing your daily habits and seeking support if you have concerns."
            };

        }

        if (score < 7) {

            return {
                label: "Signal: Balanced",
                context: "The model predicts a middle-range score. Your responses provide an opportunity to reflect on your daily routines."
            };

        }

        return {
            label: "Signal: Strong",
            context: "The model predicts a higher score based on the submitted patterns. Continue reflecting on habits that support your wellbeing."
        };

    }

    // ==========================================
    // 10. DISPLAY PREDICTION
    // ==========================================

    function renderResult(score) {

        const clampedScore = Math.max(0, Math.min(10, score));

        const interpretation = bandFor(clampedScore);

        scoreNumberEl.textContent = score.toFixed(2);

        scoreBandEl.textContent = interpretation.label;

        scoreContextEl.textContent = interpretation.context;

        // Reset gauge animation
        gaugeFill.style.transition = "none";

        gaugeFill.style.strokeDashoffset = GAUGE_ARC_LENGTH;

        requestAnimationFrame(() => {

            gaugeFill.style.transition = "stroke-dashoffset 1.2s ease";

            const offset =
                GAUGE_ARC_LENGTH * (1 - clampedScore / 10);

            gaugeFill.style.strokeDashoffset = offset;

        });

        showState("result");
    }

    // ==========================================
    // 11. DISPLAY ERROR
    // ==========================================

    function renderError(title, message) {

        errorLabelEl.textContent = title;

        errorCopyEl.textContent = message;

        showState("error");
    }

    // ==========================================
    // 12. FASTAPI VALIDATION ERRORS
    // ==========================================

    const backendToFrontend = {

        Age: "age",
        Gender: "gender",
        Country: "country",
        Academic_Level: "academic_level",
        Most_Used_Platform: "most_used_platform",
        Purpose_Of_Use: "purpose_of_use",
        Avg_Daily_Usage_Hours: "avg_daily_usage_hours",
        Daily_Unlocks: "daily_unlocks",
        Study_Hours: "study_hours",
        Physical_Activity_Hours: "physical_activity_hours",
        Sleep_Hours_Per_Night: "sleep_hours_per_night",
        Stress_Level: "stress_level"

    };

    function applyServerErrors(detail) {

        if (!Array.isArray(detail)) return false;

        let matched = false;

        detail.forEach((error) => {

            if (!Array.isArray(error.loc)) return;

            const backendField = error.loc[error.loc.length - 1];

            const frontendId = backendToFrontend[backendField];

            if (!frontendId) return;

            const input = document.getElementById(frontendId);

            if (input) {

                setFieldError(
                    input,
                    error.msg || "Invalid value."
                );

                matched = true;

            }

        });

        return matched;
    }

    // ==========================================
    // 13. SUBMIT FORM
    // ==========================================

    form.addEventListener("submit", async(event) => {

        event.preventDefault();

        clearAllErrors();

        const payload = collectPayload();

        console.log("Submitting payload:", payload);

        // Client validation
        const errors = validate(payload);

        if (errors.length > 0) {

            errors.forEach(([input, message]) => {

                if (input) {
                    setFieldError(input, message);
                }

            });

            errors[0][0] ? .focus ? .();

            return;
        }

        setSubmitting(true);

        showState("loading");

        try {

            const response = await fetch(PREDICT_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(payload)

            });

            // Pydantic validation error
            if (response.status === 422) {

                const body = await response.json();

                const matched = applyServerErrors(body.detail);

                renderError(
                    "Check your information",
                    matched ?
                    "Some fields were rejected by the API. Review the highlighted fields and try again." :
                    "The submitted information did not match the API requirements."
                );

                return;
            }

            // Other server errors
            if (!response.ok) {

                const body = await response.json().catch(() => null);

                const message =
                    body ? .detail || `Server error: ${response.status}`;

                renderError(
                    "Prediction failed",
                    String(message)
                );

                return;
            }

            // Successful response
            const data = await response.json();

            const score = data.predicted_mental_health_score;

            if (
                typeof score !== "number" ||
                !Number.isFinite(score)
            ) {

                renderError(
                    "Unexpected response",
                    "The API did not return a valid mental health score."
                );

                return;
            }

            console.log("Prediction received:", data);

            renderResult(score);

        } catch (error) {

            console.error("API connection error:", error);

            renderError(
                "Server connection failed",
                `Unable to connect to ${API_BASE}. Make sure your FastAPI server is running.`
            );

        } finally {

            setSubmitting(false);

        }

    });

    // ==========================================
    // 14. LIVE VALIDATION
    // ==========================================

    form.querySelectorAll("input, select").forEach((element) => {

        element.addEventListener("input", () => {
            clearFieldError(element);
        });

        element.addEventListener("change", () => {
            clearFieldError(element);
        });

    });

    // ==========================================
    // 15. RESET FORM
    // ==========================================

    function resetApplication() {

        form.reset();

        clearAllErrors();

        // Clear stress selection
        stressInput.value = "";

        stressGroup.querySelectorAll(".seg-btn").forEach((button) => {

            button.classList.remove("active");

            button.setAttribute("aria-pressed", "false");

        });

        // Reset score display
        scoreNumberEl.textContent = "0.00";

        scoreBandEl.textContent = "---";

        scoreContextEl.textContent = "";

        // Reset gauge
        gaugeFill.style.transition = "none";

        gaugeFill.style.strokeDashoffset = GAUGE_ARC_LENGTH;

        setSubmitting(false);

        showState("idle");

    }

    clearBtn.addEventListener("click", () => {

        resetApplication();

    });

    resetBtn.addEventListener("click", () => {

        resetApplication();

    });

    errorRetryBtn.addEventListener("click", () => {

        showState("idle");

    });

    // ==========================================
    // 16. INITIALIZE APPLICATION
    // ==========================================

    resetApplication();

    console.log("--------------------------------");
    console.log("MindMetric Application Loaded");
    console.log("API:", API_BASE);
    console.log("Prediction Endpoint:", PREDICT_URL);
    console.log("--------------------------------");

})();