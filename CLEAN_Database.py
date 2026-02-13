from pymongo import MongoClient

MONGO_URI = "mongodb+srv://lamproskoutsavitis_db_user:8fYiXfo9mBGC9M1b@clusterlampros.nfgidb3.mongodb.net/"
DATABASE_NAME = "course_aggregator"
COLLECTION_NAME = "coursesσ"

def wipe_all_data():
    try:
        client = MongoClient(MONGO_URI)
        db = client[DATABASE_NAME]
        collection = db[COLLECTION_NAME]

        print(f"ΠΡΟΣΟΧΗ: Ξεκινάει η διαγραφή ΟΛΩΝ των δεδομένων από τη συλλογή '{COLLECTION_NAME}'...")
        
        result = collection.delete_many({})

        print(f"Η συλλογή καθαρίστηκε επιτυχώς!")
        print(f"Διαγράφηκαν συνολικά {result.deleted_count} έγγραφα.")

    except Exception as e:
        print(f"Σφάλμα κατά τη διαγραφή: {e}")
    finally:
        client.close()

if __name__ == "__main__":
    confirm = input("Είστε σίγουροι ότι θέλετε να διαγράψετε ΤΑ ΠΑΝΤΑ; (yes/no): ")
    if confirm.lower() == 'yes':
        wipe_all_data()
    else:
        print("Η διαδικασία ακυρώθηκε.")