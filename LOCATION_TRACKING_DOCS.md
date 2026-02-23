# Location Tracking Feature Documentation

## Overview
A real-time location tracking system for students to verify their attendance by sharing their GPS location during class sessions.

## Features

### Backend Features
- **Location Recording**: Students can send their real-time GPS coordinates
- **Location Retrieval**: Teachers and students can view recorded locations
- **Accuracy Tracking**: Stores GPS accuracy information for each location record
- **Timestamp Logging**: All locations are timestamped for verification

### Frontend Features
- **Geolocation API Integration**: Captures student's current GPS coordinates
- **Interactive Map Display**: Shows student location and classroom location on an OpenStreetMap
- **Accuracy Circle**: Visual representation of GPS accuracy radius
- **Real-time Location Updates**: Students can update their location multiple times
- **Location Submission**: Send location data to the server for verification

## API Endpoints

### 1. Record Student Location
**Endpoint**: `POST /attendance/location/record`
**Role Required**: `student`

**Request Body**:
```json
{
  "sessionId": "ObjectId",
  "latitude": 13.7563,
  "longitude": 100.5018,
  "accuracy": 15.5,
  "timestamp": "2026-02-24T10:30:00.000Z"
}
```

**Response** (201 Created):
```json
{
  "_id": "ObjectId",
  "studentId": "ObjectId",
  "sessionId": "ObjectId",
  "latitude": 13.7563,
  "longitude": 100.5018,
  "accuracy": 15.5,
  "timestamp": "2026-02-24T10:30:00.000Z",
  "createdAt": "2026-02-24T10:30:00.000Z",
  "updatedAt": "2026-02-24T10:30:00.000Z"
}
```

### 2. Get Student Location History
**Endpoint**: `GET /attendance/location/session/:sessionId/student`
**Role Required**: `student`
**Auth Required**: Authorization header with JWT token

**Response** (200 OK):
```json
[
  {
    "_id": "ObjectId",
    "studentId": "ObjectId",
    "sessionId": "ObjectId",
    "latitude": 13.7563,
    "longitude": 100.5018,
    "accuracy": 15.5,
    "timestamp": "2026-02-24T10:30:00.000Z"
  }
]
```

### 3. Get All Session Student Locations
**Endpoint**: `GET /attendance/location/session/:sessionId`
**Role Required**: `teacher` or `admin`

**Response** (200 OK):
```json
[
  {
    "_id": "ObjectId",
    "studentId": {
      "_id": "ObjectId",
      "fullName": "John Doe",
      "email": "john@example.com"
    },
    "sessionId": "ObjectId",
    "latitude": 13.7563,
    "longitude": 100.5018,
    "accuracy": 15.5,
    "timestamp": "2026-02-24T10:30:00.000Z"
  }
]
```

### 4. Get Latest Student Location
**Endpoint**: `GET /attendance/location/latest/:sessionId`
**Role Required**: `student`
**Auth Required**: Authorization header with JWT token

**Response** (200 OK):
```json
{
  "_id": "ObjectId",
  "studentId": "ObjectId",
  "sessionId": "ObjectId",
  "latitude": 13.7563,
  "longitude": 100.5018,
  "accuracy": 15.5,
  "timestamp": "2026-02-24T10:30:00.000Z"
}
```

## Database Schema

### StudentLocation Collection
```typescript
{
  _id: ObjectId,
  studentId: ObjectId (ref: User),
  sessionId: ObjectId (ref: ClassSession),
  latitude: Number,
  longitude: Number,
  accuracy: Number (meters),
  timestamp: Date,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**:
- Compound index on `{ studentId: 1, sessionId: 1, timestamp: -1 }`

## Frontend Components

### 1. useLocationTracking Hook
**Location**: `app/hooks/useLocationTracking.ts`

**Returns**:
```typescript
{
  location: { latitude, longitude, accuracy } | null,
  error: string | null,
  isTracking: boolean,
  startTracking: () => void,
  stopTracking: () => void
}
```

### 2. LocationMap Component
**Location**: `app/components/LocationMap.tsx`

**Props**:
```typescript
{
  studentLocation?: { latitude, longitude, accuracy },
  sessionLocations?: Array<StudentLocation>,
  classroomLat?: number,
  classroomLng?: number
}
```

Features:
- Displays interactive OpenStreetMap
- Shows student's current position with marker
- Shows accuracy radius as a blue circle
- Show classroom location (if provided) with red marker
- Recenters map on location updates

### 3. Updated Student Page
**Location**: `app/student/page.tsx`

**New Features**:
- Location button (📍) for each active class session
- Map modal showing real-time location
- Location details (latitude, longitude, accuracy)
- Buttons to refresh location and submit to server

## Usage Flow

### For Students
1. Open student page
2. Find the class session you want to check in for
3. Click the "📍 ตำแหน่ง" (Location) button
4. Allow browser to access location
5. View location on map
6. Click "ส่งตำแหน่ง" (Send Location) to submit to server
7. Location is recorded in the database

### For Teachers
1. Open a class session
2. Check "Get All Session Student Locations" endpoint
3. View all student locations on a map
4. Verify students are in the classroom

## Browser Requirements
- Modern browser with Geolocation API support
- HTTPS connection (Geolocation requires secure context)
- JavaScript enabled

## Privacy Notes
- User must grant permission to access location
- Location is only sent when student clicks the submit button
- Location data is stored in the database with timestamps
- Teachers can only view locations of their own students

## Dependencies
- `leaflet` - Map library
- `react-leaflet` - React bindings for Leaflet
- `@types/leaflet` - TypeScript types for Leaflet

## Error Handling
- If geolocation is denied: "Unable to get your location" message
- If browser doesn't support geolocation: "Geolocation is not supported" error
- If location submission fails: Error message is displayed to user
