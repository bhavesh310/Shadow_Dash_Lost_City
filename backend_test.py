#!/usr/bin/env python3
"""
Backend API Testing for Shadow Dash: Lost City
Tests all game-related endpoints for leaderboard functionality
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any

class ShadowDashAPITester:
    def __init__(self, base_url: str = "https://dash-infinity-5.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, passed: bool, message: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if passed:
            self.tests_passed += 1
            print(f"✅ {name}: PASSED")
        else:
            print(f"❌ {name}: FAILED - {message}")
        
        self.test_results.append({
            "test": name,
            "passed": passed,
            "message": message,
            "response_data": response_data
        })

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int = 200, data: Dict = None) -> tuple:
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            print(f"\n🔍 Testing {name}...")
            print(f"   URL: {url}")
            
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            else:
                self.log_test(name, False, f"Unsupported method: {method}")
                return False, {}

            print(f"   Status: {response.status_code}")
            
            # Check status code
            if response.status_code != expected_status:
                self.log_test(name, False, f"Expected status {expected_status}, got {response.status_code}")
                return False, {}
            
            # Try to parse JSON response
            try:
                response_json = response.json()
                self.log_test(name, True, response_data=response_json)
                return True, response_json
            except json.JSONDecodeError:
                # For endpoints that might not return JSON
                if response.text:
                    self.log_test(name, True, response_data={"raw_response": response.text})
                    return True, {"raw_response": response.text}
                else:
                    self.log_test(name, False, "Empty response body")
                    return False, {}

        except requests.exceptions.ConnectionError:
            self.log_test(name, False, "Connection failed - API server may be down")
            return False, {}
        except requests.exceptions.Timeout:
            self.log_test(name, False, "Request timed out")
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Unexpected error: {str(e)}")
            return False, {}

    def test_api_health(self):
        """Test API health endpoint"""
        success, response = self.run_test(
            "API Health Check",
            "GET", 
            "",
            200
        )
        return success and response.get("message") == "Shadow Dash: Lost City API"

    def test_submit_score(self):
        """Test score submission"""
        test_data = {
            "player_name": f"TestPlayer_{datetime.now().strftime('%H%M%S')}",
            "score": 15420,
            "distance": 542,
            "shards_collected": 87
        }
        
        success, response = self.run_test(
            "Submit Score",
            "POST",
            "scores",
            200,
            data=test_data
        )
        
        if success:
            # Verify response contains expected fields
            required_fields = ["id", "player_name", "score", "distance", "shards_collected", "timestamp"]
            for field in required_fields:
                if field not in response:
                    self.log_test("Submit Score - Response Validation", False, f"Missing field: {field}")
                    return False
            
            # Verify data matches
            if response["player_name"] != test_data["player_name"]:
                self.log_test("Submit Score - Data Validation", False, "Player name mismatch")
                return False
            
            if response["score"] != test_data["score"]:
                self.log_test("Submit Score - Data Validation", False, "Score mismatch")
                return False
                
            self.log_test("Submit Score - Data Validation", True)
            return response["id"]  # Return the ID for further tests
        
        return False

    def test_get_leaderboard(self):
        """Test leaderboard retrieval"""
        success, response = self.run_test(
            "Get Leaderboard",
            "GET",
            "scores/leaderboard",
            200
        )
        
        if success:
            # Verify response is a list
            if not isinstance(response, list):
                self.log_test("Leaderboard - Response Type", False, "Expected list response")
                return False
            
            # If there are scores, verify structure
            if len(response) > 0:
                score_entry = response[0]
                required_fields = ["id", "player_name", "score", "distance", "shards_collected", "timestamp"]
                
                for field in required_fields:
                    if field not in score_entry:
                        self.log_test("Leaderboard - Entry Structure", False, f"Missing field: {field}")
                        return False
                
                # Verify scores are sorted in descending order
                if len(response) > 1:
                    for i in range(1, len(response)):
                        if response[i-1]["score"] < response[i]["score"]:
                            self.log_test("Leaderboard - Sorting", False, "Scores not properly sorted")
                            return False
                    
                    self.log_test("Leaderboard - Sorting", True)
                
                self.log_test("Leaderboard - Entry Structure", True)
            else:
                print("   ℹ️  Empty leaderboard (expected for new installation)")
            
            return True
        
        return False

    def test_status_endpoints(self):
        """Test status check endpoints"""
        # Test POST status
        test_data = {
            "client_name": f"test_client_{datetime.now().strftime('%H%M%S')}"
        }
        
        success, response = self.run_test(
            "Create Status Check",
            "POST",
            "status",
            200,
            data=test_data
        )
        
        if not success:
            return False
        
        # Verify response structure
        required_fields = ["id", "client_name", "timestamp"]
        for field in required_fields:
            if field not in response:
                self.log_test("Status Check - Response Structure", False, f"Missing field: {field}")
                return False
        
        self.log_test("Status Check - Response Structure", True)
        
        # Test GET status
        success, response = self.run_test(
            "Get Status Checks",
            "GET",
            "status",
            200
        )
        
        if success and isinstance(response, list):
            self.log_test("Get Status Checks - Structure", True)
            return True
        else:
            self.log_test("Get Status Checks - Structure", False, "Expected list response")
            return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Shadow Dash API Tests")
        print("=" * 50)
        
        # Test API health
        if not self.test_api_health():
            print("❌ API Health check failed, stopping tests")
            return False
        
        # Test score submission and leaderboard
        score_id = self.test_submit_score()
        if not score_id:
            print("❌ Score submission failed")
        
        if not self.test_get_leaderboard():
            print("❌ Leaderboard retrieval failed")
        
        # Test status endpoints
        if not self.test_status_endpoints():
            print("❌ Status endpoints failed")
        
        return True

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed")
            return False

def main():
    """Main test execution"""
    tester = ShadowDashAPITester()
    
    try:
        tester.run_all_tests()
        success = tester.print_summary()
        return 0 if success else 1
        
    except KeyboardInterrupt:
        print("\n⚠️  Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n❌ Unexpected error during testing: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())