
from datetime import datetime


class VoiceAssistant:

    def __init__(self):
        self.name = "VoiceMate AI"

    # Process User Commands
    def process_command(self, command):

        command = command.lower().strip()

        if not command:
            return "Please say something. I am listening."

        # Greeting Commands
        if "hello" in command or "hi" in command:
            return "Hello! Welcome to VoiceMate AI. How can I help you?"

        # Time
        elif "time" in command:
            current_time = datetime.now().strftime("%I:%M %p")
            return f"The current time is {current_time}."

        # Date
        elif "date" in command or "today" in command:
            current_date = datetime.now().strftime("%d %B %Y")
            return f"Today's date is {current_date}."

        # Assistant Name
        elif "your name" in command:
            return f"My name is {self.name}. I am your personal assistant."

        # About Assistant
        elif "who are you" in command:
            return (
                "I am VoiceMate AI, an AI voice-based personal assistant. "
                "I help users manage their daily activities."
            )

        # How are you
        elif "how are you" in command:
            return "I am doing great! Thank you for asking."

        # Greeting
        elif "good morning" in command:
            return "Good morning! Have a wonderful day."

        elif "good afternoon" in command:
            return "Good afternoon! How can I help you?"

        elif "good evening" in command:
            return "Good evening! Welcome back."

        # Help
        elif "help" in command:
            return (
                "I can tell you the date and time, "
                "answer basic questions, and help you manage tasks and reminders."
            )

        # Thank You
        elif "thank you" in command or "thanks" in command:
            return "You're welcome! I am always here to help you."

        # Goodbye
        elif "bye" in command or "goodbye" in command:
            return "Goodbye! Have a great day."

        # Default Response
        else:
            return (
                "Sorry, I could not understand your command. "
                "Please try again."
            )


# Create Assistant Object
assistant = VoiceAssistant()


# Function to use in app.py
def process_command(command):
    return assistant.process_command(command)
