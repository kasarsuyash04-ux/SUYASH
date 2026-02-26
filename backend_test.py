import requests
import sys
import json
from datetime import datetime

class StudentGradingAPITester:
    def __init__(self, base_url="https://marks-master.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.teacher_token = None
        self.student_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_ids = {
            'students': [],
            'teachers': [],
            'subjects': [],
            'marks': []
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}{endpoint}"
        req_headers = {'Content-Type': 'application/json'}
        if headers:
            req_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=req_headers, params=data)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=req_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=req_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=req_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json().get('detail', 'No detail')
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Raw response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Exception: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login and get token"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "/auth/login",
            200,
            data={"email": "admin@grading.com", "password": "admin123"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"   Admin token obtained: {self.admin_token[:20]}...")
            return True
        return False

    def get_auth_headers(self, token):
        return {'Authorization': f'Bearer {token}'}

    def test_dashboard_stats(self):
        """Test dashboard stats endpoint"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Dashboard Stats",
            "GET",
            "/dashboard/stats",
            200,
            headers=self.get_auth_headers(self.admin_token)
        )
        if success:
            print(f"   Stats: Students={response.get('total_students')}, Teachers={response.get('total_teachers')}, Subjects={response.get('total_subjects')}")
        return success

    def test_create_subject(self, name="Test Mathematics"):
        """Create a test subject"""
        if not self.admin_token:
            return False, None
        
        success, response = self.run_test(
            "Create Subject",
            "POST",
            "/subjects",
            200,
            data={"name": name},
            headers=self.get_auth_headers(self.admin_token)
        )
        if success and 'id' in response:
            self.created_ids['subjects'].append(response['id'])
            return True, response['id']
        return False, None

    def test_create_student(self, name="Test Student", email=None):
        """Create a test student"""
        if not self.admin_token:
            return False, None
        
        if not email:
            timestamp = datetime.now().strftime('%H%M%S')
            email = f"student{timestamp}@test.com"
        
        success, response = self.run_test(
            "Create Student",
            "POST",
            "/students",
            200,
            data={"name": name, "email": email, "password": "test123", "class_name": "10-A"},
            headers=self.get_auth_headers(self.admin_token)
        )
        if success and 'id' in response:
            self.created_ids['students'].append(response['id'])
            return True, response['id'], email
        return False, None, None

    def test_create_teacher(self, name="Test Teacher", email=None, subject_id=None):
        """Create a test teacher"""
        if not self.admin_token:
            return False, None
        
        if not email:
            timestamp = datetime.now().strftime('%H%M%S')
            email = f"teacher{timestamp}@test.com"
        
        success, response = self.run_test(
            "Create Teacher",
            "POST",
            "/teachers",
            200,
            data={"name": name, "email": email, "password": "test123", "subject_id": subject_id or ""},
            headers=self.get_auth_headers(self.admin_token)
        )
        if success and 'id' in response:
            self.created_ids['teachers'].append(response['id'])
            return True, response['id'], email
        return False, None, None

    def test_add_marks(self, student_id, subject_id, marks=85):
        """Add marks for a student"""
        if not self.admin_token:
            return False, None
        
        success, response = self.run_test(
            "Add Marks",
            "POST",
            "/marks",
            200,
            data={"student_id": student_id, "subject_id": subject_id, "marks": marks},
            headers=self.get_auth_headers(self.admin_token)
        )
        if success and 'id' in response:
            self.created_ids['marks'].append(response['id'])
            print(f"   Marks added: {marks}, Grade: {response.get('grade')}, GPA: {response.get('gpa')}")
            return True, response['id']
        return False, None

    def test_get_results(self):
        """Test results endpoint"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Get Results",
            "GET",
            "/results",
            200,
            headers=self.get_auth_headers(self.admin_token)
        )
        if success:
            results_count = len(response) if isinstance(response, list) else 0
            print(f"   Results found: {results_count} students")
            if results_count > 0:
                first_result = response[0]
                print(f"   Top student: {first_result.get('student_name')} - {first_result.get('percentage')}% - Grade {first_result.get('grade')}")
        return success

    def test_student_login(self, email, password="test123"):
        """Test student login"""
        success, response = self.run_test(
            "Student Login",
            "POST",
            "/auth/login",
            200,
            data={"email": email, "password": password}
        )
        if success and 'token' in response:
            self.student_token = response['token']
            return True
        return False

    def test_search_students(self):
        """Test search functionality"""
        if not self.admin_token:
            return False
        
        success, response = self.run_test(
            "Search Students",
            "GET",
            "/students?q=Test",
            200,
            headers=self.get_auth_headers(self.admin_token)
        )
        return success

    def test_grade_calculation(self):
        """Test grade calculation with different marks"""
        test_cases = [
            (95, "A+", 10.0),
            (85, "A", 9.0),
            (75, "B", 8.0),
            (65, "C", 7.0),
            (55, "D", 6.0),
            (45, "E", 5.0),
            (35, "F", 0.0)
        ]
        
        if not self.admin_token or not self.created_ids['students'] or not self.created_ids['subjects']:
            print("❌ Cannot test grade calculation - missing prerequisites")
            return False
        
        student_id = self.created_ids['students'][0]
        subject_id = self.created_ids['subjects'][0]
        
        all_passed = True
        for marks, expected_grade, expected_gpa in test_cases:
            # First delete any existing mark
            self.run_test("Delete Test Mark", "DELETE", f"/marks/test", 200, headers=self.get_auth_headers(self.admin_token))
            
            success, response = self.run_test(
                f"Grade Calculation (Marks: {marks})",
                "POST",
                "/marks",
                200,
                data={"student_id": student_id, "subject_id": subject_id, "marks": marks},
                headers=self.get_auth_headers(self.admin_token)
            )
            
            if success:
                actual_grade = response.get('grade')
                actual_gpa = response.get('gpa')
                if actual_grade == expected_grade and actual_gpa == expected_gpa:
                    print(f"   ✅ Marks {marks}: Grade {actual_grade}, GPA {actual_gpa}")
                else:
                    print(f"   ❌ Marks {marks}: Expected Grade {expected_grade}, GPA {expected_gpa} but got Grade {actual_grade}, GPA {actual_gpa}")
                    all_passed = False
                
                # Clean up - delete the mark
                if 'id' in response:
                    self.run_test("Cleanup Mark", "DELETE", f"/marks/{response['id']}", 200, headers=self.get_auth_headers(self.admin_token))
            else:
                all_passed = False
        
        return all_passed

    def cleanup(self):
        """Clean up created test data"""
        if not self.admin_token:
            return
        
        print(f"\n🧹 Cleaning up test data...")
        
        # Clean up marks first (due to foreign key constraints)
        for mark_id in self.created_ids['marks']:
            self.run_test("Cleanup Mark", "DELETE", f"/marks/{mark_id}", 200, headers=self.get_auth_headers(self.admin_token))
        
        # Clean up students
        for student_id in self.created_ids['students']:
            self.run_test("Cleanup Student", "DELETE", f"/students/{student_id}", 200, headers=self.get_auth_headers(self.admin_token))
        
        # Clean up teachers
        for teacher_id in self.created_ids['teachers']:
            self.run_test("Cleanup Teacher", "DELETE", f"/teachers/{teacher_id}", 200, headers=self.get_auth_headers(self.admin_token))
        
        # Clean up subjects
        for subject_id in self.created_ids['subjects']:
            self.run_test("Cleanup Subject", "DELETE", f"/subjects/{subject_id}", 200, headers=self.get_auth_headers(self.admin_token))

def main():
    print("🚀 Starting Student Grading System API Tests")
    print("=" * 50)
    
    tester = StudentGradingAPITester()
    
    try:
        # Basic auth test
        if not tester.test_admin_login():
            print("❌ Admin login failed, stopping tests")
            return 1

        # Dashboard stats
        tester.test_dashboard_stats()

        # Create test data
        subject_success, subject_id = tester.test_create_subject()
        if not subject_success:
            print("❌ Failed to create subject")
            return 1

        student_success, student_id, student_email = tester.test_create_student()
        if not student_success:
            print("❌ Failed to create student")
            return 1

        teacher_success, teacher_id, teacher_email = tester.test_create_teacher(subject_id=subject_id)
        if not teacher_success:
            print("❌ Failed to create teacher")
            return 1

        # Test marks and results
        if not tester.test_add_marks(student_id, subject_id, 85):
            print("❌ Failed to add marks")
            return 1

        # Test results calculation
        if not tester.test_get_results():
            print("❌ Failed to get results")
            return 1

        # Test student login
        if not tester.test_student_login(student_email):
            print("❌ Student login failed")

        # Test search functionality
        tester.test_search_students()

        # Test grade calculations
        tester.test_grade_calculation()

        # Print final results
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
        
        if tester.tests_passed == tester.tests_run:
            print("✅ All tests passed!")
            return 0
        else:
            failed_tests = tester.tests_run - tester.tests_passed
            print(f"❌ {failed_tests} tests failed")
            return 1

    finally:
        # Always cleanup
        tester.cleanup()

if __name__ == "__main__":
    sys.exit(main())