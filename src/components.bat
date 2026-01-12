@echo off
echo Creating React src structure...

REM ===== components =====
mkdir components
mkdir components\common
mkdir components\auth
mkdir components\admin
mkdir components\student
mkdir components\supervisor
mkdir components\company

REM ===== common =====
type nul > components\common\LoadingSpinner.jsx

REM ===== auth =====
REM Login.jsx already exists → skip creating it
IF NOT EXIST components\auth\Login.jsx (
    type nul > components\auth\Login.jsx
)

REM ===== admin =====
type nul > components\admin\Dashboard.jsx
type nul > components\admin\UsersList.jsx
type nul > components\admin\CompaniesList.jsx
type nul > components\admin\UserForm.jsx

REM ===== student =====
type nul > components\student\Dashboard.jsx
type nul > components\student\OffersList.jsx
type nul > components\student\ApplicationsList.jsx
type nul > components\student\Profile.jsx

REM ===== supervisor =====
type nul > components\supervisor\Dashboard.jsx
type nul > components\supervisor\InternshipsList.jsx
type nul > components\supervisor\EvaluationForm.jsx

REM ===== company =====
type nul > components\company\Dashboard.jsx
type nul > components\company\MyOffers.jsx
type nul > components\company\ApplicationsList.jsx

REM ===== root files =====
IF NOT EXIST App.js type nul > App.js
IF NOT EXIST index.js type nul > index.js

echo.
echo ✅ Structure created successfully!
pause
