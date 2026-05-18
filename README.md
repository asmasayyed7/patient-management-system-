# Hospital Management System

A web-based hospital management system with C++ backend and HTML/CSS/JavaScript frontend, connected via PHP bridge using XAMPP.

## Project Structure

```
patient managment system/
├── hospital_api.cpp          # C++ API backend (CLI interface)
├── simple_hospital.h         # Core hospital system class
├── build_api.bat             # Build script for Windows
├── Makefile                  # Build configuration
│
├── web/                      # Frontend files
│   ├── index.html            # Main web interface
│   ├── styles.css            # Styling
│   └── api/                  # PHP bridge scripts
│       ├── admit.php
│       ├── list.php
│       ├── search.php
│       └── discharge.php
│
└── docs/
    ├── XAMPP_SETUP.md        # Detailed setup guide
    ├── QUICK_START.md        # Quick start guide
    └── STRUCTURE_VERIFICATION.md
```

## Features

- ✅ Admit patients
- ✅ List all patients
- ✅ Search patients (by name or ID)
- ✅ Discharge patients
- ✅ Persistent data storage (patients.dat)
- ✅ Modern web UI

## Quick Start

1. **Build the API:**
   ```bash
   build_api.bat
   # Creates hospital_api.exe
   ```

2. **Set up XAMPP:**
   - Start Apache
   - Copy project to `C:\xampp\htdocs\hospital\`

3. **Access:**
   ```
   http://localhost/hospital/web/index.html
   ```

## Architecture

```
Frontend (HTML/JS) → PHP Bridge → C++ Backend (hospital_api.exe) → patients.dat
```

## Documentation

- **XAMPP_SETUP.md** - Complete setup instructions
- **QUICK_START.md** - Quick reference guide
- **STRUCTURE_VERIFICATION.md** - File structure details

## Requirements

- XAMPP (Apache + PHP)
- C++ Compiler (MinGW/GCC)
- Windows OS

## Build

```bash
# Windows
build_api.bat

# Or using Make
make api
```

## License

Educational project for OOP PBL.
