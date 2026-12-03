import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import Literal
from fastapi.middleware.cors import CORSMiddleware

model = joblib.load('Mental_Health_Model.pkl')

app=FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

#A first pydantic model
class StudentData(BaseModel):
    Age: int = Field(..., ge=10, le=100, description="Age of the student (between 10 and 100)")
    Gender: Literal['Male', 'Female', 'Other'] = Field(..., description="Gender of the student")
    Country: str
    Academic_Level: Literal['High School', 'Undergraduate', 'Graduate', 'Postgraduate'] = Field(..., description="Academic level of the student")
    Most_Used_Platform: Literal['Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'YouTube', 'Twitter', 'Snapchat','WhatsApp', 'LINE', 'VKontakte', 'KakaoTalk', 'WeChat'] = Field(..., description="Most used social media platform")
    Purpose_Of_Use: Literal['Networking', 'Education', 'Entertainment', 'News'] = Field(..., description="Purpose of using social media")
    Avg_Daily_Usage_Hours: float = Field(..., ge=0, le=24, description="Average daily usage hours of social media (between 0 and 24)")
    Daily_Unlocks: int = Field(..., ge=0, description="Number of times the phone is unlocked daily")
    Study_Hours: float = Field(..., ge=0, le=24, description="Number of study hours per day")
    Physical_Activity_Hours: float = Field(..., ge=0, le=24 ,description="Number of physical activity hours per day")
    Sleep_Hours_Per_Night: float = Field(..., ge=0, le=24, description="Number of sleep hours per night (between 0 and 24)")
    Stress_Level: Literal['Low', 'Medium', 'High','Very High'] = Field(..., description="Stress level of the student")

# Describe what we send back to the user
class PredictionResponse (BaseModel):
    predicted_mental_health_score : float = Field(..., description="Predicted mental health score of the student")


@app.get("/")
def greet():
    return "Hello, welcome to the Mental Health Prediction API!"

top_countries = ['Other',
 'India',
 'USA',
 'Canada',
 'Australia',
 'UK',
 'Germany',
 'Mexico',
 'Turkey',
 'France']

@app.post("/predict")
def predict(data: StudentData):
    country_group = data.Country if data.Country in top_countries else 'Other'
    input_row = pd.DataFrame([{

        "Age": data.Age,
        "Gender": data.Gender,
        "Country": data.Country,
        "Academic_Level": data.Academic_Level,
        "Most_Used_Platform": data.Most_Used_Platform,
        "Purpose_Of_Use": data.Purpose_Of_Use,
        "Avg_Daily_Usage_Hours": data.Avg_Daily_Usage_Hours,
        "Daily_Unlocks": data.Daily_Unlocks,
        "Study_Hours": data.Study_Hours,
        "Physical_Activity_Hours": data.Physical_Activity_Hours,
        "Sleep_Hours_Per_Night": data.Sleep_Hours_Per_Night,
        "Stress_Level": data.Stress_Level,
        "Grouped_country": country_group
    }])

    prediction = model.predict( input_row )[0]

    return PredictionResponse(predicted_mental_health_score=round(float(prediction), 2))


