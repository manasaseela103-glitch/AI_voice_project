
from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime
from dotenv import load_dotenv
import os

# Load .env from project root
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(BASE_DIR, ".env"))

from database import get_connection, initialize_database
from assistant import process_command

app = Flask(__name__)
CORS(app)


# HOME API
@app.route("/", methods=["GET"])
def home():
    connection = get_connection()

    if connection:
        connection.close()
        db_status = "Connected"
    else:
        db_status = "Not Connected"

    return jsonify({
        "api": "VoiceMate AI is running",
        "database": db_status
    })


# ASSISTANT API
@app.route("/assistant", methods=["POST"])
def assistant():
    data = request.get_json(silent=True) or {}
    command = data.get("command", "").strip()

    if not command:
        return jsonify({"response": "Command cannot be empty."}), 400

    response = process_command(command)

    return jsonify({
        "status": "success",
        "response": response
    })


# GET AND ADD TASKS
@app.route("/tasks", methods=["GET", "POST"])
def tasks():
    connection = get_connection()

    if not connection:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        if request.method == "GET":
            cursor.execute("SELECT * FROM tasks ORDER BY id DESC")
            result = cursor.fetchall()

            for task in result:
                if task.get("created_at"):
                    task["created_at"] = task["created_at"].isoformat()

            return jsonify(result)

        data = request.get_json(silent=True) or {}
        task_name = data.get("task_name", "").strip()

        if not task_name:
            return jsonify({"error": "Task name is required"}), 400

        cursor.execute(
            "INSERT INTO tasks (task_name) VALUES (%s)",
            (task_name,)
        )
        connection.commit()

        return jsonify({
            "message": "Task added successfully",
            "id": cursor.lastrowid
        }), 201

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        cursor.close()
        connection.close()


# UPDATE AND DELETE TASKS
@app.route("/tasks/<int:task_id>", methods=["PUT", "DELETE"])
def manage_task(task_id):
    connection = get_connection()

    if not connection:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor()

    try:
        if request.method == "PUT":
            data = request.get_json(silent=True) or {}
            completed = data.get("completed")

            if not isinstance(completed, bool):
                return jsonify({"error": "Invalid completed value"}), 400

            cursor.execute(
                "UPDATE tasks SET completed=%s WHERE id=%s",
                (completed, task_id)
            )

            connection.commit()
            return jsonify({"message": "Task updated successfully"})

        cursor.execute("DELETE FROM tasks WHERE id=%s", (task_id,))
        connection.commit()

        return jsonify({"message": "Task deleted successfully"})

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        cursor.close()
        connection.close()


# GET AND ADD REMINDERS
@app.route("/reminders", methods=["GET", "POST"])
def reminders():
    connection = get_connection()

    if not connection:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor(dictionary=True)

    try:
        if request.method == "GET":
            cursor.execute("SELECT * FROM reminders ORDER BY id DESC")
            result = cursor.fetchall()

            for reminder in result:
                if reminder.get("reminder_time"):
                    reminder["reminder_time"] = reminder["reminder_time"].isoformat()

                if reminder.get("created_at"):
                    reminder["created_at"] = reminder["created_at"].isoformat()

            return jsonify(result)

        data = request.get_json(silent=True) or {}
        name = data.get("reminder_name", "").strip()
        time_value = data.get("reminder_time", "").strip()

        if not name or not time_value:
            return jsonify({
                "error": "Reminder name and time are required"
            }), 400

        reminder_time = datetime.fromisoformat(time_value)

        cursor.execute(
            """INSERT INTO reminders
               (reminder_name, reminder_time)
               VALUES (%s, %s)""",
            (name, reminder_time)
        )

        connection.commit()

        return jsonify({
            "message": "Reminder added successfully",
            "id": cursor.lastrowid
        }), 201

    except ValueError:
        return jsonify({"error": "Invalid reminder date and time"}), 400

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        cursor.close()
        connection.close()


# DELETE REMINDER
@app.route("/reminders/<int:reminder_id>", methods=["DELETE"])
def delete_reminder(reminder_id):
    connection = get_connection()

    if not connection:
        return jsonify({"error": "Database connection failed"}), 500

    cursor = connection.cursor()

    try:
        cursor.execute(
            "DELETE FROM reminders WHERE id=%s",
            (reminder_id,)
        )
        connection.commit()

        return jsonify({"message": "Reminder deleted successfully"})

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        cursor.close()
        connection.close()


# START SERVER
if __name__ == "__main__":
    initialize_database()
    app.run(debug=True, port=5000)
