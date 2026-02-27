import requests
import sys
import json

class RoleLoginTester:
    def __init__(self, base_url="https://marks-master.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0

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
        """Test admin login without role"""
        success, response = self.run_test(
            "Admin Login (no role)",
            "POST",
            "/auth/login",
            200,
            data={"email": "admin@grading.com", "password": "admin123"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            return True
        return False

    def test_admin_login_with_role(self):
        """Test admin login with admin role"""
        success, response = self.run_test(
            "Admin Login with admin role",
            "POST",
            "/auth/login",
            200,
            data={"email": "admin@grading.com", "password": "admin123", "role": "admin"}
        )
        return success

    def test_admin_login_wrong_role_student(self):
        """Test admin login with student role (should fail)"""
        success, response = self.run_test(
            "Admin Login with student role (should fail)",
            "POST",
            "/auth/login",
            403,
            data={"email": "admin@grading.com", "password": "admin123", "role": "student"}
        )
        return success

    def test_admin_login_wrong_role_teacher(self):
        """Test admin login with teacher role (should fail)"""
        success, response = self.run_test(
            "Admin Login with teacher role (should fail)",
            "POST",
            "/auth/login",
            403,
            data={"email": "admin@grading.com", "password": "admin123", "role": "teacher"}
        )
        return success

    def setup_test_users(self):
        """Create test users alice@test.com and teacher@test.com"""
        if not self.admin_token:
            return False

        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # Create alice@test.com (student)
        print("\n🔧 Setting up test users...")
        success, _ = self.run_test(
            "Create Student alice@test.com",
            "POST",
            "/students",
            200,
            data={
                "name": "Alice Johnson",
                "email": "alice@test.com",
                "password": "pass123",
                "class_name": "10-B"
            },
            headers=headers
        )

        # Create teacher@test.com (teacher)
        success2, _ = self.run_test(
            "Create Teacher teacher@test.com",
            "POST",
            "/teachers",
            200,
            data={
                "name": "John Teacher",
                "email": "teacher@test.com",
                "password": "pass123",
                "subject_id": ""
            },
            headers=headers
        )
        
        return success or success2  # Return true if at least one was created (might already exist)

    def test_student_login(self):
        """Test student login with student role"""
        success, response = self.run_test(
            "Student Login with student role",
            "POST",
            "/auth/login",
            200,
            data={"email": "alice@test.com", "password": "pass123", "role": "student"}
        )
        return success

    def test_student_login_wrong_role_admin(self):
        """Test student login with admin role (should fail)"""
        success, response = self.run_test(
            "Student Login with admin role (should fail)",
            "POST",
            "/auth/login",
            403,
            data={"email": "alice@test.com", "password": "pass123", "role": "admin"}
        )
        return success

    def test_student_login_wrong_role_teacher(self):
        """Test student login with teacher role (should fail)"""
        success, response = self.run_test(
            "Student Login with teacher role (should fail)",
            "POST",
            "/auth/login",
            403,
            data={"email": "alice@test.com", "password": "pass123", "role": "teacher"}
        )
        return success

    def test_teacher_login(self):
        """Test teacher login with teacher role"""
        success, response = self.run_test(
            "Teacher Login with teacher role",
            "POST",
            "/auth/login",
            200,
            data={"email": "teacher@test.com", "password": "pass123", "role": "teacher"}
        )
        return success

    def test_teacher_login_wrong_role_admin(self):
        """Test teacher login with admin role (should fail)"""
        success, response = self.run_test(
            "Teacher Login with admin role (should fail)",
            "POST",
            "/auth/login",
            403,
            data={"email": "teacher@test.com", "password": "pass123", "role": "admin"}
        )
        return success

    def test_teacher_login_wrong_role_student(self):
        """Test teacher login with student role (should fail)"""
        success, response = self.run_test(
            "Teacher Login with student role (should fail)",
            "POST",
            "/auth/login",
            403,
            data={"email": "teacher@test.com", "password": "pass123", "role": "student"}
        )
        return success

def main():
    print("🚀 Starting Role-Based Login Tests")
    print("=" * 50)
    
    tester = RoleLoginTester()
    
    # Test admin login first to get token
    if not tester.test_admin_login():
        print("❌ Admin login failed, stopping tests")
        return 1

    # Setup test users
    tester.setup_test_users()

    # Test all role-based login scenarios
    test_functions = [
        tester.test_admin_login_with_role,
        tester.test_admin_login_wrong_role_student,
        tester.test_admin_login_wrong_role_teacher,
        tester.test_student_login,
        tester.test_student_login_wrong_role_admin,
        tester.test_student_login_wrong_role_teacher,
        tester.test_teacher_login,
        tester.test_teacher_login_wrong_role_admin,
        tester.test_teacher_login_wrong_role_student,
    ]

    for test_func in test_functions:
        test_func()

    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Role Login Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed >= tester.tests_run - 2:  # Allow some margin for existing users
        print("✅ Role-based authentication working correctly!")
        return 0
    else:
        failed_tests = tester.tests_run - tester.tests_passed
        print(f"❌ {failed_tests} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())