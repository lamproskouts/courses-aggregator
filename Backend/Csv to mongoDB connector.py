import pandas as pd
import pymongo
from datetime import datetime
import os
from langdetect import detect, DetectorFactory
from dotenv import load_dotenv  # Εισαγωγή της βιβλιοθήκης

# Φόρτωση των μεταβλητών από το αρχείο password_hide.env
load_dotenv("password_hide.env")

DetectorFactory.seed = 0

# Ανάγνωση των μεταβλητών περιβάλλοντος
MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME")
COLLECTION_NAME = os.getenv("COLLECTION_NAME")

def get_mongo_collection():
    try:
        # Έλεγχος αν φορτώθηκαν σωστά οι μεταβλητές
        if not MONGO_URI:
            raise ValueError("Το MONGO_URI δεν βρέθηκε στο αρχείο .env")
            
        client = pymongo.MongoClient(MONGO_URI)
        db = client[DATABASE_NAME]
        return db[COLLECTION_NAME]
    except Exception as e:
        print(f"Σφάλμα κατά τη σύνδεση στη MongoDB: {e}")
        return None

# --- Ο υπόλοιπος κώδικας παραμένει ο ίδιος ---

def detect_language_safely(text):
    if not text or str(text).lower().strip() == "nan":
        return "Unknown"
    try:
        lang_code = detect(text)
        mapping = {
            'el': 'Greek', 'en': 'English', 'es': 'Spanish', 'fr': 'French',
            'de': 'German', 'it': 'Italian', 'da': 'Danish', 'sv': 'Swedish',
            'pt': 'Portuguese', 'ar': 'Arabic', 'ja': 'Japanese', 'ko': 'Korean'
        }
        return mapping.get(lang_code, lang_code.upper())
    except:
        return "English"

def clean_skills(skills_data):
    if pd.isna(skills_data) or str(skills_data).strip() == "":
        return []
    return [s.strip().replace('"', '') for s in str(skills_data).split(',')]

def process_file(file_path, source_name, url, title_col, desc_col):
    print(f"Έναρξη Harvesting: {source_name}")
    try:
        encoding = 'utf-8' if source_name == "Coursera" else 'ISO-8859-1'
        df = pd.read_csv(file_path, encoding=encoding)
    except Exception as e:
        print(f"Σφάλμα ανάγνωσης {file_path}: {e}")
        return []
    
    docs = []
    skipped_count = 0
    
    for _, row in df.iterrows():
        desc = str(row.get(desc_col, ''))
        if pd.isna(row.get(desc_col)) or desc.lower().strip() == "nan" or not desc.strip():
            skipped_count += 1
            continue

        doc = {
            "title": str(row.get(title_col, 'No Title')),
            "short_description": desc,
            "keywords_category": clean_skills(row.get('Skills' if source_name == "Coursera" else 'About', '')),
            "language": detect_language_safely(desc), 
            "level": str(row.get('Difficulty' if source_name == "Coursera" else 'Difficulty Level', 'Beginner')),
            "source": {
                "repository_name": source_name,
                "url": url
            },
            "access_link": str(row.get('course_url' if source_name == "Coursera" else 'Link', '')),
            "last_updated": datetime.now()
        }
        docs.append(doc)
    
    print(f" {source_name}: Επεξεργάστηκαν {len(docs)} μαθήματα (Απορρίφθηκαν {skipped_count} λόγω κενού περιγραφής).")
    return docs

def main():
    collection = get_mongo_collection()
    if collection is None: return

    all_data = []
    
    if os.path.exists("coursera_course_dataset_v3.csv"):
        all_data.extend(process_file("coursera_course_dataset_v3.csv", "Coursera", "https://www.coursera.org", "Title", "course_description"))

    if os.path.exists("EdX.csv"):
        all_data.extend(process_file("EdX.csv", "edX", "https://www.edx.org", "Name", "Course Description"))

    if all_data:
        print(f" Εισαγωγή {len(all_data)} εγγραφών στη MongoDB...")
        try:
            collection.insert_many(all_data)
            print(" Το Harvesting ολοκληρώθηκε επιτυχώς!")
        except Exception as e:
            print(f" Σφάλμα κατά την εισαγωγή: {e}")
    else:
        print("ℹ Δεν βρέθηκαν δεδομένα για εισαγωγή.")

if __name__ == "__main__":
    main()