import os
import sys
import glob
import math
from pyspark.sql import SparkSession
from pyspark.sql.functions import concat_ws, col
from pyspark.ml.feature import Tokenizer, HashingTF, IDF
from pymongo import MongoClient
from bson import ObjectId 

SPARK_HOME = r"C:\Spark\spark-3.5.1-bin-hadoop3\spark-3.5.1-bin-hadoop3"
JAVA_HOME = r"C:\Program Files\Java\jdk-17"
HADOOP_HOME = r"C:\hadoop"

os.environ["SPARK_HOME"] = SPARK_HOME
os.environ["JAVA_HOME"] = JAVA_HOME
os.environ["HADOOP_HOME"] = HADOOP_HOME
os.environ["PYSPARK_PYTHON"] = sys.executable
os.environ["PYSPARK_DRIVER_PYTHON"] = sys.executable

spark_python_path = os.path.join(SPARK_HOME, 'python')
py4j_zip = glob.glob(os.path.join(spark_python_path, 'lib', 'py4j-*.zip'))[0]
sys.path.insert(0, spark_python_path)
sys.path.insert(0, py4j_zip)

os.environ["PATH"] = f"{os.path.join(SPARK_HOME, 'bin')};{os.path.join(HADOOP_HOME, 'bin')};{os.path.join(JAVA_HOME, 'bin')};{os.environ['PATH']}"

MONGO_URI = "mongodb+srv://lamproskoutsavitis_db_user:8fYiXfo9mBGC9M1b@clusterlampros.nfgidb3.mongodb.net/"
DATABASE_NAME = "course_aggregator"
COLLECTION_NAME = "courses"

try:
    spark = SparkSession.builder \
        .appName("CourseSimilarityMachineLearning") \
        .config("spark.mongodb.read.connection.uri", MONGO_URI) \
        .config("spark.mongodb.write.connection.uri", MONGO_URI) \
        .config("spark.jars.packages", "org.mongodb.spark:mongo-spark-connector_2.12:10.3.0") \
        .config("spark.driver.host", "localhost") \
        .getOrCreate()

    print("\nSpark Started! Χρήση Connector 10.3.0...")

    df = spark.read.format("mongodb") \
        .option("database", DATABASE_NAME) \
        .option("collection", COLLECTION_NAME) \
        .option("inferSchema", "true") \
        .load()

    if df.count() == 0:
        raise Exception("Η συλλογή στη MongoDB είναι άδεια!")

    
    df = df.fillna("") 
    df_text = df.withColumn(
        "combined_content",
        concat_ws(
            " ",
            col("title"),
            col("short_description"),
            concat_ws(" ", col("keywords_category"))
        )
    )

    
    tokenizer = Tokenizer(inputCol="combined_content", outputCol="words")
    words_df = tokenizer.transform(df_text)

    tf = HashingTF(inputCol="words", outputCol="rawFeatures", numFeatures=2000)
    tf_data = tf.transform(words_df)

    idf = IDF(inputCol="rawFeatures", outputCol="features")
    idf_model = idf.fit(tf_data)
    final_vectors = idf_model.transform(tf_data)

    
    vectors = final_vectors.select("_id", "features").collect()

    def cosine_similarity(v1, v2):
        dot = float(v1.dot(v2))
        norm1 = math.sqrt(float(v1.dot(v1)))
        norm2 = math.sqrt(float(v2.dot(v2)))
        return dot / (norm1 * norm2) if norm1 and norm2 else 0.0

    print(f"Ξεκινάει ο υπολογισμός και η ενημέρωση για {len(vectors)} μαθήματα...")

    client = MongoClient(MONGO_URI)
    db = client[DATABASE_NAME]
    collection = db[COLLECTION_NAME]

    for i in range(len(vectors)):
        raw_id = vectors[i]["_id"]
        if isinstance(raw_id, dict) and '$oid' in raw_id:
            base_id = ObjectId(raw_id['$oid'])
        else:
            base_id = ObjectId(str(raw_id)) if not isinstance(raw_id, ObjectId) else raw_id
        
        base_vec = vectors[i]["features"]
        similarities = []

        for j in range(len(vectors)):
            if i == j: continue 
            
            score = cosine_similarity(base_vec, vectors[j]["features"])
            if score > 0.1:
                raw_rec_id = vectors[j]["_id"]
                if isinstance(raw_rec_id, dict) and '$oid' in raw_rec_id:
                    rec_id = ObjectId(raw_rec_id['$oid'])
                else:
                    rec_id = ObjectId(str(raw_rec_id)) if not isinstance(raw_rec_id, ObjectId) else raw_rec_id
                
                similarities.append({"id": rec_id, "score": score})
        
        top_recommendations = sorted(similarities, key=lambda x: x["score"], reverse=True)[:5]
        rec_ids = [item["id"] for item in top_recommendations]
        
        collection.update_one(
            {"_id": base_id}, 
            {"$set": {"recommendations": rec_ids}}
        )

    print("Η MongoDB ενημερώθηκε επιτυχώς με το πεδίο 'recommendations'!")

except Exception as e:
    print(f"Σφάλμα: {e}")

finally:
    if 'spark' in locals():
        spark.stop()