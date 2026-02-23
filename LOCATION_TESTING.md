# Location Tracking - Testing Guide

## Prerequisites
- Both backend and frontend must be running
- Backend: `npm run start:dev` (default port 3000)
- Frontend: `npm run dev` (default port 3001)
- Student account with active class session
- Teacher must have opened attendance for a class session

## Testing Checklist

### 1. Student Location Submission
- [ ] Login as a student
- [ ] Navigate to student page (/student)
- [ ] Verify class sessions are displayed
- [ ] Click "📍 ตำแหน่ง" button on an active session
- [ ] Map modal appears with OpenStreetMap
- [ ] Allow browser to access location
- [ ] Verify location coordinates are displayed
- [ ] Verify accuracy is shown
- [ ] Click "ส่งตำแหน่ง" button
- [ ] Verify success message (no error message)
- [ ] Check database - StudentLocation record should be created

### 2. Location Accuracy
- [ ] Multiple location submissions from same student
- [ ] Verify each submission has different timestamp
- [ ] Check accuracy values (should be realistic, typically 10-50 meters)

### 3. Map Functionality
- [ ] Map displays correctly
- [ ] Student marker appears in blue
- [ ] Accuracy circle is visible around student marker
- [ ] Map is centered on student location
- [ ] Can interact with map (zoom, pan)

### 4. Error Handling
- [ ] **Deny Location Access**: Click button, deny permission
  - [ ] Should show error message
  - [ ] "Unable to get your location"
- [ ] **Network Error**: Submit location with network disabled
  - [ ] Should show error message
  - [ ] "ไม่สามารถบันทึกตำแหน่งได้"
- [ ] **Closed Session**: Try location button when session is closed
  - [ ] Button should be disabled (gray)
  - [ ] Cannot click button

### 5. API Testing with cURL

#### Record Location
```bash
curl -X POST http://localhost:3000/attendance/location/record \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "SESSION_ID",
    "latitude": 13.7563,
    "longitude": 100.5018,
    "accuracy": 20,
    "timestamp": "2026-02-24T10:30:00.000Z"
  }'
```

#### Get Student Location History
```bash
curl http://localhost:3000/attendance/location/session/SESSION_ID/student \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### Get Latest Location
```bash
curl http://localhost:3000/attendance/location/latest/SESSION_ID \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### Get All Session Locations (Teacher)
```bash
curl http://localhost:3000/attendance/location/session/SESSION_ID \
  -H "Authorization: Bearer TEACHER_TOKEN"
```

## Database Verification

Connect to MongoDB and check:

```javascript
// Check StudentLocation collection
db.studentlocations.find().pretty()

// Check specific session
db.studentlocations.find({ sessionId: ObjectId("...") }).pretty()

// Count locations
db.studentlocations.count()
```

## Performance Notes
- Location accuracy depends on device GPS hardware
- Indoor locations may have lower accuracy (30-100 meters)
- Outdoor locations typically have better accuracy (5-20 meters)
- First location request may take 3-5 seconds
- Subsequent requests typically take 1-2 seconds

## Troubleshooting

### Map Not Displaying
- [ ] Check browser console for errors
- [ ] Verify Leaflet CSS is loaded (check Network tab)
- [ ] Ensure HTTPS or localhost (geolocation requirement)
- [ ] Check if JavaScript is enabled

### Location Not Updating
- [ ] Verify device location services are enabled
- [ ] Check browser permission settings
- [ ] Try "Find New Location" button to refresh
- [ ] Some browsers may require HTTPS

### API Errors
- [ ] Verify JWT token is valid and not expired
- [ ] Check session ID is valid ObjectId
- [ ] Verify attendance is open for the session
- [ ] Check student is enrolled in the course

## Test Data Setup

### Create Test Session with Teacher
```bash
# 1. Login as admin/teacher
# 2. Create a course (if not exists)
# 3. Create a class session
# 4. Add student to course
# 5. Open attendance for session
```

### Browser DevTools Testing
- [ ] Open DevTools (F12)
- [ ] Go to Console tab
- [ ] Check `navigator.geolocation` support
- [ ] Monitor Network requests to location API
- [ ] Monitor localStorage for auth tokens
