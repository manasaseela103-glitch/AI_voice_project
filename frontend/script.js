
"use strict";

const API_URL = "http://127.0.0.1:5000";

let tasks = [];
let reminders = [];
let recognition;
let isListening = false;
const notifiedReminders = new Set();

// API helper
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        headers: {
            "Content-Type": "application/json"
        },
        ...options
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || data.message || "API request failed");
    }

    return data;
}

// Load data from MySQL
async function loadTasks() {
    try {
        tasks = await apiRequest("/tasks");
        renderTasks();
    } catch (error) {
        console.error("Tasks loading error:", error);
        assistantReply("Could not load tasks from the database.");
    }
}

async function loadReminders() {
    try {
        reminders = await apiRequest("/reminders");
        renderReminders();
    } catch (error) {
        console.error("Reminders loading error:", error);
    }
}

// Speech Recognition Setup
const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
        isListening = true;
        updateVoiceStatus("Listening...", "Speak your command");
    };

    recognition.onresult = (event) => {
        const command = event.results[0][0].transcript;
        handleCommand(command);
    };

    recognition.onerror = () => {
        updateVoiceStatus("Voice Error", "Please try again.");
        isListening = false;
    };

    recognition.onend = () => {
        isListening = false;
    };
}

// Text to Speech
function speak(message) {
    if (!("speechSynthesis" in window)) return;

    speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-IN";
    speech.rate = 1;

    speechSynthesis.speak(speech);
}

// Voice Assistant Status
function updateVoiceStatus(title, description) {
    const status = document.getElementById("assistantStatus");
    const voiceTitle = document.getElementById("voiceTitle");
    const voiceDescription = document.getElementById("voiceDescription");

    if (status) status.textContent = title;
    if (voiceTitle) voiceTitle.textContent = title;
    if (voiceDescription) voiceDescription.textContent = description;
}

// Start / Stop Microphone
function toggleListening() {
    if (!recognition) {
        alert("Speech recognition is not supported. Please use Google Chrome.");
        return;
    }

    if (isListening) {
        recognition.stop();
    } else {
        recognition.start();
    }
}

// Handle Voice Command
function handleCommand(command) {
    addMessage(command, "user");
    updateVoiceStatus("Processing...", command);
    executeLocalCommand(command);
}

// Local Command Processing
async function executeLocalCommand(command) {
    const text = command.toLowerCase().trim();
    let response = "";

    try {
        if (text.includes("hello") || text.includes("hi")) {
            response = "Hello! How can I help you today?";
        }

        else if (text.includes("time")) {
            response = "The current time is " +
                new Date().toLocaleTimeString("en-IN");
        }

        else if (text.includes("date") || text.includes("today")) {
            response = "Today's date is " +
                new Date().toLocaleDateString("en-IN");
        }

        else if (text.includes("your name")) {
            response = "I am VoiceMate AI, your personal assistant.";
        }

        else if (text.includes("how are you")) {
            response = "I am doing great! How can I help you?";
        }

        else if (text.includes("add task")) {
            const taskName = command.replace(/add task/i, "").trim();

            if (taskName) {
                await addTask(taskName);
                response = "Your task has been added successfully.";
            } else {
                response = "Please tell me the task name.";
            }
        }

        else if (text.includes("show tasks") || text.includes("my tasks")) {
            await loadTasks();
            response = tasks.length
                ? "You have " + tasks.length + " tasks."
                : "You have no tasks.";
        }

        else if (text.includes("completed tasks")) {
            await loadTasks();
            const count = tasks.filter(task => task.completed).length;
            response = "You have completed " + count + " tasks.";
        }

        else if (text.includes("show reminders")) {
            await loadReminders();
            response = reminders.length
                ? "You have " + reminders.length + " reminders."
                : "You have no reminders.";
        }

        else if (text.includes("open google")) {
            response = "Opening Google.";
            window.open("https://www.google.com", "_blank");
        }

        else if (text.includes("open youtube")) {
            response = "Opening YouTube.";
            window.open("https://www.youtube.com", "_blank");
        }

        else if (text.includes("search")) {
            const searchText = command.replace(/search/i, "").trim();

            if (searchText) {
                response = "Searching Google for " + searchText;
                window.open(
                    "https://www.google.com/search?q=" +
                    encodeURIComponent(searchText),
                    "_blank"
                );
            } else {
                response = "Please tell me what to search.";
            }
        }

        else {
            await sendToBackend(command);
            return;
        }

        assistantReply(response);

    } catch (error) {
        console.error(error);
        assistantReply("Something went wrong. Please try again.");
    }
}

// Send Unknown Commands to Flask Backend
async function sendToBackend(command) {
    try {
        const data = await apiRequest("/assistant", {
            method: "POST",
            body: JSON.stringify({ command })
        });

        assistantReply(
            data.response || data.message ||
            "I could not understand that command."
        );

    } catch (error) {
        console.error("Backend Error:", error);
        assistantReply("Backend is not connected. Please start the Flask server.");
    }
}

// Assistant Reply
function assistantReply(message) {
    addMessage(message, "assistant");
    speak(message);
    updateVoiceStatus("Ready", "How can I help you?");
}

// Add Chat Message
function addMessage(message, sender) {
    const chatMessages = document.getElementById("chatMessages");

    if (!chatMessages) return;

    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${sender}`;
    messageDiv.textContent = message;

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Chat Form
const chatForm = document.getElementById("chatForm");

if (chatForm) {
    chatForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const input = document.getElementById("userInput");
        const command = input.value.trim();

        if (!command) return;

        input.value = "";
        handleCommand(command);
    });
}

// Suggested Commands
function useCommand(command) {
    handleCommand(command);
}

// Clear Chat
function clearChat() {
    const chatMessages = document.getElementById("chatMessages");

    if (chatMessages) {
        chatMessages.innerHTML = "";
    }
}

// TASK MANAGEMENT

async function addTask(taskName) {
    await apiRequest("/tasks", {
        method: "POST",
        body: JSON.stringify({
            task_name: taskName
        })
    });

    await loadTasks();
}

function renderTasks() {
    const taskList = document.getElementById("taskList");
    if (!taskList) return;

    taskList.innerHTML = "";

    tasks.forEach(task => {
        const li = document.createElement("li");

        const name = document.createElement("span");
        name.textContent = task.task_name;

        if (task.completed) {
            name.style.textDecoration = "line-through";
        }

        const toggleButton = document.createElement("button");
        toggleButton.type = "button";
        toggleButton.textContent = task.completed ? "Undo" : "Complete";
        toggleButton.onclick = () => toggleTask(task.id, task.completed);

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.onclick = () => deleteTask(task.id);

        li.append(name, toggleButton, deleteButton);
        taskList.appendChild(li);
    });

    updateDashboard();
}

async function toggleTask(id, completed) {
    try {
        await apiRequest(`/tasks/${id}`, {
            method: "PUT",
            body: JSON.stringify({
                completed: !completed
            })
        });

        await loadTasks();
    } catch (error) {
        console.error(error);
        alert("Could not update task.");
    }
}

async function deleteTask(id) {
    try {
        await apiRequest(`/tasks/${id}`, {
            method: "DELETE"
        });

        await loadTasks();
    } catch (error) {
        console.error(error);
        alert("Could not delete task.");
    }
}

// Task Form
const taskForm = document.getElementById("taskForm");

if (taskForm) {
    taskForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const input = document.getElementById("taskInput");
        const taskName = input.value.trim();

        if (!taskName) return;

        try {
            await addTask(taskName);
            input.value = "";
            speak("Task added successfully.");
        } catch (error) {
            console.error(error);
            alert("Could not save task to database.");
        }
    });
}

// REMINDER MANAGEMENT

async function addReminder(name, time) {
    await apiRequest("/reminders", {
        method: "POST",
        body: JSON.stringify({
            reminder_name: name,
            reminder_time: time
        })
    });

    await loadReminders();
}

function renderReminders() {
    const reminderList = document.getElementById("reminderList");
    if (!reminderList) return;

    reminderList.innerHTML = "";

    reminders.forEach(reminder => {
        const li = document.createElement("li");

        const name = document.createElement("span");
        name.textContent = reminder.reminder_name;

        const time = document.createElement("small");
        time.textContent = new Date(reminder.reminder_time)
            .toLocaleString("en-IN");

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.onclick = () => deleteReminder(reminder.id);

        li.append(name, time, deleteButton);
        reminderList.appendChild(li);
    });

    updateDashboard();
}

async function deleteReminder(id) {
    try {
        await apiRequest(`/reminders/${id}`, {
            method: "DELETE"
        });

        await loadReminders();
    } catch (error) {
        console.error(error);
        alert("Could not delete reminder.");
    }
}

// Reminder Form
const reminderForm = document.getElementById("reminderForm");

if (reminderForm) {
    reminderForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("reminderInput").value.trim();
        const time = document.getElementById("reminderTime").value;

        if (!name || !time) return;

        try {
            await addReminder(name, time);
            reminderForm.reset();
            speak("Reminder added successfully.");
        } catch (error) {
            console.error(error);
            alert("Could not save reminder to database.");
        }
    });
}

// Check Reminders Every 10 Seconds
function checkReminders() {
    const now = new Date();

    reminders.forEach(reminder => {
        const reminderTime = new Date(reminder.reminder_time);

        if (
            !reminder.notified &&
            !notifiedReminders.has(reminder.id) &&
            reminderTime <= now
        ) {
            notifiedReminders.add(reminder.id);

            speak("Reminder: " + reminder.reminder_name);

            if (
                "Notification" in window &&
                Notification.permission === "granted"
            ) {
                new Notification("VoiceMate AI Reminder", {
                    body: reminder.reminder_name
                });
            }
        }
    });
}

if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
}

// DASHBOARD
function updateDashboard() {
    const totalTasks = document.getElementById("totalTasks");
    const completedTasks = document.getElementById("completedTasks");
    const pendingTasks = document.getElementById("pendingTasks");
    const totalReminders = document.getElementById("totalReminders");

    if (totalTasks) totalTasks.textContent = tasks.length;

    if (completedTasks) {
        completedTasks.textContent =
            tasks.filter(task => task.completed).length;
    }

    if (pendingTasks) {
        pendingTasks.textContent =
            tasks.filter(task => !task.completed).length;
    }

    if (totalReminders) {
        totalReminders.textContent = reminders.length;
    }
}

// CLOCK
function updateClock() {
    const clock = document.getElementById("currentTime");

    if (clock) {
        clock.textContent = new Date().toLocaleTimeString("en-IN");
    }
}

// INITIALIZE
document.addEventListener("DOMContentLoaded", async function () {
    updateClock();

    await loadTasks();
    await loadReminders();

    setInterval(updateClock, 1000);
    setInterval(checkReminders, 10000);
});
