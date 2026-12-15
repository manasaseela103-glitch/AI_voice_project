
import mysql.connector
from mysql.connector import Error
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# MySQL Configuration
DB_CONFIG = {
    "host": os.getenv("MYSQL_HOST", "127.0.0.1"),
    "port": int(os.getenv("MYSQL_PORT", "3306")),
    "user": os.getenv("MYSQL_USER", "root"),
    "password": os.getenv("MYSQL_PASSWORD", ""),
    "database": os.getenv("MYSQL_DATABASE", "voice_assistant")
}


# Connect to MySQL Database
def get_connection():
    try:
        connection = mysql.connector.connect(**DB_CONFIG)

        if connection.is_connected():
            return connection

    except Error as error:
        print("MySQL Connection Error:", error)

    return None


# Create Database and Tables
def initialize_database():

    connection = None
    cursor = None

    try:
        config = DB_CONFIG.copy()
        database_name = config.pop("database")

        connection = mysql.connector.connect(**config)
        cursor = connection.cursor()

        cursor.execute(
            f"CREATE DATABASE IF NOT EXISTS `{database_name}`"
        )

        cursor.execute(f"USE `{database_name}`")

        # Tasks Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS tasks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                task_name VARCHAR(255) NOT NULL,
                completed BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Reminders Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS reminders (
                id INT AUTO_INCREMENT PRIMARY KEY,
                reminder_name VARCHAR(255) NOT NULL,
                reminder_time DATETIME NOT NULL,
                notified BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        connection.commit()

        print("Database initialized successfully!")

    except Error as error:
        print("Database Initialization Error:", error)

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# Test Database Connection
def test_connection():

    connection = get_connection()

    if connection:
        print("MySQL Database Connected Successfully!")
        connection.close()
        return True

    print("MySQL Database Connection Failed!")
    return False


if __name__ == "__main__":
    initialize_database()
    test_connection()
