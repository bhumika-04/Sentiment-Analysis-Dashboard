"""
train.py — trains the sentiment analysis model.

Dataset:
  • NLTK movie_reviews corpus (1000 positive + 1000 negative reviews)
  • 150 hand-crafted neutral sentences

Run:
  python train.py
"""

import sys
import nltk
from sklearn.model_selection import train_test_split

# Ensure NLTK data is present
for resource in ['movie_reviews', 'punkt', 'punkt_tab', 'stopwords', 'wordnet', 'omw-1.4']:
    nltk.download(resource, quiet=True)

from nltk.corpus import movie_reviews
from model import SentimentAnalyzer


# ---------------------------------------------------------------------------
# Neutral sentences (factual / objective — no clear sentiment)
# ---------------------------------------------------------------------------
NEUTRAL_TEXTS = [
    "The meeting is scheduled for 3 PM tomorrow.",
    "The document was updated on Monday.",
    "The temperature outside is 20 degrees Celsius.",
    "The package weighs approximately 2 kilograms.",
    "The office is on the third floor of the building.",
    "The report contains fifteen pages of data.",
    "The store closes at nine o'clock in the evening.",
    "The train departs at half past two.",
    "The software version is 2.4.1.",
    "The system was last updated three days ago.",
    "The train arrives at platform 3 at 14:30.",
    "The file size is 2.4 megabytes.",
    "The survey was completed by 1,200 respondents.",
    "The company was founded in 1995.",
    "The software update includes bug fixes.",
    "The annual report covers the period from January to December.",
    "The project deadline is set for the end of the quarter.",
    "The committee reviewed the proposal on Thursday.",
    "The user manual contains 50 pages of instructions.",
    "The warehouse is located 15 miles from the city center.",
    "Press the button to start the machine.",
    "Enter your username and password to log in.",
    "The form requires your name, email, and phone number.",
    "Save the document before closing the application.",
    "The installation process takes approximately five minutes.",
    "Connect the device to a power source before turning it on.",
    "The recipe calls for two cups of flour and one egg.",
    "Follow the on-screen instructions to complete setup.",
    "The settings can be changed in the preferences menu.",
    "Download the latest version from the official website.",
    "The Earth orbits the Sun once every 365.25 days.",
    "Water boils at 100 degrees Celsius at sea level.",
    "The human body contains approximately 37 trillion cells.",
    "The speed of light is approximately 300,000 kilometers per second.",
    "The population of the city is estimated at 3 million people.",
    "The distance between the two cities is about 250 kilometers.",
    "The product is available in three different sizes.",
    "The application requires 4GB of RAM to run.",
    "The invoice was sent to the billing department.",
    "The contract expires on the 31st of December.",
    "The weather forecast predicts rain for the next three days.",
    "The meeting agenda includes five items for discussion.",
    "The experiment was conducted under standard laboratory conditions.",
    "The result of the calculation is 47.8.",
    "The presentation will be given in the main conference room.",
    "The package was returned to the sender.",
    "The backup was completed successfully at midnight.",
    "The subscription renews automatically each month.",
    "The exam is scheduled for next Tuesday.",
    "The vehicle travels at an average speed of 60 miles per hour.",
    "The team consists of twelve members.",
    "The project was initiated in the second quarter of last year.",
    "The server was taken offline for maintenance at 2 AM.",
    "The form must be submitted by Friday afternoon.",
    "The new policy takes effect on the first of the month.",
    "The payment was processed through the online portal.",
    "The budget allocation for this quarter is 50,000 dollars.",
    "The software is compatible with Windows, Mac, and Linux.",
    "The physical inventory count will take place on Saturday.",
    "The account will be reviewed in 30 days.",
    "The door to the left leads to the main hall.",
    "The bus stops every 20 minutes during peak hours.",
    "The hospital has 200 beds and 500 staff members.",
    "The shipment is expected to arrive within 5 to 7 business days.",
    "The page contains instructions for setting up the device.",
    "The video recording is 45 minutes long.",
    "The sample size for the study was 300 participants.",
    "The book has been translated into 12 languages.",
    "The contract was signed by both parties on Wednesday.",
    "The server logs are stored for 90 days.",
    "The parking lot is located behind the building.",
    "The appointment has been confirmed for 10 AM on Monday.",
    "The report summarizes the findings of the two-year study.",
    "The medication should be taken twice daily with food.",
    "The next software release is planned for September.",
    "The company headquarters is in San Francisco.",
    "The course requires three hours of study per week.",
    "The registration form is available on the website.",
    "The program runs automatically when the computer starts.",
    "The analysis was performed using standard statistical methods.",
    "The train service is suspended due to maintenance work.",
    "The product comes with a two-year warranty.",
    "The average processing time is three business days.",
    "The system generates reports at the end of each month.",
    "The meeting room can accommodate up to 20 people.",
    "The applicant must submit three reference letters.",
    "The data is updated every 24 hours.",
    "The printer uses standard A4 paper.",
    "The email was forwarded to the relevant department.",
    "The road is closed for construction until March.",
    "The application form requires a signature from the applicant.",
    "The computer runs on a 64-bit operating system.",
    "The workshop is held every second Tuesday of the month.",
    "The average temperature in December is 5 degrees Celsius.",
    "The network speed is 100 Mbps.",
    "The submission deadline is 5 PM on the last working day.",
    "The audit will cover transactions from the previous year.",
    "The project involves three phases: planning, execution, and review.",
    "The elevator is out of service until further notice.",
    "The tax return must be filed by April 15th.",
    "The new branch will open next month.",
    "The certificate is valid for two years from the date of issue.",
    "The test results will be available within 48 hours.",
    "The flight departs at 6:30 AM from Terminal 2.",
    "The building was constructed in 1987.",
    "The price includes all applicable taxes and fees.",
    "The system backup runs every Sunday at 11 PM.",
    "The training session will cover the basics of the software.",
    "The annual budget review takes place in November.",
    "The protocol specifies the format for all outgoing messages.",
    "The dimensions of the room are 5 meters by 4 meters.",
    "The next version of the software will include new features.",
    "The employee handbook contains the company policies.",
    "The account balance is updated at the end of each business day.",
    "The water temperature is monitored at regular intervals.",
    "The regulations require all vehicles to undergo annual inspections.",
    "The project was completed on schedule and within budget.",
    "The security camera footage is retained for 30 days.",
    "The university offers courses in over 100 subjects.",
    "The report was distributed to all department heads.",
    "The meeting was rescheduled to the following week.",
    "The contract includes a 60-day cancellation notice period.",
    "The battery lasts approximately 8 hours on a full charge.",
    "The form was completed and submitted online.",
    "The average response time is under two seconds.",
    "The organization has branches in 15 countries.",
    "The flight duration is approximately 4 hours.",
    "The document must be signed and dated.",
    "The production line operates 24 hours a day, 7 days a week.",
    "The policy was updated to comply with new regulations.",
    "The committee will release its findings next month.",
    "The file was archived and can be retrieved upon request.",
    "The website receives approximately 10,000 visits per day.",
    "The equipment must be calibrated every six months.",
    "The project team will present their findings at the next meeting.",
    "The application processes data in real time.",
    "The cooling system maintains the room at a constant 18 degrees.",
    "The survey results show a response rate of 65 percent.",
    "The lease agreement runs for a period of twelve months.",
    "The technical specifications are available on the product page.",
    "The approval process typically takes 5 business days.",
    "The system uses 256-bit encryption for data security.",
    "The next scheduled maintenance is in three weeks.",
    "The package contains all necessary components for installation.",
    "The organization was established by a group of researchers.",
    "The license allows usage on up to three devices.",
]


# ---------------------------------------------------------------------------
# Data loading
# ---------------------------------------------------------------------------

def load_dataset():
    texts, labels = [], []

    print("Loading NLTK movie_reviews corpus...")
    for fileid in movie_reviews.fileids('pos'):
        texts.append(movie_reviews.raw(fileid))
        labels.append('positive')

    for fileid in movie_reviews.fileids('neg'):
        texts.append(movie_reviews.raw(fileid))
        labels.append('negative')

    print(f"  movie_reviews: {labels.count('positive')} positive, "
          f"{labels.count('negative')} negative")

    for text in NEUTRAL_TEXTS:
        texts.append(text)
        labels.append('neutral')

    print(f"  neutral samples added: {len(NEUTRAL_TEXTS)}")
    print(f"  Total: {len(texts)} samples")
    return texts, labels


# ---------------------------------------------------------------------------
# Main training routine
# ---------------------------------------------------------------------------

def train_model():
    texts, labels = load_dataset()

    X_train, X_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.2, random_state=42, stratify=labels
    )

    analyzer = SentimentAnalyzer()
    analyzer.train(X_train, y_train)

    print("\nEvaluating on test set...")
    metrics = analyzer.evaluate(X_test, y_test)
    acc = metrics['accuracy']
    print(f"Accuracy : {acc * 100:.2f}%")

    report = metrics['report']
    print("\nClassification Report:")
    header = f"{'Class':<12} {'Precision':>10} {'Recall':>8} {'F1':>8} {'Support':>9}"
    print(header)
    print("-" * len(header))
    for cls in ['positive', 'negative', 'neutral']:
        if cls in report:
            r = report[cls]
            print(f"{cls:<12} {r['precision']:>10.4f} {r['recall']:>8.4f} "
                  f"{r['f1-score']:>8.4f} {int(r['support']):>9}")

    analyzer.save()
    print("\nTraining complete.")
    return analyzer


if __name__ == '__main__':
    train_model()
