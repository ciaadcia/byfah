import random
import pandas as pd
from sklearn.tree import DecisionTreeClassifier

data = pd.DataFrame([
    ["Happy", "Workout", "Morning", "K-Pop Upbeat"],
    ["Happy", "Workout", "Afternoon", "K-Pop Upbeat"],
    ["Happy", "Party", "Morning", "K-Pop Upbeat"],
    ["Happy", "Party", "Afternoon", "K-Pop Upbeat"],
    ["Happy", "Party", "Evening", "K-Pop Upbeat"],
    ["Happy", "Party", "Night", "K-Pop Upbeat"],
    ["Happy", "Relax", "Morning", "K-Pop Chill"],
    ["Happy", "Relax", "Afternoon", "K-Pop Chill"],
    ["Happy", "Relax", "Evening", "K-Pop Chill"],
    ["Sad", "Relax", "Evening", "K-Pop Emotional"],
    ["Sad", "Relax", "Night", "K-Pop Emotional"],
    ["Sad", "Study", "Evening", "K-Pop Emotional"],
    ["Sad", "Study", "Night", "K-Pop Emotional"],
    ["Calm", "Study", "Morning", "K-Pop Chill"],
    ["Calm", "Study", "Afternoon", "K-Pop Chill"],
    ["Calm", "Study", "Evening", "K-Pop Chill"],
    ["Calm", "Study", "Night", "K-Pop Chill"],
    ["Calm", "Relax", "Evening", "K-Pop Chill"],
    ["Calm", "Relax", "Night", "K-Pop Chill"],
    ["Energetic", "Workout", "Morning", "K-Pop Powerful"],
    ["Energetic", "Workout", "Afternoon", "K-Pop Powerful"],
    ["Energetic", "Workout", "Evening", "K-Pop Powerful"],
    ["Energetic", "Party", "Night", "K-Pop Powerful"],
    ["Energetic", "Party", "Evening", "K-Pop Powerful"],
    ["Romantic", "Relax", "Morning", "K-Pop Romantic"],
    ["Romantic", "Relax", "Evening", "K-Pop Romantic"],
    ["Romantic", "Relax", "Night", "K-Pop Romantic"],
    ["Romantic", "Study", "Evening", "K-Pop Romantic"],
    ["Romantic", "Study", "Night", "K-Pop Romantic"]
], columns=["Mood", "Activity", "Time", "Category"])


x = pd.get_dummies(data[["Mood", "Activity", "Time"]])
y = data["Category"]
model = DecisionTreeClassifier(random_state=42)
model.fit(x, y)

preferred_artists = [
    "THE BOYZ",
    "ATEEZ",
    "TXT",
    "ILLIT",
    "JENNIE",
    "ITZY",
    "Xdinary Heroes",
    "DAY6",
    "WOODZ",
    "wave to earth",
    "KATSEYE",
    "YEONJUN",
    "ALLDAY PROJECT",
    "KISS OF LIFE",
    "The Rose",
    "SUNWOO",
    "JAY PARK"
]


category_artists = {
    "K-Pop Upbeat": [
        "THE BOYZ",
        "ATEEZ",
        "TXT",
        "ILLIT",
        "JENNIE",
        "ITZY",
        "KATSEYE",
        "ALLDAY PROJECT",
        "KISS OF LIFE",
        "Xdinary Heroes"
    ],

    "K-Pop Chill": [
        "THE BOYZ",
        "TXT",
        "DAY6",
        "WOODZ",
        "wave to earth",
        "The Rose",
        "YEONJUN",
        "Xdinary Heroes"
    ],

    "K-Pop Emotional": [
        "THE BOYZ",
        "TXT",
        "DAY6",
        "WOODZ",
        "Xdinary Heroes",
        "The Rose",
        "YEONJUN",
        "Xdinary Heroes"
    ],

    "K-Pop Powerful": [
        "THE BOYZ",
        "ATEEZ",
        "TXT",
        "ITZY",
        "Xdinary Heroes",
        "JAY PARK",
        "KISS OF LIFE",
        "Xdinary Heroes"
    ],

    "K-Pop Romantic": [
        "THE BOYZ",
        "TXT",
        "WOODZ",
        "DAY6",
        "The Rose",
        "YEONJUN",
        "JENNIE",
        "wave to earth",
        "Xdinary Heroes"
    ]
}

def predict_category(mood, activity, time):
    user_data = pd.DataFrame([[mood, activity, time]],columns=["Mood", "Activity", "Time"])
    user_data = pd.get_dummies(user_data)
    user_data = user_data.reindex(columns=x.columns,fill_value=0)
    return model.predict(user_data)[0]
def get_recommended_artists(category):
    artists = category_artists.get(category,[])
    artists = artists.copy()
    return artists