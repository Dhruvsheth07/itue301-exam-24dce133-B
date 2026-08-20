# Hospital Appointment System — MedCare Plus

ITUE301 Advanced Web Development Frameworks — Set A Examination Project.

---

## 1. Project Name
Hospital Appointment System — MedCare Plus

---

## 2. Technology
- **Frontend**: React, React Router
- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **ODM**: Mongoose
- **API Communication**: Native Fetch API (Asynchronous async/await)
- **Environment Management**: dotenv
- **Styling**: Vanilla CSS

---

## 3. Frontend Setup
```bash
# Navigate to frontend folder
cd frontend

# Install frontend dependencies
npm install

# Start React development server
npm run dev
```
Frontend runs by default at `http://localhost:5173`.

---

## 4. Backend Setup
```bash
# Navigate to backend folder
cd backend

# Install backend dependencies
npm install

# Start Express server
npm start
# OR: node server.js
```
Backend runs by default at `http://localhost:5000`.

---

## 5. MongoDB Setup
1. Create a `.env` file in the root directory (or in `backend/`) based on `.env.example`.
2. Provide your MongoDB connection string in `MONGO_URI`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/hospital_db
   ```
3. To test Mongoose schemas, reference population, and validation failures:
   ```bash
   cd backend
   npm run test-db
   ```

---

## 6. Environment Variables
Create a local `.env` file with the following variables:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```
> **Note**: `.env` is listed in `.gitignore` and should never be committed to source control.

---

## 7. REST API Endpoints
| HTTP Method | Endpoint | Description | Status Code |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/doctors` | Returns all available doctors | `200 OK` |
| `GET` | `/api/v1/appointments` | Returns all scheduled appointments | `200 OK` |
| `POST` | `/api/v1/appointments` | Creates a new appointment | `201 Created` |

---

## 8. Project Structure
```text
itue301-exam-[roll-number]-[batch]/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   └── Navigation.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── HomePage.jsx
│   │   │   ├── doctors/
│   │   │   │   └── DoctorsPage.jsx
│   │   │   └── booking/
│   │   │       └── BookingPage.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── App.css
│   │   └── index.css
│   │
│   └── package.json
│
├── backend/
│   ├── models/
│   │   ├── Patient.js
│   │   ├── Doctor.js
│   │   └── Appointment.js
│   │
│   ├── server.js
│   ├── test-db.js
│   └── package.json
│
├── .env.example
├── .gitignore
└── README.md
```
