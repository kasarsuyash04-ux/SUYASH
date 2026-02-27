from fastapi import FastAPI, APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import jwt, JWTError

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET')
JWT_ALGORITHM = "HS256"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# --- Grading Logic ---
def calculate_grade(marks):
    if marks >= 90:
        return "A+", 10.0
    elif marks >= 80:
        return "A", 9.0
    elif marks >= 70:
        return "B", 8.0
    elif marks >= 60:
        return "C", 7.0
    elif marks >= 50:
        return "D", 6.0
    elif marks >= 40:
        return "E", 5.0
    else:
        return "F", 0.0

# --- JWT Helpers ---
def create_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=24)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# --- Pydantic Models ---
class LoginRequest(BaseModel):
    email: str
    password: str
    role: str = ""

class UserCreate(BaseModel):
    name: str
    email: str
    password: str = ""
    role: str = "student"
    class_name: str = ""
    subject_id: str = ""

class UserUpdate(BaseModel):
    name: str
    email: str
    password: str = ""
    class_name: str = ""
    subject_id: str = ""

class SubjectCreate(BaseModel):
    name: str

class MarkCreate(BaseModel):
    student_id: str
    subject_id: str
    marks: float

class MarkUpdate(BaseModel):
    marks: float

# --- Auth Routes ---
@api_router.post("/auth/login")
async def login(req: LoginRequest):
    user = await db.users.find_one({"email": req.email}, {"_id": 0})
    if not user or not pwd_context.verify(req.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if req.role and user["role"] != req.role:
        raise HTTPException(
            status_code=403,
            detail=f"This account is not registered as a {req.role}. Your account role is: {user['role']}"
        )
    token = create_token({
        "id": user["id"], "role": user["role"],
        "name": user["name"], "email": user["email"]
    })
    return {"token": token, "user": {k: v for k, v in user.items() if k != "password"}}

@api_router.get("/auth/me")
async def get_me(user=Depends(get_current_user)):
    db_user = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password": 0})
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user

@api_router.post("/auth/seed")
async def seed_admin():
    existing = await db.users.find_one({"role": "admin"})
    if existing:
        return {"message": "Admin already exists"}
    admin = {
        "id": str(uuid.uuid4()),
        "name": "Administrator",
        "email": "admin@grading.com",
        "password": pwd_context.hash("admin123"),
        "role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(admin)
    return {"message": "Admin created", "email": "admin@grading.com", "password": "admin123"}

# --- Student Routes ---
@api_router.get("/students")
async def get_students(q: Optional[str] = None, user=Depends(get_current_user)):
    query = {"role": "student"}
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"email": {"$regex": q, "$options": "i"}}
        ]
    students = await db.users.find(query, {"_id": 0, "password": 0}).to_list(1000)
    return students

@api_router.post("/students")
async def create_student(data: UserCreate, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    student = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "email": data.email,
        "password": pwd_context.hash(data.password),
        "role": "student",
        "class_name": data.class_name or "",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(student)
    return {k: v for k, v in student.items() if k not in ("_id", "password")}

@api_router.put("/students/{student_id}")
async def update_student(student_id: str, data: UserUpdate, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    update = {"name": data.name, "email": data.email, "class_name": data.class_name or ""}
    if data.password:
        update["password"] = pwd_context.hash(data.password)
    result = await db.users.update_one({"id": student_id, "role": "student"}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Updated"}

@api_router.delete("/students/{student_id}")
async def delete_student(student_id: str, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    await db.users.delete_one({"id": student_id, "role": "student"})
    await db.marks.delete_many({"student_id": student_id})
    return {"message": "Deleted"}

# --- Teacher Routes ---
@api_router.get("/teachers")
async def get_teachers(user=Depends(get_current_user)):
    teachers = await db.users.find({"role": "teacher"}, {"_id": 0, "password": 0}).to_list(1000)
    return teachers

@api_router.post("/teachers")
async def create_teacher(data: UserCreate, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    teacher = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "email": data.email,
        "password": pwd_context.hash(data.password),
        "role": "teacher",
        "subject_id": data.subject_id or "",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(teacher)
    return {k: v for k, v in teacher.items() if k not in ("_id", "password")}

@api_router.put("/teachers/{teacher_id}")
async def update_teacher(teacher_id: str, data: UserUpdate, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    update = {"name": data.name, "email": data.email, "subject_id": data.subject_id or ""}
    if data.password:
        update["password"] = pwd_context.hash(data.password)
    result = await db.users.update_one({"id": teacher_id, "role": "teacher"}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return {"message": "Updated"}

@api_router.delete("/teachers/{teacher_id}")
async def delete_teacher(teacher_id: str, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    await db.users.delete_one({"id": teacher_id, "role": "teacher"})
    return {"message": "Deleted"}

# --- Subject Routes ---
@api_router.get("/subjects")
async def get_subjects(user=Depends(get_current_user)):
    subjects = await db.subjects.find({}, {"_id": 0}).to_list(1000)
    return subjects

@api_router.post("/subjects")
async def create_subject(data: SubjectCreate, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    subject = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.subjects.insert_one(subject)
    return {k: v for k, v in subject.items() if k != "_id"}

@api_router.put("/subjects/{subject_id}")
async def update_subject(subject_id: str, data: SubjectCreate, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    result = await db.subjects.update_one({"id": subject_id}, {"$set": {"name": data.name}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Subject not found")
    return {"message": "Updated"}

@api_router.delete("/subjects/{subject_id}")
async def delete_subject(subject_id: str, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    await db.subjects.delete_one({"id": subject_id})
    await db.marks.delete_many({"subject_id": subject_id})
    return {"message": "Deleted"}

# --- Marks Routes ---
@api_router.get("/marks")
async def get_marks(student_id: Optional[str] = None, subject_id: Optional[str] = None, user=Depends(get_current_user)):
    query = {}
    if student_id:
        query["student_id"] = student_id
    if subject_id:
        query["subject_id"] = subject_id
    if user["role"] == "student":
        query["student_id"] = user["id"]
    marks = await db.marks.find(query, {"_id": 0}).to_list(10000)
    return marks

@api_router.post("/marks")
async def add_marks(data: MarkCreate, user=Depends(get_current_user)):
    if user["role"] not in ("admin", "teacher"):
        raise HTTPException(status_code=403, detail="Not authorized")
    if data.marks < 0 or data.marks > 100:
        raise HTTPException(status_code=400, detail="Marks must be between 0 and 100")
    student = await db.users.find_one({"id": data.student_id, "role": "student"})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    subject = await db.subjects.find_one({"id": data.subject_id})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    existing = await db.marks.find_one({"student_id": data.student_id, "subject_id": data.subject_id})
    if existing:
        raise HTTPException(status_code=400, detail="Marks already exist for this student in this subject")
    grade, gpa = calculate_grade(data.marks)
    mark = {
        "id": str(uuid.uuid4()),
        "student_id": data.student_id,
        "subject_id": data.subject_id,
        "marks": data.marks,
        "grade": grade,
        "gpa": gpa,
        "teacher_id": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.marks.insert_one(mark)
    return {k: v for k, v in mark.items() if k != "_id"}

@api_router.put("/marks/{mark_id}")
async def update_marks(mark_id: str, data: MarkUpdate, user=Depends(get_current_user)):
    if user["role"] not in ("admin", "teacher"):
        raise HTTPException(status_code=403, detail="Not authorized")
    if data.marks < 0 or data.marks > 100:
        raise HTTPException(status_code=400, detail="Marks must be between 0 and 100")
    grade, gpa = calculate_grade(data.marks)
    result = await db.marks.update_one(
        {"id": mark_id},
        {"$set": {"marks": data.marks, "grade": grade, "gpa": gpa, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Mark not found")
    return {"message": "Updated", "grade": grade, "gpa": gpa}

@api_router.delete("/marks/{mark_id}")
async def delete_marks(mark_id: str, user=Depends(get_current_user)):
    if user["role"] not in ("admin", "teacher"):
        raise HTTPException(status_code=403, detail="Not authorized")
    await db.marks.delete_one({"id": mark_id})
    return {"message": "Deleted"}

# --- Results Routes ---
@api_router.get("/results")
async def get_results(user=Depends(get_current_user)):
    # Always rank ALL students first for correct rank
    all_students = await db.users.find({"role": "student"}, {"_id": 0, "password": 0}).to_list(1000)
    subjects = await db.subjects.find({}, {"_id": 0}).to_list(1000)
    subject_map = {s["id"]: s["name"] for s in subjects}
    results = []
    for student in all_students:
        marks = await db.marks.find({"student_id": student["id"]}, {"_id": 0}).to_list(100)
        if not marks:
            continue
        total = sum(m["marks"] for m in marks)
        count = len(marks)
        percentage = total / count if count > 0 else 0
        avg_gpa = sum(m["gpa"] for m in marks) / count if count > 0 else 0
        overall_grade, _ = calculate_grade(percentage)
        subject_marks = []
        for m in marks:
            subject_marks.append({
                "subject_name": subject_map.get(m["subject_id"], "Unknown"),
                "subject_id": m["subject_id"],
                "marks": m["marks"],
                "grade": m["grade"],
                "gpa": m["gpa"],
                "mark_id": m["id"]
            })
        results.append({
            "student_id": student["id"],
            "student_name": student["name"],
            "class_name": student.get("class_name", ""),
            "email": student["email"],
            "total_marks": total,
            "subject_count": count,
            "percentage": round(percentage, 2),
            "grade": overall_grade,
            "gpa": round(avg_gpa, 2),
            "cgpa": round(avg_gpa, 2),
            "subject_marks": subject_marks
        })
    results.sort(key=lambda x: x["percentage"], reverse=True)
    total_ranked = len(results)
    for i, r in enumerate(results):
        r["rank"] = i + 1
        r["total_ranked"] = total_ranked
    # Filter to only student's own result AFTER global ranking
    if user["role"] == "student":
        results = [r for r in results if r["student_id"] == user["id"]]
    return results

# --- Bulk Marks Save ---
class BulkMarkItem(BaseModel):
    student_id: str
    marks: float

class BulkMarkCreate(BaseModel):
    subject_id: str
    items: List[BulkMarkItem]

@api_router.post("/marks/bulk")
async def save_bulk_marks(data: BulkMarkCreate, user=Depends(get_current_user)):
    if user["role"] not in ("admin", "teacher"):
        raise HTTPException(status_code=403, detail="Not authorized")
    subject = await db.subjects.find_one({"id": data.subject_id})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    saved = 0
    errors = []
    for item in data.items:
        if item.marks < 0 or item.marks > 100:
            errors.append(f"Invalid marks {item.marks} for student {item.student_id}")
            continue
        grade, gpa = calculate_grade(item.marks)
        existing = await db.marks.find_one({"student_id": item.student_id, "subject_id": data.subject_id})
        if existing:
            await db.marks.update_one(
                {"id": existing["id"]},
                {"$set": {"marks": item.marks, "grade": grade, "gpa": gpa, "updated_at": datetime.now(timezone.utc).isoformat()}}
            )
        else:
            mark = {
                "id": str(uuid.uuid4()),
                "student_id": item.student_id,
                "subject_id": data.subject_id,
                "marks": item.marks,
                "grade": grade,
                "gpa": gpa,
                "teacher_id": user["id"],
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
            await db.marks.insert_one(mark)
        saved += 1
    return {"saved": saved, "errors": errors}

@api_router.get("/results/{student_id}")
async def get_student_result(student_id: str, user=Depends(get_current_user)):
    student = await db.users.find_one({"id": student_id, "role": "student"}, {"_id": 0, "password": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    subjects = await db.subjects.find({}, {"_id": 0}).to_list(1000)
    subject_map = {s["id"]: s["name"] for s in subjects}
    marks = await db.marks.find({"student_id": student_id}, {"_id": 0}).to_list(100)
    total = sum(m["marks"] for m in marks) if marks else 0
    count = len(marks)
    percentage = total / count if count > 0 else 0
    avg_gpa = sum(m["gpa"] for m in marks) / count if count > 0 else 0
    overall_grade, _ = calculate_grade(percentage) if marks else ("N/A", 0)
    subject_marks = []
    for m in marks:
        subject_marks.append({
            "subject_name": subject_map.get(m["subject_id"], "Unknown"),
            "subject_id": m["subject_id"],
            "marks": m["marks"],
            "grade": m["grade"],
            "gpa": m["gpa"],
            "mark_id": m["id"]
        })
    return {
        "student": student,
        "total_marks": total,
        "subject_count": count,
        "percentage": round(percentage, 2),
        "grade": overall_grade,
        "gpa": round(avg_gpa, 2),
        "cgpa": round(avg_gpa, 2),
        "subject_marks": subject_marks
    }

# --- Dashboard Stats ---
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(user=Depends(get_current_user)):
    total_students = await db.users.count_documents({"role": "student"})
    total_teachers = await db.users.count_documents({"role": "teacher"})
    total_subjects = await db.subjects.count_documents({})
    total_marks = await db.marks.count_documents({})
    marks_list = await db.marks.find({}, {"_id": 0, "grade": 1}).to_list(10000)
    grade_dist = {}
    for m in marks_list:
        g = m.get("grade", "N/A")
        grade_dist[g] = grade_dist.get(g, 0) + 1
    recent = await db.marks.find({}, {"_id": 0}).sort("created_at", -1).to_list(10)
    return {
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_subjects": total_subjects,
        "total_marks": total_marks,
        "grade_distribution": grade_dist,
        "recent_marks": recent
    }

# --- Rankings ---
@api_router.get("/rankings")
async def get_rankings(user=Depends(get_current_user)):
    students = await db.users.find({"role": "student"}, {"_id": 0, "password": 0}).to_list(1000)
    rankings = []
    for student in students:
        marks = await db.marks.find({"student_id": student["id"]}, {"_id": 0}).to_list(100)
        if not marks:
            continue
        total = sum(m["marks"] for m in marks)
        count = len(marks)
        percentage = total / count if count > 0 else 0
        avg_gpa = sum(m["gpa"] for m in marks) / count if count > 0 else 0
        rankings.append({
            "student_id": student["id"],
            "name": student["name"],
            "class_name": student.get("class_name", ""),
            "percentage": round(percentage, 2),
            "cgpa": round(avg_gpa, 2),
            "subject_count": count
        })
    rankings.sort(key=lambda x: x["percentage"], reverse=True)
    for i, r in enumerate(rankings):
        r["rank"] = i + 1
    return rankings

# --- App Setup ---
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup():
    await db.users.create_index("id", unique=True)
    await db.users.create_index("email", unique=True)
    await db.subjects.create_index("id", unique=True)
    await db.marks.create_index("id", unique=True)
    await db.marks.create_index([("student_id", 1), ("subject_id", 1)])
    existing = await db.users.find_one({"role": "admin"})
    if not existing:
        admin = {
            "id": str(uuid.uuid4()),
            "name": "Administrator",
            "email": "admin@grading.com",
            "password": pwd_context.hash("admin123"),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin)
        logger.info("Default admin seeded: admin@grading.com / admin123")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
